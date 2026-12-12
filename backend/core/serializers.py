from django.contrib.auth.models import User
from djoser.serializers import UserCreateSerializer as BaseUserCreateSerializer
from djoser.serializers import UserSerializer as BaseUserSerializer
from rest_framework import serializers

from .models import CareNote, Tenant, UserProfile

SIGNUP_ROLES = [('caregiver', 'caregiver'), ('family', 'family')]


class CareNoteSerializer(serializers.ModelSerializer):
    author = serializers.ReadOnlyField(source='author.username')
    tenant = serializers.ReadOnlyField(source='tenant.id')
    family_name = serializers.SerializerMethodField()

    class Meta:
        model = CareNote
        fields = [
            'id', 'text', 'patient_name', 'created_at', 'family', 'family_name', 'tenant',
            'summary_en', 'summary_jp', 'summary_status', 'author',
        ]
        read_only_fields = ['summary_en', 'summary_jp', 'summary_status']

    def get_family_name(self, obj):
        if obj.family is None:
            return None
        return obj.family.get_full_name() or obj.family.username

    def validate_family(self, family):
        if family is None:
            return family
        request = self.context.get("request")
        tenant = request.user.userprofile.tenant if request else None
        profile = getattr(family, "userprofile", None)
        if profile is None or profile.role != "family" or profile.tenant_id != getattr(tenant, "id", None):
            raise serializers.ValidationError("Family member must belong to your facility.")
        return family


class CareNoteSummarySerializer(serializers.ModelSerializer):
    author = serializers.ReadOnlyField(source='author.username')

    class Meta:
        model = CareNote
        fields = ['id', 'summary_en', 'summary_jp', 'patient_name', 'created_at', 'author', 'family']


class FamilyMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'first_name', 'last_name']


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ['tenant', 'role']


class UserSerializer(BaseUserSerializer):
    role = serializers.ReadOnlyField(source='userprofile.role')
    tenant = serializers.ReadOnlyField(source='userprofile.tenant_id')

    class Meta(BaseUserSerializer.Meta):
        model = User
        fields = tuple(BaseUserSerializer.Meta.fields) + ('first_name', 'last_name', 'role', 'tenant')
        read_only_fields = tuple(getattr(BaseUserSerializer.Meta, 'read_only_fields', ())) + ('role', 'tenant')


class CustomUserCreateSerializer(BaseUserCreateSerializer):
    """Sign-up. Admin accounts can't be self-registered; create them in Django admin."""

    tenant = serializers.PrimaryKeyRelatedField(queryset=Tenant.objects.all(), write_only=True)
    role = serializers.ChoiceField(choices=SIGNUP_ROLES, write_only=True)

    class Meta(BaseUserCreateSerializer.Meta):
        model = User
        fields = tuple(BaseUserCreateSerializer.Meta.fields) + ('first_name', 'last_name', 'tenant', 'role')

    def validate(self, attrs):
        # Keep profile fields out of the User model validation done by djoser.
        self._profile = {"tenant": attrs.pop('tenant'), "role": attrs.pop('role')}
        return super().validate(attrs)

    def create(self, validated_data):
        user = super().create(validated_data)
        UserProfile.objects.create(user=user, **self._profile)
        return user
