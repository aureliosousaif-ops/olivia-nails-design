from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create(self, email, password, **extra):
        if not email:
            raise ValueError("E-mail é obrigatório")
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.update(is_staff=True, is_superuser=True, role=User.Role.ADMIN)
        return self._create(email, password, **extra)


class User(AbstractUser):
    """Usuária do painel. Login por e-mail; papel define o que pode ver e fazer."""

    class Role(models.TextChoices):
        ADMIN = "admin", "Proprietária"
        PROFESSIONAL = "profissional", "Profissional"
        RECEPTION = "recepcao", "Recepção"
        DEVELOPER = "desenvolvedor", "Desenvolvedor"

    username = None
    email = models.EmailField("e-mail", unique=True)
    name = models.CharField("nome", max_length=120, blank=True)
    role = models.CharField("papel", max_length=20, choices=Role.choices, default=Role.PROFESSIONAL)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    objects = UserManager()

    def __str__(self):
        return self.name or self.email

    @property
    def is_owner(self) -> bool:
        return self.role == self.Role.ADMIN or self.is_superuser

    @property
    def is_team(self) -> bool:
        """Equipe do estúdio: acessa agenda e clientes. O desenvolvedor não."""
        return self.is_superuser or self.role in (self.Role.ADMIN, self.Role.PROFESSIONAL, self.Role.RECEPTION)

    @property
    def can_edit_content(self) -> bool:
        """Pode mudar o conteúdo do site (catálogo, galeria, profissionais, dados do estúdio)."""
        return self.is_owner or self.role == self.Role.DEVELOPER
