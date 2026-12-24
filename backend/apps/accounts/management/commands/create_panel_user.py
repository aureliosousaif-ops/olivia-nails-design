"""Cria (ou atualiza o papel de) um usuário do painel. A senha é pedida no terminal, sem eco.

Exemplo: uv run python manage.py create_panel_user dev@exemplo.com --role desenvolvedor --name "Fulano"
"""

from getpass import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError

from apps.accounts.models import User


class Command(BaseCommand):
    help = "Cria um usuário do painel (proprietária, profissional, recepção ou desenvolvedor)."

    def add_arguments(self, parser):
        parser.add_argument("email")
        parser.add_argument("--role", choices=User.Role.values, required=True)
        parser.add_argument("--name", default="")

    def handle(self, *args, email, role, name, **opts):
        email = User.objects.normalize_email(email).lower()
        user = User.objects.filter(email=email).first()
        if user:
            user.role = role
            if name:
                user.name = name
            user.save(update_fields=["role", "name"])
            self.stdout.write(self.style.SUCCESS(f"Papel de {email} atualizado para {user.get_role_display()}. Senha mantida."))
            return
        password = getpass("Senha: ")
        if password != getpass("Repita a senha: "):
            raise CommandError("As senhas não conferem.")
        candidate = User(email=email, name=name, role=role)
        try:
            validate_password(password, candidate)
        except ValidationError as e:
            raise CommandError(" ".join(e.messages)) from None
        User.objects.create_user(email=email, password=password, role=role, name=name)
        self.stdout.write(self.style.SUCCESS(f"Usuário {email} criado como {User.Role(role).label}."))
