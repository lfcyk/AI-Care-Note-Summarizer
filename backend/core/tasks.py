import logging

from celery import shared_task

from .models import CareNote
from .summarize import summarize_text

logger = logging.getLogger(__name__)


@shared_task
def generate_summary(note_id):
    note = CareNote.objects.filter(pk=note_id).first()
    if note is None:
        return
    try:
        summary = summarize_text(note.text)
    except Exception:
        logger.exception("Summary generation failed for note %s", note_id)
        CareNote.objects.filter(pk=note_id).update(summary_status=CareNote.SummaryStatus.FAILED)
        return
    CareNote.objects.filter(pk=note_id).update(
        summary_en=summary.en,
        summary_jp=summary.jp,
        summary_status=CareNote.SummaryStatus.DONE,
    )
