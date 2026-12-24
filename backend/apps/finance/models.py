from django.conf import settings
from django.db import models

from apps.core.models import TimeStamped


class PaymentMethod(models.TextChoices):
    PIX = "pix", "PIX"
    CASH = "dinheiro", "Dinheiro"
    DEBIT = "debito", "Cartão de débito"
    CREDIT = "credito", "Cartão de crédito"
    OTHER = "outro", "Outro"


class Payment(TimeStamped):
    class Kind(models.TextChoices):
        DEPOSIT = "sinal", "Sinal"
        BALANCE = "restante", "Pagamento do atendimento"
        OTHER = "avulso", "Receita avulsa"
        REFUND = "estorno", "Estorno"

    class Status(models.TextChoices):
        PENDING = "pendente", "Pendente"
        CONFIRMED = "confirmado", "Confirmado"
        RETAINED = "retido", "Sinal retido"
        REFUNDED = "estornado", "Estornado"

    appointment = models.ForeignKey("scheduling.Appointment", null=True, blank=True, on_delete=models.PROTECT, related_name="payments")
    kind = models.CharField(max_length=10, choices=Kind.choices)
    method = models.CharField(max_length=10, choices=PaymentMethod.choices, default=PaymentMethod.PIX)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    fee_amount = models.DecimalField("taxa da maquininha", max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    description = models.CharField(max_length=160, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)

    class Meta:
        ordering = ["-paid_at", "-created_at"]
        indexes = [models.Index(fields=["paid_at"])]


class ExpenseCategory(models.Model):
    name = models.CharField(max_length=60, unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Expense(TimeStamped):
    category = models.ForeignKey(ExpenseCategory, on_delete=models.PROTECT, related_name="expenses")
    description = models.CharField(max_length=160)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    method = models.CharField(max_length=10, choices=PaymentMethod.choices, default=PaymentMethod.PIX)
    paid_at = models.DateField()

    class Meta:
        ordering = ["-paid_at", "-created_at"]
        indexes = [models.Index(fields=["paid_at"])]
