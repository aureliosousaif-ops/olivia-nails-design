from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.exceptions import BusinessError
from apps.core.permissions import ContentWriteTeamRead

from .models import Category, Service


class CategorySerializer(serializers.ModelSerializer):
    sortOrder = serializers.IntegerField(source="sort_order", required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)
    count = serializers.IntegerField(read_only=True, required=False)
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "sortOrder", "isActive", "count"]

    def validate(self, attrs):
        if not attrs.get("slug") and attrs.get("name"):
            attrs["slug"] = slugify(attrs["name"])
        return attrs


class ServiceSerializer(serializers.ModelSerializer):
    categoryId = serializers.PrimaryKeyRelatedField(source="category", queryset=Category.objects.all())
    duration = serializers.IntegerField(source="duration_minutes", min_value=5, max_value=600)
    buffer = serializers.IntegerField(source="buffer_after_minutes", min_value=0, max_value=120, required=False)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0, coerce_to_string=False)
    priceFrom = serializers.BooleanField(source="price_is_from", required=False)
    short = serializers.CharField(source="short_description", required=False, allow_blank=True, max_length=200)
    deposit = serializers.DecimalField(source="deposit_amount", max_digits=10, decimal_places=2, min_value=0, required=False, allow_null=True, coerce_to_string=False)
    isPublic = serializers.BooleanField(source="is_public", required=False)
    bookableOnline = serializers.BooleanField(source="bookable_online", required=False)
    isRemoval = serializers.BooleanField(source="is_removal", required=False)
    isAddon = serializers.BooleanField(source="is_addon", required=False)
    active = serializers.BooleanField(source="is_active", required=False)
    sortOrder = serializers.IntegerField(source="sort_order", required=False)
    includes = serializers.ListField(child=serializers.CharField(max_length=160), required=False, max_length=20)
    care = serializers.ListField(child=serializers.CharField(max_length=160), required=False, max_length=20)
    tone = serializers.RegexField(r"^#[0-9A-Fa-f]{6}$", required=False)
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = Service
        fields = [
            "id", "slug", "name", "categoryId", "duration", "buffer", "price", "priceFrom", "short", "description",
            "includes", "care", "tone", "featured", "deposit", "isPublic", "bookableOnline", "isRemoval", "isAddon",
            "active", "sortOrder",
        ]

    def validate(self, attrs):
        if not attrs.get("slug") and attrs.get("name"):
            base = slugify(attrs["name"])[:110] or "servico"
            slug, i = base, 2
            while Service.objects.filter(slug=slug).exclude(pk=getattr(self.instance, "pk", None)).exists():
                slug, i = f"{base}-{i}", i + 1
            attrs["slug"] = slug
        return attrs


PUBLIC_SERVICE_FIELDS = [
    "id", "slug", "name", "categoryId", "duration", "buffer", "price", "priceFrom", "short",
    "description", "includes", "care", "tone", "featured", "isRemoval", "isAddon", "bookableOnline",
]


class PublicServiceSerializer(ServiceSerializer):
    class Meta(ServiceSerializer.Meta):
        fields = PUBLIC_SERVICE_FIELDS


def public_services():
    return Service.objects.filter(is_active=True, is_public=True, category__is_active=True).select_related("category")


class PublicCatalogView(APIView):
    """Categorias + serviços públicos numa única chamada (a home e /servicos usam os dois)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        services = public_services()
        cats = Category.objects.filter(is_active=True).annotate(count=Count("services", filter=Q(services__in=services))).filter(count__gt=0)
        return Response({"categories": CategorySerializer(cats, many=True).data, "services": PublicServiceSerializer(services, many=True).data})


class PublicServiceDetailView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request, slug):
        return Response(PublicServiceSerializer(get_object_or_404(public_services(), slug=slug)).data)


class CategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [ContentWriteTeamRead]
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.annotate(count=Count("services", filter=Q(services__is_active=True)))

    def destroy(self, request, *args, **kwargs):
        cat = self.get_object()
        if cat.services.exists():
            raise BusinessError("Mova ou arquive os serviços desta categoria antes de excluí-la.", "category_in_use")
        cat.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ServiceViewSet(viewsets.ModelViewSet):
    permission_classes = [ContentWriteTeamRead]
    serializer_class = ServiceSerializer
    pagination_class = None
    queryset = Service.objects.select_related("category")

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        # O sinal específico do serviço é regra de pagamento: só a proprietária define.
        if request.method in ("POST", "PUT", "PATCH") and "deposit" in request.data and not request.user.is_owner:
            raise BusinessError("O sinal do serviço só pode ser definido pela proprietária.", "forbidden", 403)

    def destroy(self, request, *args, **kwargs):
        # Arquiva em vez de apagar: o histórico de agendamentos continua íntegro.
        svc = self.get_object()
        svc.is_active = False
        svc.save(update_fields=["is_active", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
