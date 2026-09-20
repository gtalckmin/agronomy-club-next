from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from api import settings as production_settings
from agronomy_club.models import Chapter, Event, User


class AdminDashboardTests(TestCase):
    def setUp(self):
        self.staff_user = get_user_model().objects.create_superuser(
            username="dashboard-admin",
            email="dashboard-admin@example.com",
            password="not-used-in-this-test",
        )
        self.chapter = Chapter.objects.create(
            name="Perth Chapter",
            abbrev="PER",
            location="Perth",
            desc="A chapter used to test the operations dashboard.",
            email="perth-dashboard@example.com",
            colour="#aabbdd",
        )
        User.objects.create(
            full_name="Incomplete Member",
            grad_yr=None,
            discipline="",
            email="incomplete-dashboard@example.com",
        )
        self.event = Event.objects.create(
            title="Field Day",
            description="A field day for dashboard testing.",
            location="Perth",
            date=timezone.now() + timedelta(days=3),
            chapter=self.chapter,
        )

    def test_dashboard_contains_actionable_operations_sections(self):
        self.client.force_login(self.staff_user)

        response = self.client.get(reverse("admin:index"))

        self.assertEqual(response.status_code, 200)
        for heading in (
            "Quick actions",
            "Needs attention",
            "Upcoming events",
            "Recent activity",
        ):
            self.assertContains(response, heading)
        self.assertContains(response, "Complete member profiles")
        self.assertContains(response, "Field Day")

    def test_dashboard_callback_exposes_ordered_operations_data(self):
        self.client.force_login(self.staff_user)

        response = self.client.get(reverse("admin:index"))
        dashboard = response.context["dashboard"]

        self.assertEqual(
            [event.title for event in dashboard["upcoming_events"]],
            [self.event.title],
        )
        self.assertEqual(
            {item["key"] for item in dashboard["attention_items"]},
            {"incomplete-members", "unassigned-chapters"},
        )
        self.assertEqual(len(dashboard["metrics"]), 6)

    def test_production_serves_collected_static_assets(self):
        self.assertIn(
            "whitenoise.middleware.WhiteNoiseMiddleware",
            production_settings.MIDDLEWARE,
        )
        self.assertEqual(
            production_settings.STORAGES["staticfiles"]["BACKEND"],
            "whitenoise.storage.CompressedManifestStaticFilesStorage",
        )
