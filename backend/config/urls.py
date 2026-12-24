from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from apps.accounts import api as accounts
from apps.catalog import api as catalog
from apps.clients import api as clients
from apps.core import api as core
from apps.finance import api as finance
from apps.gallery import api as gallery
from apps.scheduling import api as scheduling

router = DefaultRouter(trailing_slash=False)
router.register("appointments", scheduling.AppointmentViewSet, basename="appointment")
router.register("blocks", scheduling.BlockViewSet, basename="block")
router.register("professionals", scheduling.ProfessionalViewSet, basename="professional")
router.register("categories", catalog.CategoryViewSet, basename="category")
router.register("services", catalog.ServiceViewSet, basename="service")
router.register("clients", clients.ClientViewSet, basename="client")
router.register("gallery", gallery.GalleryViewSet, basename="gallery")
router.register("finance/payments", finance.PaymentViewSet, basename="payment")
router.register("finance/expenses", finance.ExpenseViewSet, basename="expense")

public = [
    path("settings", core.PublicSettingsView.as_view()),
    path("catalog", catalog.PublicCatalogView.as_view()),
    path("services/<slug:slug>", catalog.PublicServiceDetailView.as_view()),
    path("professionals", scheduling.PublicProfessionalsView.as_view()),
    path("gallery", gallery.PublicGalleryView.as_view()),
    path("availability/days", scheduling.AvailabilityDaysView.as_view()),
    path("availability/slots", scheduling.AvailabilitySlotsView.as_view()),
    path("appointments", scheduling.PublicBookingView.as_view()),
    path("appointments/<str:op>", scheduling.PublicManageView.as_view(), {}, name="public-manage"),
]

panel = [
    path("dashboard", core.DashboardView.as_view()),
    path("calendar", scheduling.CalendarView.as_view()),
    path("slots", scheduling.PanelSlotsView.as_view()),
    path("settings", core.SettingsView.as_view()),
    path("finance/summary", finance.FinanceSummaryView.as_view()),
    path("finance/expense-categories", finance.ExpenseCategoryView.as_view()),
    path("reports", finance.ReportsView.as_view()),
    path("", include(router.urls)),
]

auth = [
    path("csrf", accounts.CsrfView.as_view()),
    path("login", accounts.LoginView.as_view()),
    path("logout", accounts.LogoutView.as_view()),
    path("me", accounts.MeView.as_view()),
]

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/v1/public/", include(public)),
    path("api/v1/auth/", include(auth)),
    path("api/v1/admin/", include(panel)),
    path("api/v1/schema", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/docs", SpectacularSwaggerView.as_view(url_name="schema")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
