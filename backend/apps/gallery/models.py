import uuid

from django.db import models

from apps.core.models import TimeStamped


def gallery_path(_instance, filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "jpg"
    return f"gallery/{uuid.uuid4().hex}.{ext}"


class GalleryTag(models.Model):
    name = models.CharField(max_length=60)
    slug = models.SlugField(max_length=60, unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class GalleryItem(TimeStamped):
    image = models.ImageField(upload_to=gallery_path)
    alt_text = models.CharField("texto alternativo", max_length=200)
    caption = models.CharField(max_length=200, blank=True)
    service = models.ForeignKey("catalog.Service", null=True, blank=True, on_delete=models.SET_NULL, related_name="gallery_items")
    tags = models.ManyToManyField(GalleryTag, blank=True, related_name="items")
    is_featured = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "-created_at"]
