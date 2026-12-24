from django.core.validators import MinValueValidator
from django.db import models

from apps.core.models import TimeStamped


class Category(TimeStamped):
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=80, unique=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name


class Service(TimeStamped):
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="services")
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    short_description = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    includes = models.JSONField(default=list, blank=True)
    care = models.JSONField(default=list, blank=True)
    duration_minutes = models.PositiveIntegerField(validators=[MinValueValidator(5)])
    buffer_after_minutes = models.PositiveIntegerField(default=0)
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    price_is_from = models.BooleanField("preço 'a partir de'", default=False)
    deposit_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Vazio = sinal padrão")
    is_public = models.BooleanField("visível no site", default=True)
    bookable_online = models.BooleanField("agendável online", default=True)
    is_removal = models.BooleanField("é o serviço de remoção", default=False)
    is_addon = models.BooleanField("adicional (não agenda sozinho)", default=False)
    featured = models.BooleanField("destaque na home", default=False)
    tone = models.CharField(max_length=7, default="#F1E8E1", help_text="Cor do espaço de foto enquanto não há foto")
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["category__sort_order", "sort_order", "name"]

    def __str__(self):
        return self.name
