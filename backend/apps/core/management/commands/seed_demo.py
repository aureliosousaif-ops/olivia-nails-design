"""Dados iniciais de DESENVOLVIMENTO.

Nomes de serviços vêm do protótipo (inspirados no Instagram); preços e durações são
exemplos e precisam ser substituídos pelos reais no painel. Horários de dezembro/2026
seguem o comunicado publicado pela proprietária. Idempotente: pode rodar mais de uma vez.
"""

import os
from datetime import date, time
from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts.models import User
from apps.catalog.models import Category, Service
from apps.scheduling.models import AvailabilityException, AvailabilityRule, Professional

CATEGORIES = [("alongamento", "Alongamento"), ("manutencao", "Manutenção"), ("esmaltacao", "Esmaltação"), ("nail-art", "Nail art"), ("remocao", "Remoção")]

SERVICES = [
    dict(slug="alongamento-em-gel", name="Alongamento em gel", cat="alongamento", duration=150, buffer=15, price="160", price_from=True, featured=True, tone="#EADCD3",
         short="Unhas longas, leves e resistentes, no formato que você escolher.",
         description="Alongamento com gel sobre molde, construído camada a camada para um resultado natural e durável. O formato e o comprimento são definidos com você antes de começar.",
         includes=["Preparo e higienização das unhas", "Construção em gel", "Escolha do formato", "Esmaltação em gel em cor sólida"],
         care=["Evite usar as unhas como ferramenta", "Use luvas para limpeza pesada", "Manutenção recomendada a definir"]),
    dict(slug="manutencao-alongamento", name="Manutenção do alongamento", cat="manutencao", duration=120, buffer=15, price="120", featured=True, tone="#E7DDF0",
         short="Reequilíbrio do crescimento e reforço da estrutura.",
         description="Correção da área de crescimento, reforço da estrutura e nova esmaltação. Indicado para alongamentos feitos no estúdio.",
         includes=["Correção do crescimento", "Reforço estrutural", "Nova esmaltação em gel"], care=["Agende antes de a unha descolar", "Informe quebras com antecedência"]),
    dict(slug="esmaltacao-em-gel", name="Esmaltação em gel", cat="esmaltacao", duration=60, buffer=10, price="70", featured=True, tone="#EFD3D2",
         short="Cor intensa, brilho duradouro e secagem imediata.",
         description="Esmaltação em gel sobre a unha natural, com preparo da cutícula e acabamento de alto brilho.",
         includes=["Preparo da unha natural", "Esmaltação em gel", "Acabamento brilho ou fosco"], care=["Hidrate as cutículas diariamente"]),
    dict(slug="francesinha", name="Francesinha", cat="nail-art", duration=30, buffer=0, price="25", price_from=True, featured=True, addon=True, tone="#F1E8E1",
         short="Clássica ou colorida, com linha precisa.",
         description="Adicional de francesinha clássica, colorida ou invertida, aplicada sobre esmaltação em gel ou alongamento.",
         includes=["Desenho da linha do sorriso", "Cor à sua escolha"], care=[]),
    dict(slug="nail-art-pedrarias", name="Nail art com pedrarias", cat="nail-art", duration=30, buffer=0, price="30", price_from=True, addon=True, tone="#E9E2EC",
         short="Detalhes delicados com pedras e efeitos cromados.",
         description="Aplicação de pedrarias, efeito cromado ou perolado. O valor varia conforme a quantidade de unhas e a complexidade.",
         includes=["Planejamento do desenho", "Aplicação e selagem"], care=[]),
    dict(slug="remocao", name="Remoção de aplicação", cat="remocao", duration=30, buffer=0, price="30", removal=True, tone="#EDE6E1",
         short="Remoção cuidadosa de gel ou alongamento anterior.",
         description="Remoção de aplicação feita em outro lugar. Conforme o protocolo do estúdio, informe no agendamento para que o tempo seja reservado.",
         includes=["Remoção sem agredir a unha natural", "Hidratação"], care=[]),
]


class Command(BaseCommand):
    help = "Cria catálogo de exemplo, jornada da Olívia (dez/2026) e a usuária administradora de desenvolvimento."

    @transaction.atomic
    def handle(self, *args, **opts):
        if not settings.DEBUG:
            raise CommandError("seed_demo é só para desenvolvimento (DJANGO_DEBUG=true).")
        cats = {}
        for i, (slug, name) in enumerate(CATEGORIES):
            cats[slug], _ = Category.objects.update_or_create(slug=slug, defaults={"name": name, "sort_order": i})
        svcs = []
        for i, s in enumerate(SERVICES):
            obj, _ = Service.objects.update_or_create(slug=s["slug"], defaults=dict(
                category=cats[s["cat"]], name=s["name"], duration_minutes=s["duration"], buffer_after_minutes=s["buffer"], price=Decimal(s["price"]),
                price_is_from=s.get("price_from", False), featured=s.get("featured", False), is_addon=s.get("addon", False), is_removal=s.get("removal", False),
                tone=s["tone"], short_description=s["short"], description=s["description"], includes=s["includes"], care=s["care"], sort_order=i))
            svcs.append(obj)

        email = os.environ.get("SEED_ADMIN_EMAIL", "").lower()
        password = os.environ.get("SEED_ADMIN_PASSWORD", "")
        user = None
        if email and password:
            user = User.objects.filter(email=email).first()
            if not user:
                user = User.objects.create_superuser(email=email, password=password, name="Olívia")
                self.stdout.write(f"Usuária administradora criada: {email} (senha definida em SEED_ADMIN_PASSWORD no .env)")
        else:
            self.stdout.write("SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD ausentes: nenhuma usuária criada.")

        prof, _ = Professional.objects.get_or_create(display_name="Olívia", defaults={"role_title": "Nail designer", "user": user})
        if user and not prof.user_id:
            prof.user = user
            prof.save(update_fields=["user"])
        prof.services.set(svcs)
        if not prof.rules.exists():
            # Jornada base (a confirmar): seg–sáb 08h–20h.
            AvailabilityRule.objects.bulk_create(AvailabilityRule(professional=prof, weekday=wd, start_time=time(8), end_time=time(20)) for wd in range(6))
        # Comunicado de dezembro/2026.
        special = {date(2026, 12, d): (time(8), time(21)) for d in range(1, 19)}
        special.update({date(2026, 12, d): (time(8), time(20)) for d in range(19, 31)})
        special[date(2026, 12, 24)] = (time(8), time(17))
        for d, (s, e) in special.items():
            if d.weekday() == 6:
                continue
            AvailabilityException.objects.update_or_create(professional=prof, date=d, defaults={"closed": False, "start_time": s, "end_time": e, "reason": "Horário de dezembro"})
        AvailabilityException.objects.update_or_create(professional=prof, date=date(2026, 12, 31), defaults={"closed": True, "start_time": None, "end_time": None, "reason": "Sem atendimento (comunicado de dezembro)"})
        self.stdout.write(self.style.SUCCESS(f"Catálogo: {len(svcs)} serviços · Profissional: {prof} · Exceções de dezembro aplicadas."))
