from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

CAREGIVER_ROLES = ("caregiver", "admin")


def get_profile(user):
    profile = getattr(user, "userprofile", None)
    if profile is None:
        raise PermissionDenied("This account is not linked to a care facility.")
    return profile


class IsCaregiver(BasePermission):
    message = "Only caregivers can access this."

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return get_profile(request.user).role in CAREGIVER_ROLES


class IsFamily(BasePermission):
    message = "Only family members can access this."

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return get_profile(request.user).role == "family"
