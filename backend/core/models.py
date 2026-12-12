from django.contrib.auth.models import User
from django.db import models


class Tenant(models.Model):
    name = models.CharField(max_length=200)
    subdomain = models.CharField(max_length=100, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=[('caregiver','caregiver'),('family','family'),('admin','admin')])

    def __str__(self):
        return f"{self.user.username} ({self.role}, {self.tenant})"


class CareNote(models.Model):
    class SummaryStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        DONE = "done", "Done"
        FAILED = "failed", "Failed"

    tenant = models.ForeignKey(Tenant, on_delete=models.CASCADE)
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    text = models.TextField()
    patient_name = models.CharField(max_length=200, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    family = models.ForeignKey(User, on_delete=models.CASCADE, related_name="family", null=True, blank=True)  # optional
    summary_en = models.TextField(null=True, blank=True)
    summary_jp = models.TextField(null=True, blank=True)
    summary_status = models.CharField(max_length=10, choices=SummaryStatus.choices, default=SummaryStatus.PENDING)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Note {self.pk} by {self.author} ({self.created_at:%Y-%m-%d})"
