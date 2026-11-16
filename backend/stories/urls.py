from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health_check, name="health_check"),
    path("auth/register/", views.RegisterView.as_view(), name="auth-register"),
    path("auth/login/", views.LoginView.as_view(), name="auth-login"),
    path("auth/logout/", views.LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", views.CurrentUserView.as_view(), name="auth-me"),
    path("stories/", views.StoryListCreateView.as_view(), name="story-list"),
    path("stories/<int:pk>/chapters/", views.NextChapterView.as_view(), name="story-next-chapter"),
    path("stories/<int:pk>/memory/", views.StoryMemoryView.as_view(), name="story-memory"),
    path("stories/<int:pk>/chapters/<int:chapter_id>/review/", views.StoryReviewView.as_view(), name="story-review"),
]
