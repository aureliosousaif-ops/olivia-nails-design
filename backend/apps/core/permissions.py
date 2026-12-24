from rest_framework.permissions import BasePermission
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle

from apps.accounts.models import User


class IsPanelUser(BasePermission):
    """Qualquer usuária ativa do painel (proprietária, profissional ou recepção)."""

    message = "Faça login no painel."

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and (u.is_staff or u.role in User.Role.values))


class IsTeam(IsPanelUser):
    """Agenda, clientes e dashboard: equipe do estúdio (o desenvolvedor não vê dados de clientes)."""

    message = "Esta área é restrita à equipe do estúdio."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_team


class IsContentEditor(IsPanelUser):
    """Conteúdo do site: proprietária ou desenvolvedor."""

    message = "Apenas a proprietária ou o desenvolvedor podem alterar o conteúdo do site."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.can_edit_content


class IsOwner(IsPanelUser):
    """Financeiro, relatórios, equipe e configurações: só a proprietária."""

    message = "Apenas a proprietária pode acessar esta área."

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_owner


class ContentWriteTeamRead(IsPanelUser):
    """Conteúdo do site: a equipe lê; só proprietária ou desenvolvedor alteram."""

    message = "Apenas a proprietária ou o desenvolvedor podem alterar o conteúdo do site."

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        u = request.user
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return u.is_team or u.can_edit_content
        return u.can_edit_content


class BookingThrottle(AnonRateThrottle):
    scope = "booking"


class AvailabilityThrottle(AnonRateThrottle):
    scope = "availability"


class LoginThrottle(AnonRateThrottle):
    scope = "login"


class ManageThrottle(AnonRateThrottle):
    scope = "manage"


__all__ = ["IsPanelUser", "IsTeam", "IsContentEditor", "IsOwner", "ContentWriteTeamRead", "BookingThrottle", "AvailabilityThrottle", "LoginThrottle", "ManageThrottle", "ScopedRateThrottle"]
