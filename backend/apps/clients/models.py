import re

from django.db import models

from apps.core.models import TimeStamped


def normalize_phone(raw: str) -> str:
    """Normaliza telefone brasileiro para E.164 (+55DDDNUMERO). Lança ValueError se inválido."""
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("55") and len(digits) in (12, 13):
        digits = digits[2:]
    if len(digits) not in (10, 11):
        raise ValueError("Informe um WhatsApp com DDD")
    return f"+55{digits}"


def format_phone(e164: str) -> str:
    d = e164.removeprefix("+55")
    if len(d) == 11:
        return f"({d[:2]}) {d[2:7]}-{d[7:]}"
    if len(d) == 10:
        return f"({d[:2]}) {d[2:6]}-{d[6:]}"
    return e164


class Client(TimeStamped):
    name = models.CharField(max_length=120)
    phone = models.CharField("WhatsApp (E.164)", max_length=20, unique=True)
    email = models.EmailField(blank=True)
    birthday = models.DateField(null=True, blank=True)
    notes = models.TextField("observações internas", blank=True)
    consent_at = models.DateTimeField("consentimento LGPD", null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
