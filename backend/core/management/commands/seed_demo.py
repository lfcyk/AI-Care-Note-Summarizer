"""Create demo facilities, accounts and care notes with ready-made summaries.

    python manage.py seed_demo                # create (safe to run again)
    python manage.py seed_demo --reset        # recreate the demo notes
    python manage.py seed_demo --password X   # set the demo accounts' password

Summaries are pre-written, so seeding never calls OpenAI.
"""

import os
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from core.models import CareNote, Tenant, UserProfile

DEFAULT_PASSWORD = "carenote-demo"

FACILITIES = [
    {"name": "Sakura Care Home", "subdomain": "sakura"},
    {"name": "Momiji Care Home", "subdomain": "momiji"},
]

ACCOUNTS = [
    # username, first, last, role, facility subdomain
    ("demo_caregiver", "Aiko", "Sato", "caregiver", "sakura"),
    ("demo_caregiver2", "Ren", "Kobayashi", "caregiver", "sakura"),
    ("demo_family", "Kenji", "Tanaka", "family", "sakura"),
    ("demo_family2", "Yuki", "Suzuki", "family", "sakura"),
    ("momiji_caregiver", "Mei", "Ito", "caregiver", "momiji"),
]

# hours_ago, author, patient, family, note, summary_en, summary_jp
NOTES = [
    (
        2, "demo_caregiver", "Tanaka Haruko", "demo_family",
        "Breakfast: ate most of rice and miso soup, half of the fish. Morning BP meds taken 8:00. "
        "BP 128/82, temp 36.5. Joined chair exercise at 10:00, laughing with the group.",
        "Haruko had a good morning. She ate most of her breakfast, took her blood pressure medicine on time, "
        "and enjoyed the chair exercise class with the group. Her blood pressure and temperature were normal.",
        "春子さんは良い朝を過ごされました。朝食をほとんど召し上がり、血圧の薬も時間通りに服用されました。"
        "椅子体操にも参加され、皆さんと楽しそうに笑っていらっしゃいました。血圧・体温ともに正常です。",
    ),
    (
        5, "demo_caregiver2", "Suzuki Ichiro", "demo_family2",
        "Refused evening meds at first, accepted after 15 min of conversation about baseball. "
        "Mild dry cough, no fever (36.6). Drank 3 cups of water. Will monitor cough overnight.",
        "Ichiro was a little reluctant to take his evening medicine but took it after a friendly chat about baseball. "
        "He has a slight cough but no fever, and he is drinking well. Staff will keep an eye on the cough tonight.",
        "一郎さんは夕方のお薬を少しためらわれましたが、野球の話をしているうちに服用してくださいました。"
        "軽い咳がありますが熱はなく、水分もしっかり取られています。今夜は咳の様子を見守ります。",
    ),
    (
        9, "demo_caregiver", "Tanaka Haruko", "demo_family",
        "Lunch: about half eaten, said she wasn't very hungry. Seemed tired after garden walk. "
        "Napped 13:30-15:00. 2 cups of green tea in the afternoon.",
        "Haruko ate about half of her lunch and was a little tired after her walk in the garden, "
        "so she had a restful afternoon nap. She stayed well hydrated with green tea.",
        "春子さんは昼食を半分ほど召し上がりました。お庭の散歩の後は少しお疲れのようでしたので、"
        "午後はゆっくりお昼寝をされました。緑茶で水分もしっかり取られています。",
    ),
    (
        26, "demo_caregiver", "Tanaka Haruko", "demo_family",
        "Slept through the night, woke 6:30. Video call with grandson at 18:00, very happy, "
        "talked about it at dinner. Ate full dinner.",
        "Haruko slept well through the night. In the evening she had a video call with her grandson, "
        "which made her very happy, and she finished all of her dinner.",
        "春子さんは一晩ぐっすり眠られました。夕方にはお孫さんとビデオ通話をされ、とても嬉しそうで、"
        "夕食の時もそのお話をされていました。夕食は全部召し上がりました。",
    ),
    (
        30, "demo_caregiver2", "Suzuki Ichiro", "demo_family2",
        "Physio: walked 20m with walker, good posture. Slight knee pain after, ice applied 15 min, "
        "pain eased. Watched sumo on TV in the afternoon.",
        "Ichiro walked 20 meters with his walker during physiotherapy, with good posture. "
        "His knee was a little sore afterwards, but it felt better after an ice pack. He relaxed watching sumo in the afternoon.",
        "一郎さんはリハビリで歩行器を使って20メートル歩かれ、姿勢もとても良かったです。"
        "その後、膝に少し痛みがありましたが、冷やしたところ楽になりました。午後は相撲をご覧になってくつろがれました。",
    ),
    (
        50, "demo_caregiver", "Tanaka Haruko", "demo_family",
        "Doctor's weekly round: no changes to medication. Weight 48.2kg (stable). "
        "Hair cut by visiting hairdresser, pleased with result.",
        "The doctor visited for the weekly check-up and made no changes to Haruko's medication. "
        "Her weight is stable. She also had a haircut from the visiting hairdresser and was very pleased with it.",
        "週に一度の医師の回診があり、春子さんのお薬に変更はありませんでした。体重も安定しています。"
        "また、訪問美容師さんに髪を切ってもらい、とても喜んでいらっしゃいました。",
    ),
    (
        1, "demo_caregiver2", "Yamamoto Keiko", None,
        "New resident, day 2. Settling in, a bit anxious in the evening, calmed with music. Ate 70% of meals.",
        "Keiko is settling in well on her second day. She felt a little anxious in the evening "
        "but calmed down listening to music. She ate most of her meals.",
        "恵子さんは入居2日目で、少しずつ慣れてきていらっしゃいます。夕方は少し不安そうでしたが、"
        "音楽を聴いて落ち着かれました。お食事は7割ほど召し上がりました。",
    ),
    (
        3, "momiji_caregiver", "Kato Hiroshi", None,
        "Ate full breakfast, walked to the lounge independently.",
        "Hiroshi ate all of his breakfast and walked to the lounge on his own.",
        "弘さんは朝食を全部召し上がり、ご自身でラウンジまで歩いて行かれました。",
    ),
]


