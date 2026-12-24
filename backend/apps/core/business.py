"""Configurações do negócio com valores padrão.

Regras marcadas "protocolo" foram confirmadas no protocolo de atendimento publicado
no Instagram; as demais são sugestões a confirmar com a proprietária.
"""

from decimal import Decimal

from .models import Setting

DEFAULTS: dict[str, object] = {
    "studio_name": "Olívia Nails Design",
    "whatsapp": "",  # a confirmar
    "instagram": "@olivia_nailsdesign",
    "email": "",
    "address_line": "Rua 01, esquina com a Rua 13, nº 55",
    "address_district": "Setor Jardim América",
    "address_reference": "Em frente ao Campo da Trimil, próximo ao Colégio Integral Rita Andrade",
    "address_city": "",  # a confirmar
    "pix_key": "",  # a definir (preferir chave aleatória ou CNPJ)
    "deposit_default": "30.00",  # protocolo
    "deposit_window_minutes": 120,  # sugestão
    "late_tolerance_minutes": 15,  # protocolo
    "reschedule_min_hours": 24,  # protocolo
    "min_notice_hours": 2,  # sugestão
    "max_days_ahead": 60,  # sugestão
    "slot_step_minutes": 30,
    "max_reschedules": 1,  # sugestão
    "online_booking_open": True,
    "policies_version": "2026-12",
}

# Dados do estúdio exibidos no site: editáveis também pelo desenvolvedor.
# Regras de agenda, sinal e chave PIX ficam só com a proprietária.
CONTENT_KEYS = {
    "studio_name", "whatsapp", "instagram", "email", "address_line", "address_district", "address_reference", "address_city",
}

PUBLIC_KEYS = [
    "studio_name", "whatsapp", "instagram", "email", "address_line", "address_district",
    "address_reference", "address_city", "deposit_default", "late_tolerance_minutes",
    "reschedule_min_hours", "max_days_ahead", "online_booking_open", "policies_version",
]


def get_all() -> dict[str, object]:
    data = dict(DEFAULTS)
    data.update({s.key: s.value for s in Setting.objects.all()})
    return data


def get(key: str):
    try:
        return Setting.objects.get(pk=key).value
    except Setting.DoesNotExist:
        return DEFAULTS[key]


def get_int(key: str) -> int:
    return int(get(key))


def get_decimal(key: str) -> Decimal:
    return Decimal(str(get(key)))


def update(values: dict[str, object]) -> dict[str, object]:
    for key, value in values.items():
        if key not in DEFAULTS:
            raise KeyError(key)
        Setting.objects.update_or_create(key=key, defaults={"value": value})
    return get_all()
