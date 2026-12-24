from django.core.management.base import BaseCommand

from apps.scheduling.services import expire_overdue


class Command(BaseCommand):
    help = "Expira pedidos cujo prazo do sinal venceu (rodar a cada 5–10 min via agendador)."

    def handle(self, *args, **opts):
        self.stdout.write(f"{expire_overdue()} pedido(s) expirado(s).")
