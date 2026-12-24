from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsPanelUser, LoginThrottle


def user_payload(user):
    prof = getattr(user, "professional", None)
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name or user.email,
        "role": user.role,
        "roleLabel": user.get_role_display(),
        "isOwner": user.is_owner,
        "isTeam": user.is_team,
        "canEditContent": user.can_edit_content,
        "professionalId": prof.id if prof else None,
    }


@method_decorator(ensure_csrf_cookie, name="get")
class CsrfView(APIView):
    """Entrega o cookie csrftoken para o frontend enviar no cabeçalho X-CSRFToken."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        get_token(request)
        return Response({"ok": True})


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(trim_whitespace=False, max_length=200)


# DRF só exige CSRF de sessões autenticadas; o login também precisa (evita login CSRF).
@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginThrottle]

    def post(self, request):
        s = LoginSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = authenticate(request, email=s.validated_data["email"].lower(), password=s.validated_data["password"])
        if not user or not user.is_active:
            # Mensagem genérica: não revela se o e-mail existe.
            return Response({"code": "invalid_credentials", "message": "E-mail ou senha incorretos.", "fields": {}}, status=status.HTTP_400_BAD_REQUEST)
        login(request, user)  # gira o id da sessão (proteção contra fixação)
        return Response(user_payload(user))


@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsPanelUser]

    def get(self, request):
        return Response(user_payload(request.user))
