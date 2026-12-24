from datetime import timedelta
from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.scheduling.models import Appointment

pytestmark = pytest.mark.django_db
PASSWORD = "senha-de-teste-123"


def next_monday():
    d = timezone.localdate() + timedelta(days=7)
    return d + timedelta(days=(7 - d.weekday()) % 7)


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def owner(olivia):
    u = User.objects.create_user(email="dona@ex.com", password=PASSWORD, role=User.Role.ADMIN, name="Dona")
    olivia.user = u
    olivia.save()
    return u


@pytest.fixture
def owner_api(owner):
    c = APIClient()
    c.force_authenticate(owner)
    return c


@pytest.fixture
def reception_api(olivia):
    c = APIClient()
    c.force_authenticate(User.objects.create_user(email="rec@ex.com", password=PASSWORD, role=User.Role.RECEPTION))
    return c


def booking(catalog, day, hhmm="10:00", **kw):
    data = {"serviceIds": [catalog["gel"].id], "date": day.isoformat(), "time": hhmm, "name": "Maria Teste", "phone": "(62) 98888-1111", "acceptedPolicies": True}
    data.update(kw)
    return data


class TestPublic:
    def test_catalog_hides_private_services(self, api, catalog):
        catalog["removal"].is_public = False
        catalog["removal"].save()
        r = api.get("/api/v1/public/catalog")
        assert r.status_code == 200
        slugs = {s["slug"] for s in r.json()["services"]}
        assert "remocao" not in slugs and "alongamento-em-gel" in slugs
        assert {"duration", "priceFrom", "categoryId"} <= set(r.json()["services"][0])

    def test_availability_and_booking_flow(self, api, olivia, catalog):
        day = next_monday()
        slots = api.get(f"/api/v1/public/availability/slots?services={catalog['gel'].id}&date={day}").json()["slots"]
        assert {"time": "10:00", "available": True} in slots
        days = api.get(f"/api/v1/public/availability/days?services={catalog['gel'].id}&month={day:%Y-%m}").json()["days"]
        assert day.isoformat() in days

        r = api.post("/api/v1/public/appointments", booking(catalog, day), format="json")
        assert r.status_code == 201, r.json()
        body = r.json()
        assert body["status"] == "aguardando" and body["start"] == "10:00" and body["manageToken"]
        assert "phone" not in str(body.get("client", ""))  # resposta pública não expõe dados de contato

        slots = api.get(f"/api/v1/public/availability/slots?services={catalog['gel'].id}&date={day}").json()["slots"]
        assert {"time": "10:00", "available": False} in slots

        again = api.post("/api/v1/public/appointments", booking(catalog, day, phone="62977776666"), format="json")
        assert again.status_code == 409 and again.json()["code"] == "slot_taken"

    def test_validation_and_honeypot(self, api, olivia, catalog):
        day = next_monday()
        r = api.post("/api/v1/public/appointments", booking(catalog, day, phone="123"), format="json")
        assert r.status_code == 400 and r.json()["code"] == "invalid_phone"
        r = api.post("/api/v1/public/appointments", booking(catalog, day, website="spam"), format="json")
        assert r.status_code == 400
        r = api.post("/api/v1/public/appointments", {"name": "x"}, format="json")
        assert r.status_code == 400 and r.json()["fields"]

    def test_manage_requires_valid_token(self, api, olivia, catalog):
        body = api.post("/api/v1/public/appointments", booking(catalog, next_monday()), format="json").json()
        bad = api.post("/api/v1/public/appointments/lookup", {"code": body["code"], "token": "errado"}, format="json")
        assert bad.status_code == 404
        ok = api.post("/api/v1/public/appointments/lookup", {"code": body["code"].lower(), "token": body["manageToken"]}, format="json")
        assert ok.status_code == 200 and ok.json()["canChange"] is True
        cancel = api.post("/api/v1/public/appointments/cancel", {"code": body["code"], "token": body["manageToken"]}, format="json")
        assert cancel.json()["status"] == "cancelado"
        assert api.post("/api/v1/public/appointments/delete", {"code": body["code"], "token": body["manageToken"]}, format="json").status_code == 404


class TestAuth:
    def test_login_with_csrf_and_me(self, owner):
        c = APIClient(enforce_csrf_checks=True)
        assert c.post("/api/v1/auth/login", {"email": "dona@ex.com", "password": PASSWORD}, format="json").status_code == 403  # sem CSRF
        c.get("/api/v1/auth/csrf")
        token = c.cookies["csrftoken"].value
        r = c.post("/api/v1/auth/login", {"email": "DONA@ex.com", "password": PASSWORD}, format="json", HTTP_X_CSRFTOKEN=token)
        assert r.status_code == 200 and r.json()["isOwner"]
        assert c.get("/api/v1/auth/me").json()["email"] == "dona@ex.com"
        # Sessão autenticada continua exigindo CSRF em escrita.
        assert c.post("/api/v1/admin/categories", {"name": "Nova"}, format="json").status_code == 403

    def test_wrong_password_generic_message(self, api, owner):
        r = api.post("/api/v1/auth/login", {"email": "dona@ex.com", "password": "x"}, format="json")
        assert r.status_code == 400 and r.json()["code"] == "invalid_credentials"
        r2 = api.post("/api/v1/auth/login", {"email": "naoexiste@ex.com", "password": "x"}, format="json")
        assert r2.json()["message"] == r.json()["message"]

    def test_panel_requires_login(self, api, olivia):
        for url in ("/api/v1/admin/dashboard", "/api/v1/admin/appointments", "/api/v1/admin/clients", "/api/v1/auth/me"):
            assert api.get(url).status_code == 403


