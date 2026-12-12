from unittest import mock

from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import CareNote, Tenant, UserProfile
from .summarize import Summary

FAKE_SUMMARY = Summary(en="Ate half of lunch.", jp="昼食を半分食べました。")


def make_user(username, tenant, role):
    user = User.objects.create_user(username=username, password="pass12345!")
    UserProfile.objects.create(user=user, tenant=tenant, role=role)
    return user


@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
@mock.patch("core.tasks.summarize_text", return_value=FAKE_SUMMARY)
class CareNoteTests(TestCase):
    def setUp(self):
        self.tenant_a = Tenant.objects.create(name="Sakura Home", subdomain="sakura")
        self.tenant_b = Tenant.objects.create(name="Momiji Home", subdomain="momiji")
        self.caregiver = make_user("cg_a", self.tenant_a, "caregiver")
        self.caregiver2 = make_user("cg_a2", self.tenant_a, "caregiver")
        self.admin = make_user("admin_a", self.tenant_a, "admin")
        self.family = make_user("fam_a", self.tenant_a, "family")
        self.caregiver_b = make_user("cg_b", self.tenant_b, "caregiver")
        self.family_b = make_user("fam_b", self.tenant_b, "family")
        self.client = APIClient()

    def as_user(self, user):
        self.client.force_authenticate(user)
        return self.client

    def create_note(self, user=None, **data):
        payload = {"text": "Tanaka-san ate half of lunch.", "patient_name": "Tanaka", "family": self.family.id}
        payload.update(data)
        with self.captureOnCommitCallbacks(execute=True):
            return self.as_user(user or self.caregiver).post("/api/carenotes/", payload, format="json")

    def test_create_note_generates_summary(self, summarize):
        res = self.create_note()
        self.assertEqual(res.status_code, 201, res.data)
        note = CareNote.objects.get(pk=res.data["id"])
        self.assertEqual(note.tenant, self.tenant_a)
        self.assertEqual(note.author, self.caregiver)
        self.assertEqual(note.summary_status, "done")
        self.assertEqual(note.summary_en, FAKE_SUMMARY.en)
        self.assertEqual(note.summary_jp, FAKE_SUMMARY.jp)

    def test_summary_failure_keeps_note(self, summarize):
        summarize.side_effect = RuntimeError("OpenAI down")
        res = self.create_note()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(CareNote.objects.get(pk=res.data["id"]).summary_status, "failed")

    def test_client_cannot_set_summary_or_tenant(self, summarize):
        res = self.create_note(summary_en="fake", tenant=self.tenant_b.id)
        note = CareNote.objects.get(pk=res.data["id"])
        self.assertEqual(note.tenant, self.tenant_a)
        self.assertEqual(note.summary_en, FAKE_SUMMARY.en)

    def test_family_must_be_in_same_tenant(self, summarize):
        res = self.create_note(family=self.family_b.id)
        self.assertEqual(res.status_code, 400)
        res = self.create_note(family=self.caregiver2.id)
        self.assertEqual(res.status_code, 400)

    def test_caregiver_only_sees_own_tenant(self, summarize):
        self.create_note()
        self.create_note(user=self.caregiver_b, family=self.family_b.id)
        res = self.as_user(self.caregiver).get("/api/carenotes/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)
        other = CareNote.objects.get(tenant=self.tenant_b)
        self.assertEqual(self.as_user(self.caregiver).get(f"/api/carenotes/{other.id}/").status_code, 404)
        self.assertEqual(self.as_user(self.caregiver).delete(f"/api/carenotes/{other.id}/").status_code, 404)

    def test_family_cannot_use_caregiver_endpoints(self, summarize):
        self.assertEqual(self.as_user(self.family).get("/api/carenotes/").status_code, 403)
        self.assertEqual(self.create_note(user=self.family).status_code, 403)
        self.assertEqual(self.as_user(self.family).get("/api/family-members/").status_code, 403)

    def test_user_without_profile_gets_403(self, summarize):
        superuser = User.objects.create_superuser("root", password="x")
        self.assertEqual(self.as_user(superuser).get("/api/carenotes/").status_code, 403)

    def test_unauthenticated_rejected(self, summarize):
        self.assertEqual(APIClient().get("/api/carenotes/").status_code, 401)

    def test_family_sees_only_their_finished_summaries(self, summarize):
        self.create_note()
        self.create_note(family=None)
        summarize.side_effect = RuntimeError("fail")
        self.create_note()
        res = self.as_user(self.family).get("/api/family/carenotes/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]["summary_en"], FAKE_SUMMARY.en)
        self.assertNotIn("text", res.data[0])
        self.assertEqual(self.as_user(self.caregiver).get("/api/family/carenotes/").status_code, 403)

    def test_regenerate_summary(self, summarize):
        note_id = self.create_note().data["id"]
        summarize.return_value = Summary(en="New", jp="新しい")
        with self.captureOnCommitCallbacks(execute=True):
            res = self.as_user(self.caregiver).post(f"/api/carenotes/{note_id}/regenerate_summary/")
        self.assertEqual(res.status_code, 202)
        self.assertEqual(CareNote.objects.get(pk=note_id).summary_en, "New")

    def test_regenerate_permissions(self, summarize):
        note_id = self.create_note().data["id"]
        url = f"/api/carenotes/{note_id}/regenerate_summary/"
        self.assertEqual(self.as_user(self.caregiver2).post(url).status_code, 403)
        self.assertEqual(self.as_user(self.admin).post(url).status_code, 202)

    def test_editing_text_regenerates_summary(self, summarize):
        note_id = self.create_note().data["id"]
        summarize.return_value = Summary(en="Edited", jp="編集")
        with self.captureOnCommitCallbacks(execute=True):
            res = self.as_user(self.caregiver).patch(f"/api/carenotes/{note_id}/", {"text": "Updated."}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(CareNote.objects.get(pk=note_id).summary_en, "Edited")

    def test_failed_regeneration_after_edit_hides_stale_summary(self, summarize):
        note_id = self.create_note().data["id"]
        summarize.side_effect = RuntimeError("fail")
        with self.captureOnCommitCallbacks(execute=True):
            self.as_user(self.caregiver).patch(f"/api/carenotes/{note_id}/", {"text": "Updated."}, format="json")
        self.assertEqual(self.as_user(self.family).get("/api/family/carenotes/").data, [])

    def test_family_keeps_seeing_summary_while_regenerating(self, summarize):
        note_id = self.create_note().data["id"]
        CareNote.objects.filter(pk=note_id).update(summary_status="pending")
        self.assertEqual(len(self.as_user(self.family).get("/api/family/carenotes/").data), 1)

    def test_family_member_list(self, summarize):
        res = self.as_user(self.caregiver).get("/api/family-members/")
        self.assertEqual([u["username"] for u in res.data], ["fam_a"])


class SignupTests(TestCase):
    def setUp(self):
        self.tenant = Tenant.objects.create(name="Sakura Home", subdomain="sakura")

    def signup(self, **data):
        payload = {"username": "newuser", "email": "n@example.com", "password": "Str0ng-pass!", "tenant": self.tenant.id, "role": "caregiver"}
        payload.update(data)
        return APIClient().post("/auth/users/", payload, format="json")

    def test_signup_creates_profile(self):
        res = self.signup()
        self.assertEqual(res.status_code, 201, res.data)
        profile = User.objects.get(username="newuser").userprofile
        self.assertEqual((profile.tenant, profile.role), (self.tenant, "caregiver"))

    def test_cannot_self_register_as_admin(self):
        self.assertEqual(self.signup(role="admin").status_code, 400)
        self.assertFalse(User.objects.filter(username="newuser").exists())

    def test_unknown_tenant_rejected(self):
        self.assertEqual(self.signup(tenant=999).status_code, 400)

    def test_me_includes_role(self):
        self.signup()
        client = APIClient()
        client.force_authenticate(User.objects.get(username="newuser"))
        res = client.get("/auth/users/me/")
        self.assertEqual(res.data["role"], "caregiver")
        self.assertEqual(res.data["tenant"], self.tenant.id)


class HealthCheckTests(TestCase):
    def test_healthz_is_public_and_checks_db(self):
        res = APIClient().get("/healthz/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"status": "ok"})


class SeedDemoTests(TestCase):
    def test_seed_is_idempotent_and_isolated(self):
        from django.core.management import call_command
        from io import StringIO

        call_command("seed_demo", stdout=StringIO())
        call_command("seed_demo", stdout=StringIO())
        self.assertEqual(Tenant.objects.count(), 2)
        self.assertEqual(CareNote.objects.count(), 8)
        self.assertTrue(CareNote.objects.filter(summary_status="done").count() == 8)

        family = User.objects.get(username="demo_family")
        self.assertTrue(family.check_password("carenote-demo"))
        client = APIClient()
        client.force_authenticate(family)
        res = client.get("/api/family/carenotes/")
        self.assertEqual(len(res.data), 4)
        self.assertEqual({n["patient_name"] for n in res.data}, {"Tanaka Haruko"})

        caregiver = User.objects.get(username="momiji_caregiver")
        client.force_authenticate(caregiver)
        self.assertEqual(len(client.get("/api/carenotes/").data), 1)

        call_command("seed_demo", "--reset", stdout=StringIO())
        self.assertEqual(CareNote.objects.count(), 8)
