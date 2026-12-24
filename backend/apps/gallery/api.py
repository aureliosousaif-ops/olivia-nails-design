from io import BytesIO

from django.core.files.uploadedfile import InMemoryUploadedFile
from django.utils.text import slugify
from PIL import Image, ImageOps
from rest_framework import serializers, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Service
from apps.core.permissions import ContentWriteTeamRead

from .models import GalleryItem, GalleryTag

MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def strip_metadata(upload, fmt: str):
    """Regrava a imagem sem EXIF (remove localização GPS e dados do aparelho), respeitando a rotação."""
    upload.seek(0)
    with Image.open(upload) as img:
        img = ImageOps.exif_transpose(img)
        if fmt == "JPEG" and img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
        img.thumbnail((2400, 2400))
        out = BytesIO()
        img.save(out, format=fmt, quality=88, optimize=True)
    out.seek(0)
    return InMemoryUploadedFile(out, "image", upload.name, Image.MIME[fmt], out.getbuffer().nbytes, None)


class GalleryItemSerializer(serializers.ModelSerializer):
    alt = serializers.CharField(source="alt_text", max_length=200)
    serviceId = serializers.PrimaryKeyRelatedField(source="service", queryset=Service.objects.all(), required=False, allow_null=True)
    featured = serializers.BooleanField(source="is_featured", required=False)
    published = serializers.BooleanField(source="is_published", required=False, default=True)  # multipart trata ausente como False
    sortOrder = serializers.IntegerField(source="sort_order", required=False)
    tags = serializers.ListField(child=serializers.CharField(max_length=60), required=False, write_only=True)
    url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryItem
        fields = ["id", "image", "url", "alt", "caption", "serviceId", "featured", "published", "sortOrder", "tags"]
        extra_kwargs = {"image": {"write_only": True, "required": False}}

    def get_url(self, obj):
        return obj.image.url if obj.image else None

    def validate_image(self, image):
        if image.size > MAX_IMAGE_BYTES:
            raise serializers.ValidationError("Imagem acima de 5 MB.")
        fmt = getattr(getattr(image, "image", None), "format", None)
        if fmt not in ALLOWED_FORMATS:
            raise serializers.ValidationError("Envie JPG, PNG ou WEBP.")
        return strip_metadata(image, fmt)

    def validate(self, attrs):
        if not self.instance and not attrs.get("image"):
            raise serializers.ValidationError({"image": "Envie uma imagem."})
        return attrs

    def _set_tags(self, item, names):
        tags = []
        for n in {n.strip() for n in names if n.strip()}:
            tag, _ = GalleryTag.objects.get_or_create(slug=slugify(n)[:60] or "tag", defaults={"name": n})
            tags.append(tag)
        item.tags.set(tags)

    def create(self, validated):
        names = validated.pop("tags", None)
        item = super().create(validated)
        if names is not None:
            self._set_tags(item, names)
        return item

    def update(self, instance, validated):
        names = validated.pop("tags", None)
        item = super().update(instance, validated)
        if names is not None:
            self._set_tags(item, names)
        return item

    def to_representation(self, obj):
        data = super().to_representation(obj)
        data["tags"] = [t.name for t in obj.tags.all()]
        return data


class GalleryViewSet(viewsets.ModelViewSet):
    permission_classes = [ContentWriteTeamRead]
    serializer_class = GalleryItemSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    queryset = GalleryItem.objects.prefetch_related("tags")
    pagination_class = None

    def perform_destroy(self, instance):
        image = instance.image
        instance.delete()
        if image:
            image.delete(save=False)


class PublicGalleryView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        qs = GalleryItem.objects.filter(is_published=True).prefetch_related("tags")
        if request.query_params.get("featured") == "1":
            qs = qs.filter(is_featured=True)
        return Response(GalleryItemSerializer(qs[:120], many=True).data)