class TestPermissions:
    def test_reception_cannot_see_finance_or_settings(self, reception_api):
        for url in ("/api/v1/admin/finance/summary", "/api/v1/admin/reports", "/api/v1/admin/settings", "/api/v1/admin/finance/payments"):
            assert reception_api.get(url).status_code == 403
        assert reception_api.get("/api/v1/admin/dashboard").json()["monthRevenue"] is None

    def test_reception_reads_but_cannot_edit_catalog(self, reception_api, catalog):
        assert reception_api.get("/api/v1/admin/services").status_code == 200
        assert reception_api.post("/api/v1/admin/categories", {"name": "X"}, format="json").status_code == 403

    def test_professional_sees_only_own_agenda(self, owner_api, olivia, catalog):
        from apps.scheduling.models import AvailabilityRule, Professional
        other_user = User.objects.create_user(email="prof2@ex.com", password=PASSWORD, role=User.Role.PROFESSIONAL)
        other = Professional.objects.create(display_name="Outra", user=other_user)
        for wd in range(6):
            AvailabilityRule.objects.create(professional=other, weekday=wd, start_time="08:00", end_time="20:00")
        day = next_monday()
        owner_api.post("/api/v1/admin/appointments", {**booking(catalog, day), "professionalId": olivia.id}, format="json")
        c = APIClient()
        c.force_authenticate(other_user)
        assert c.get("/api/v1/admin/appointments").json()["count"] == 0
        assert owner_api.get("/api/v1/admin/appointments").json()["count"] == 1


class TestPanelFlow:
    def test_create_confirm_complete_and_finance(self, owner_api, olivia, catalog):
        day = next_monday()
        r = owner_api.post("/api/v1/admin/appointments", {**booking(catalog, day, "14:00"), "professionalId": olivia.id}, format="json")
        assert r.status_code == 201, r.json()
        appt = r.json()
        assert appt["status"] == "aguardando" and appt["client"]["phone"] == "(62) 98888-1111"
        r = owner_api.post(f"/api/v1/admin/appointments/{appt['id']}/confirm-deposit", {"method": "pix"}, format="json")
        assert r.json()["status"] == "confirmado"
        r = owner_api.post(f"/api/v1/admin/appointments/{appt['id']}/complete", {"method": "dinheiro"}, format="json")
        assert r.json()["status"] == "concluido"
        assert sum(p["amount"] for p in r.json()["payments"]) == 160
        summary = owner_api.get("/api/v1/admin/finance/summary").json()
        assert summary["revenue"] == 160 and summary["deposits"] == 30
        # Ação inválida para o estado atual
        r = owner_api.post(f"/api/v1/admin/appointments/{appt['id']}/cancel", {}, format="json")
        assert r.status_code == 409

    def test_calendar_and_blocks(self, owner_api, olivia, catalog):
        day = next_monday()
        tz = timezone.get_current_timezone()
        from datetime import datetime, time
        start = datetime.combine(day, time(12), tzinfo=tz)
        r = owner_api.post("/api/v1/admin/blocks", {"professionalId": olivia.id, "startsAt": start.isoformat(), "endsAt": (start + timedelta(hours=1)).isoformat(), "reason": "Almoço", "recurrence": "daily"}, format="json")
        assert r.status_code == 201, r.json()
        cal = owner_api.get(f"/api/v1/admin/calendar?from={day}&to={day + timedelta(days=2)}").json()
        assert len([b for b in cal["blocks"] if b["reason"] == "Almoço"]) == 3
        assert cal["days"][0]["hours"] == [["08:00", "20:00"]]

    def test_settings_validation(self, owner_api):
        assert owner_api.patch("/api/v1/admin/settings", {"min_notice_hours": 500}, format="json").status_code == 400
        assert owner_api.patch("/api/v1/admin/settings", {"hack": 1}, format="json").status_code == 400
        r = owner_api.patch("/api/v1/admin/settings", {"deposit_default": "35", "whatsapp": "62999990000"}, format="json")
        assert r.status_code == 200 and r.json()["deposit_default"] == "35.00"
        assert APIClient().get("/api/v1/public/settings").json()["deposit_default"] == 35.0

    def test_gallery_upload_validates_image(self, owner_api, tmp_path, settings):
        settings.MEDIA_ROOT = tmp_path
        fake = SimpleUploadedFile("x.jpg", b"not an image", content_type="image/jpeg")
        assert owner_api.post("/api/v1/admin/gallery", {"image": fake, "alt": "Unhas"}, format="multipart").status_code == 400
        buf = BytesIO()
        exif = Image.Exif()
        exif[0x010F] = "CameraTeste"  # fabricante
        Image.new("RGB", (20, 20), "pink").save(buf, "JPEG", exif=exif)
        img = SimpleUploadedFile("y.jpg", buf.getvalue(), content_type="image/jpeg")
        r = owner_api.post("/api/v1/admin/gallery", {"image": img, "alt": "Unhas nude", "tags": ["Alongamento"]}, format="multipart")
        assert r.status_code == 201, r.json()
        assert r.json()["url"].startswith("/media/gallery/") and r.json()["tags"] == ["Alongamento"]
        assert APIClient().get("/api/v1/public/gallery").json()[0]["alt"] == "Unhas nude"
        from apps.gallery.models import GalleryItem
        item = GalleryItem.objects.get()
        with Image.open(item.image.path) as saved:
            assert not saved.getexif()  # metadados removidos
        path = item.image.path
        assert owner_api.delete(f"/api/v1/admin/gallery/{item.id}").status_code == 204
        import os
        assert not os.path.exists(path)

    def test_clients_search_and_detail(self, owner_api, olivia, catalog):
        owner_api.post("/api/v1/admin/appointments", {**booking(catalog, next_monday()), "professionalId": olivia.id}, format="json")
        r = owner_api.get("/api/v1/admin/clients?q=98888").json()
        assert r["count"] == 1
        detail = owner_api.get(f"/api/v1/admin/clients/{r['results'][0]['id']}").json()
        assert len(detail["history"]) == 1
        assert owner_api.delete(f"/api/v1/admin/clients/{r['results'][0]['id']}").status_code == 405

    def test_schema_builds(self, api):
        assert api.get("/api/v1/schema").status_code == 200


