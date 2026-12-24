from django.conf import settings
from django.db import models

from apps.core.models import TimeStamped


class Professional(TimeStamped):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="professional")
    display_name = models.CharField(max_length=80)
    role_title = models.CharField(max_length=80, default="Nail designer")
    bio = models.TextField(blank=True)
    color = models.CharField(max_length=7, default="#5B3A63")
    photo = models.ImageField(upload_to="professionals/", null=True, blank=True)
    services = models.ManyToManyField("catalog.Service", blank=True, related_name="professionals")
    accepts_online = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_name"]

    def __str__(self):
        return self.display_name


class AvailabilityRule(models.Model):
    """Jornada semanal. weekday segue Python: 0 = segunda ... 6 = domingo."""

    professional = models.ForeignKey(Professional, on_delete=models.CASCADE, related_name="rules")
    weekday = models.PositiveSmallIntegerField()
    start_time = models.TimeField()
    end_time = models.TimeField()

    class Meta:
        ordering = ["weekday", "start_time"]
        constraints = [models.CheckConstraint(condition=models.Q(end_time__gt=models.F("start_time")), name="rule_end_after_start")]


class AvailabilityException(models.Model):
    """Exceção por data (feriado, horário especial). Sempre vence a regra semanal."""

    professional = models.ForeignKey(Professional, on_delete=models.CASCADE, related_name="exceptions")
    date = models.DateField()
    closed = models.BooleanField(default=False)
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)
    reason = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["date"]
        constraints = [models.UniqueConstraint(fields=["professional", "date"], name="one_exception_per_day")]


class ScheduleBlock(TimeStamped):
    """Bloqueio de agenda. recurrence=daily/weekly repete o mesmo horário até `until`."""

    class Recurrence(models.TextChoices):
        NONE = "none", "Não repete"
        DAILY = "daily", "Todos os dias"
        WEEKLY = "weekly", "Toda semana"

    professional = models.ForeignKey(Professional, on_delete=models.CASCADE, related_name="blocks")
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    recurrence = models.CharField(max_length=10, choices=Recurrence.choices, default=Recurrence.NONE)
    until = models.DateField(null=True, blank=True)
    reason = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["starts_at"]
        constraints = [models.CheckConstraint(condition=models.Q(ends_at__gt=models.F("starts_at")), name="block_end_after_start")]


class Appointment(TimeStamped):
    class Status(models.TextChoices):
        AWAITING_DEPOSIT = "aguardando", "Aguardando sinal"
        CONFIRMED = "confirmado", "Confirmado"
        COMPLETED = "concluido", "Concluído"
        NO_SHOW = "faltou", "Faltou"
        CANCELLED = "cancelado", "Cancelado"
        EXPIRED = "expirado", "Expirado"

    ACTIVE = (Status.AWAITING_DEPOSIT, Status.CONFIRMED)

    class Source(models.TextChoices):
        SITE = "site", "Site"
        PANEL = "painel", "Painel"

    code = models.CharField(max_length=12, unique=True)
    client = models.ForeignKey("clients.Client", on_delete=models.PROTECT, related_name="appointments")
    professional = models.ForeignKey(Professional, on_delete=models.PROTECT, related_name="appointments")
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    blocked_until = models.DateTimeField(help_text="Fim + intervalo de preparo")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.AWAITING_DEPOSIT)
    source = models.CharField(max_length=8, choices=Source.choices, default=Source.SITE)
    needs_removal = models.BooleanField(default=False)
    client_notes = models.TextField(blank=True)
    internal_notes = models.TextField(blank=True)
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    price_is_from = models.BooleanField(default=False)
    deposit_amount = models.DecimalField(max_digits=10, decimal_places=2)
    deposit_due_at = models.DateTimeField(null=True, blank=True)
    reschedule_count = models.PositiveSmallIntegerField(default=0)
    manage_token_hash = models.CharField(max_length=64, blank=True)
    policies_accepted_at = models.DateTimeField(null=True, blank=True)
    policies_version = models.CharField(max_length=20, blank=True)
    reference_image = models.ImageField(upload_to="references/", null=True, blank=True)

    class Meta:
        ordering = ["starts_at"]
        indexes = [
            models.Index(fields=["professional", "starts_at"]),
            models.Index(fields=["status", "deposit_due_at"]),
        ]
        constraints = [models.CheckConstraint(condition=models.Q(ends_at__gt=models.F("starts_at")), name="appt_end_after_start")]

    def __str__(self):
        return f"{self.code} · {self.client}"


class AppointmentService(models.Model):
    """Cópia do serviço no momento do agendamento: mudar o catálogo não altera o histórico."""

    appointment = models.ForeignKey(Appointment, on_delete=models.CASCADE, related_name="items")
    service = models.ForeignKey("catalog.Service", null=True, on_delete=models.SET_NULL)
    name = models.CharField(max_length=120)
    duration_minutes = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)


class AppointmentEvent(models.Model):
    """Trilha de auditoria do agendamento."""

    appointment = models.ForeignKey(Appointment, on_delete=models.CASCADE, related_name="events")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    type = models.CharField(max_length=30)
    data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
