from django.contrib.admin.models import LogEntry
from django.db.models import Count, Q
from django.urls import reverse
from django.utils import timezone

from .models import (
    Chapter,
    ChapterMembership,
    Event,
    Quiz,
    Resource,
    User,
)


def _can_use_model(request, model, action):
    opts = model._meta
    if request.user.has_perm(f"{opts.app_label}.{action}_{opts.model_name}"):
        return True
    return action == "view" and request.user.has_perm(
        f"{opts.app_label}.change_{opts.model_name}"
    )


def dashboard_callback(request, context):
    """Add read-only operations data used by the admin home page."""

    metric_definitions = (
        (
            "Chapters",
            Chapter,
            "agriculture",
            "admin:agronomy_club_chapter_changelist",
            "Chapter profiles and contacts",
            "green",
        ),
        (
            "Members",
            User,
            "groups",
            "admin:agronomy_club_user_changelist",
            "Member profiles and roles",
            "blue",
        ),
        (
            "Events",
            Event,
            "event",
            "admin:agronomy_club_event_changelist",
            "Upcoming field activity",
            "gold",
        ),
        (
            "Resources",
            Resource,
            "menu_book",
            "admin:agronomy_club_resource_changelist",
            "Public learning material",
            "purple",
        ),
        (
            "Quizzes",
            Quiz,
            "quiz",
            "admin:agronomy_club_quiz_changelist",
            "Knowledge checks",
            "orange",
        ),
        (
            "Memberships",
            ChapterMembership,
            "badge",
            "admin:agronomy_club_chaptermembership_changelist",
            "Chapter participation",
            "teal",
        ),
    )

    metrics = [
        {
            "label": label,
            "count": model.objects.count(),
            "icon": icon,
            "link": reverse(url_name),
            "description": description,
            "tone": tone,
        }
        for label, model, icon, url_name, description, tone in metric_definitions
        if _can_use_model(request, model, "view")
    ]

    quick_action_definitions = (
        ("Add chapter", "agriculture", Chapter, "admin:agronomy_club_chapter_add"),
        ("Schedule event", "event", Event, "admin:agronomy_club_event_add"),
        ("Add resource", "menu_book", Resource, "admin:agronomy_club_resource_add"),
        ("Add quiz", "quiz", Quiz, "admin:agronomy_club_quiz_add"),
    )
    quick_actions = [
        {
            "label": label,
            "icon": icon,
            "link": reverse(url_name),
        }
        for label, icon, model, url_name in quick_action_definitions
        if _can_use_model(request, model, "add")
    ]

    incomplete_members = User.objects.filter(
        Q(grad_yr__isnull=True) | Q(discipline="")
    ).count()
    unassigned_chapters = (
        Chapter.objects.annotate(member_count=Count("chapter_memberships", distinct=True))
        .filter(member_count=0)
        .count()
    )
    attention_items = [
        {
            "key": "incomplete-members",
            "label": "Complete member profiles",
            "description": "Members are missing graduation year or discipline.",
            "count": incomplete_members,
            "link": reverse("admin:agronomy_club_user_changelist"),
            "tone": "warning" if incomplete_members else "success",
        },
        {
            "key": "unassigned-chapters",
            "label": "Assign chapter members",
            "description": "Chapters are waiting for their first member.",
            "count": unassigned_chapters,
            "link": reverse("admin:agronomy_club_chapter_changelist"),
            "tone": "warning" if unassigned_chapters else "success",
        },
    ]

    now = timezone.now()
    upcoming_events = list(
        Event.objects.filter(date__gte=now)
        .select_related("chapter")
        .order_by("date")[:5]
    )
    recent_activity = list(
        LogEntry.objects.select_related("user", "content_type")
        .order_by("-action_time")[:5]
    )

    context["dashboard"] = {
        "greeting_name": request.user.get_short_name() or request.user.get_username(),
        "metrics": metrics,
        "quick_actions": quick_actions,
        "attention_items": attention_items,
        "upcoming_events": upcoming_events,
        "recent_activity": recent_activity,
    }
    return context