class Command(BaseCommand):
    help = "Create demo facilities, users and care notes (no OpenAI calls)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete and recreate the demo facilities' notes.")
        parser.add_argument("--password", default=os.getenv("DEMO_PASSWORD", DEFAULT_PASSWORD), help="Password for all demo accounts.")

    @transaction.atomic
    def handle(self, *args, reset=False, password=DEFAULT_PASSWORD, **options):
        tenants = {}
        for f in FACILITIES:
            tenants[f["subdomain"]], _ = Tenant.objects.get_or_create(subdomain=f["subdomain"], defaults={"name": f["name"]})

        users = {}
        for username, first, last, role, sub in ACCOUNTS:
            user, _ = User.objects.get_or_create(username=username, defaults={"first_name": first, "last_name": last})
            user.set_password(password)
            user.save()
            UserProfile.objects.update_or_create(user=user, defaults={"tenant": tenants[sub], "role": role})
            users[username] = user

        demo_notes = CareNote.objects.filter(tenant__in=tenants.values())
        if reset:
            demo_notes.delete()
        if demo_notes.exists():
            self.stdout.write("Demo notes already exist; use --reset to recreate them.")
        else:
            now = timezone.now()
            for hours_ago, author, patient, family, text, en, jp in NOTES:
                note = CareNote.objects.create(
                    tenant=users[author].userprofile.tenant,
                    author=users[author],
                    family=users.get(family),
                    patient_name=patient,
                    text=text,
                    summary_en=en,
                    summary_jp=jp,
                    summary_status=CareNote.SummaryStatus.DONE,
                )
                CareNote.objects.filter(pk=note.pk).update(created_at=now - timedelta(hours=hours_ago))
            self.stdout.write(f"Created {len(NOTES)} demo notes.")

        self.stdout.write(self.style.SUCCESS("Demo accounts (password: %s):" % password))
        for username, first, last, role, sub in ACCOUNTS:
            self.stdout.write(f"  {username:<18} {role:<10} {tenants[sub].name}")
