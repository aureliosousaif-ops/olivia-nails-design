from datetime import date, datetime, time
from decimal import Decimal
from zoneinfo import ZoneInfo

import pytest

from apps.catalog.models import Category, Service
from apps.scheduling.models import AvailabilityRule, Professional

TZ = ZoneInfo("America/Sao_Paulo")
# Segunda-feira de referência, longe de "agora", para os testes não dependerem do relógio.
MONDAY = date(2027, 3, 1)
NOW = datetime(2027, 2, 26, 9, 0, tzinfo=TZ)  # sexta anterior


def at(day: date, hh: int, mm: int = 0) -> datetime:
    return datetime.combine(day, time(hh, mm), tzinfo=TZ)


@pytest.fixture(autouse=True)
def _locmem_cache(settings):
    settings.REST_FRAMEWORK = {**settings.REST_FRAMEWORK, "DEFAULT_THROTTLE_RATES": {k: "10000/minute" for k in settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]}}


@pytest.fixture
def catalog(db):
    cat = Category.objects.create(name="Alongamento", slug="alongamento")
    art = Category.objects.create(name="Nail art", slug="nail-art", sort_order=1)
    rem = Category.objects.create(name="Remoção", slug="remocao", sort_order=2)
    return {
        "gel": Service.objects.create(category=cat, name="Alongamento em gel", slug="alongamento-em-gel", duration_minutes=150, buffer_after_minutes=15, price=Decimal("160")),
        "art": Service.objects.create(category=art, name="Francesinha", slug="francesinha", duration_minutes=30, price=Decimal("25"), is_addon=True, price_is_from=True),
        "removal": Service.objects.create(category=rem, name="Remoção", slug="remocao", duration_minutes=30, price=Decimal("30"), is_removal=True),
    }


@pytest.fixture
def olivia(db, catalog):
    p = Professional.objects.create(display_name="Olívia")
    for wd in range(6):  # seg–sáb 08–20
        AvailabilityRule.objects.create(professional=p, weekday=wd, start_time=time(8), end_time=time(20))
    return p
