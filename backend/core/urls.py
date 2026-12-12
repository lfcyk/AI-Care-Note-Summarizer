from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import CareNoteViewSet, FamilyCareNotesView, FamilyMemberListView

router = DefaultRouter()
router.register(r'carenotes', CareNoteViewSet, basename='carenotes')

urlpatterns = [
    path('', include(router.urls)),
    path('family/carenotes/', FamilyCareNotesView.as_view(), name='family-carenotes'),
    path('family-members/', FamilyMemberListView.as_view(), name='family-members'),
]
