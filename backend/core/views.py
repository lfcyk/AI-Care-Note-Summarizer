from django.contrib.auth.models import User
from django.db import transaction
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import CareNote
from .permissions import IsCaregiver, IsFamily, get_profile
from .serializers import CareNoteSerializer, CareNoteSummarySerializer, FamilyMemberSerializer
from .tasks import generate_summary


def queue_summary(note):
    note.summary_status = CareNote.SummaryStatus.PENDING
    note.save(update_fields=["summary_status"])
    transaction.on_commit(lambda: generate_summary.delay(note.pk))


class CareNoteViewSet(viewsets.ModelViewSet):
    """Caregivers and admins manage the notes of their own facility (tenant)."""

    serializer_class = CareNoteSerializer
    permission_classes = [IsCaregiver]

    def get_queryset(self):
        tenant = get_profile(self.request.user).tenant
        return CareNote.objects.filter(tenant=tenant).select_related("author", "family")

    def perform_create(self, serializer):
        note = serializer.save(author=self.request.user, tenant=get_profile(self.request.user).tenant)
        queue_summary(note)

    def perform_update(self, serializer):
        text_changed = "text" in serializer.validated_data and serializer.validated_data["text"] != serializer.instance.text
        note = serializer.save()
        if text_changed:
            queue_summary(note)

    @action(detail=True, methods=["post"])
    def regenerate_summary(self, request, pk=None):
        note = self.get_object()
        if note.author != request.user and get_profile(request.user).role != "admin":
            raise PermissionDenied("Only the note's author or an admin can regenerate its summary.")
        queue_summary(note)
        return Response(CareNoteSerializer(note).data, status=status.HTTP_202_ACCEPTED)


class FamilyCareNotesView(generics.ListAPIView):
    """Family members see finished summaries of notes addressed to them."""

    serializer_class = CareNoteSummarySerializer
    permission_classes = [IsFamily]

    def get_queryset(self):
        return CareNote.objects.filter(
            tenant=get_profile(self.request.user).tenant,
            family=self.request.user,
            summary_status=CareNote.SummaryStatus.DONE,
        ).select_related("author")


class FamilyMemberListView(generics.ListAPIView):
    """Lets caregivers pick which family member a note is for."""

    serializer_class = FamilyMemberSerializer
    permission_classes = [IsCaregiver]

    def get_queryset(self):
        return User.objects.filter(
            userprofile__tenant=get_profile(self.request.user).tenant,
            userprofile__role="family",
        ).order_by("username")