def test_appointment_count_unchanged_by_failed_booking(api, olivia, catalog):
    api.post("/api/v1/public/appointments", booking(catalog, next_monday(), acceptedPolicies=False), format="json")
    assert Appointment.objects.count() == 0


class TestContentPermissions:
    """Conteúdo do site: só proprietária e desenvolvedor alteram; desenvolvedor não vê dados de clientes nem regras de pagamento."""

    @pytest.fixture
    def dev_api(self, olivia):
        c = APIClient()
        c.force_authenticate(User.objects.create_user(email="dev@ex.com", password=PASSWORD, role=User.Role.DEVELOPER))
        return c

    def test_developer_edits_content(self, dev_api, catalog, olivia):
        me = dev_api.get("/api/v1/auth/me").json()
        assert me["canEditContent"] and not me["isTeam"] and not me["isOwner"]
        assert dev_api.patch(f"/api/v1/admin/services/{catalog['gel'].id}", {"short": "Novo texto"}, format="json").status_code == 200
        assert dev_api.post("/api/v1/admin/categories", {"name": "Spa dos pés"}, format="json").status_code == 201
        assert dev_api.patch(f"/api/v1/admin/professionals/{olivia.id}", {"bio": "Nail designer"}, format="json").status_code == 200
        assert dev_api.patch("/api/v1/admin/settings", {"address_city": "Goiânia/GO"}, format="json").status_code == 200

    def test_developer_blocked_from_business_and_client_data(self, dev_api, olivia, catalog):
        for key, value in (("pix_key", "chave"), ("deposit_default", "1"), ("min_notice_hours", 1), ("online_booking_open", False)):
            assert dev_api.patch("/api/v1/admin/settings", {key: value}, format="json").status_code == 403, key
        assert dev_api.patch(f"/api/v1/admin/professionals/{olivia.id}", {"acceptsOnline": False}, format="json").status_code == 403
        assert dev_api.put(f"/api/v1/admin/professionals/{olivia.id}/rules", [], format="json").status_code == 403
        assert dev_api.patch(f"/api/v1/admin/services/{catalog['gel'].id}", {"deposit": "1.00"}, format="json").status_code == 403
        assert dev_api.post(f"/api/v1/admin/professionals/{olivia.id}/exceptions", {"date": "2027-03-10", "closed": True}, format="json").status_code == 403
        for url in ("/api/v1/admin/clients", "/api/v1/admin/appointments", "/api/v1/admin/dashboard", "/api/v1/admin/calendar", "/api/v1/admin/finance/summary", "/api/v1/admin/reports"):
            assert dev_api.get(url).status_code == 403, url

    def test_team_reads_but_cannot_edit_content(self, reception_api, catalog):
        assert reception_api.get("/api/v1/admin/services").status_code == 200
        assert reception_api.patch(f"/api/v1/admin/services/{catalog['gel'].id}", {"short": "x"}, format="json").status_code == 403
        assert reception_api.patch("/api/v1/admin/settings", {"address_city": "x"}, format="json").status_code == 403
        assert reception_api.post("/api/v1/admin/gallery", {}, format="multipart").status_code == 403

    def test_owner_keeps_full_settings_access(self, owner_api):
        assert owner_api.patch("/api/v1/admin/settings", {"min_notice_hours": 3, "address_city": "Goiânia/GO"}, format="json").status_code == 200
