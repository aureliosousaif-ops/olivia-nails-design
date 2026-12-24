from datetime import time, timedelta
from decimal import Decimal

import pytest

from apps.core import business
from apps.core.exceptions import BusinessError
from apps.finance.models import Payment
from apps.scheduling import availability, services
from apps.scheduling.models import Appointment, AvailabilityException, ScheduleBlock
from conftest import MONDAY, NOW, at

pytestmark = pytest.mark.django_db


def book(catalog, start, **kw):
    data = dict(name="Cliente Teste", phone="(62) 99999-0001", service_ids=[catalog["gel"].id], starts_at=start, accepted_policies=True, now=NOW)
    data.update(kw)
    return services.create_appointment(**data)


def free_times(prof, day, duration=150, buffer=15, now=NOW):
    return [s["time"] for s in availability.slots_for_day(prof, day, duration, buffer, now=now) if s["available"]]


class TestAvailability:
    def test_full_day_grid_respects_duration(self, olivia):
        times = free_times(olivia, MONDAY)
        assert times[0] == "08:00"
        assert times[-1] == "17:30"  # 17:30 + 2h30 = 20:00, fim da jornada
        assert "18:00" not in times

    def test_sunday_closed(self, olivia):
        assert free_times(olivia, MONDAY + timedelta(days=6)) == []

    def test_exception_overrides_weekly_rule(self, olivia):
        AvailabilityException.objects.create(professional=olivia, date=MONDAY, start_time=time(8), end_time=time(12))
        assert free_times(olivia, MONDAY, duration=60, buffer=0)[-1] == "11:00"
        AvailabilityException.objects.filter(date=MONDAY).update(closed=True)
        assert free_times(olivia, MONDAY) == []

    def test_appointment_and_buffer_block_slots(self, olivia, catalog):
        book(catalog, at(MONDAY, 10))  # ocupa 10:00–12:30 + 15 min de preparo
        times = free_times(olivia, MONDAY, duration=60, buffer=0)
        assert "09:00" in times  # 09:00–10:00 cabe
        assert "09:30" not in times
        assert "12:30" not in times  # ainda no intervalo de preparo
        assert "13:00" in times

    def test_recurring_block(self, olivia):
        ScheduleBlock.objects.create(professional=olivia, starts_at=at(MONDAY, 12), ends_at=at(MONDAY, 13), recurrence="daily")
        tuesday = MONDAY + timedelta(days=1)
        times = free_times(olivia, tuesday, duration=60, buffer=0)
        assert "11:00" in times and "11:30" not in times and "12:00" not in times and "13:00" in times

    def test_min_notice_hides_past_and_near_slots(self, olivia):
        now = at(MONDAY, 9, 10)
        times = free_times(olivia, MONDAY, duration=60, buffer=0, now=now)
        assert times[0] == "11:30"  # 2 h de antecedência mínima

    def test_expired_deposit_releases_slot(self, olivia, catalog):
        book(catalog, at(MONDAY, 10))
        later = NOW + timedelta(minutes=business.get_int("deposit_window_minutes") + 1)
        assert "10:00" in free_times(olivia, MONDAY, now=later)


class TestCreate:
    def test_creates_with_deposit_and_snapshot(self, olivia, catalog):
        appt, token = book(catalog, at(MONDAY, 8), service_ids=[catalog["gel"].id, catalog["art"].id], email="c@ex.com")
        assert appt.status == Appointment.Status.AWAITING_DEPOSIT
        assert appt.total_price == Decimal("185") and appt.price_is_from
        assert appt.ends_at == at(MONDAY, 11) and appt.blocked_until == at(MONDAY, 11, 15)
        assert appt.items.count() == 2
        assert appt.payments.get().status == Payment.Status.PENDING
        assert appt.client.phone == "+5562999990001"
        assert services.hash_token(token) == appt.manage_token_hash

    def test_rejects_overlap(self, olivia, catalog):
        book(catalog, at(MONDAY, 10))
        with pytest.raises(BusinessError) as e:
            book(catalog, at(MONDAY, 11), phone="62988887777")
        assert e.value.get_codes() == "slot_taken"

    def test_removal_adds_time_and_price(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 8), needs_removal=True)
        assert appt.total_price == Decimal("190")
        assert appt.ends_at == at(MONDAY, 11)

    def test_requires_policies_and_main_service(self, olivia, catalog):
        with pytest.raises(BusinessError):
            book(catalog, at(MONDAY, 8), accepted_policies=False)
        with pytest.raises(BusinessError):
            book(catalog, at(MONDAY, 8), service_ids=[catalog["art"].id])

    def test_rejects_outside_working_hours(self, olivia, catalog):
        with pytest.raises(BusinessError):
            book(catalog, at(MONDAY, 18))  # terminaria 20:30

    def test_same_client_reused(self, olivia, catalog):
        a, _ = book(catalog, at(MONDAY, 8))
        b, _ = book(catalog, at(MONDAY + timedelta(days=1), 8), phone="+55 62 99999-0001")
        assert a.client_id == b.client_id


class TestLifecycle:
    def test_confirm_complete_creates_balance(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 8))
        services.confirm_deposit(appt, now=NOW)
        services.complete(appt, method="credito", fee=Decimal("4.50"), now=NOW)
        appt.refresh_from_db()
        assert appt.status == Appointment.Status.COMPLETED
        balance = appt.payments.get(kind=Payment.Kind.BALANCE)
        assert balance.amount == Decimal("130.00") and balance.fee_amount == Decimal("4.50")

    def test_client_cancel_retains_paid_deposit(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 8))
        services.confirm_deposit(appt, now=NOW)
        services.cancel(appt, by_client=True, refund_deposit=True)
        assert appt.payments.get().status == Payment.Status.RETAINED

    def test_studio_cancel_can_refund(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 8))
        services.confirm_deposit(appt, now=NOW)
        services.cancel(appt, refund_deposit=True)
        assert appt.payments.get().status == Payment.Status.REFUNDED

    def test_cancel_frees_slot(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 10))
        services.cancel(appt)
        book(catalog, at(MONDAY, 10), phone="62988887777")

    def test_client_reschedule_24h_rule_and_limit(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 10))
        too_late = at(MONDAY, 8)
        with pytest.raises(BusinessError):
            services.reschedule(appt, at(MONDAY, 14), by_client=True, now=too_late)
        services.reschedule(appt, at(MONDAY, 14), by_client=True, now=NOW)
        appt.refresh_from_db()
        assert appt.starts_at == at(MONDAY, 14) and appt.reschedule_count == 1
        with pytest.raises(BusinessError):  # limite de 1 remarcação
            services.reschedule(appt, at(MONDAY, 8), by_client=True, now=NOW)

    def test_reschedule_can_overlap_its_own_old_slot(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 10))
        services.reschedule(appt, at(MONDAY, 11), actor=None, now=NOW)

    def test_expire_then_late_deposit(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 10))
        later = NOW + timedelta(hours=3)
        assert services.expire_overdue(later) == 1
        appt.refresh_from_db()
        assert appt.status == Appointment.Status.EXPIRED
        services.confirm_deposit(appt, now=later)  # horário ainda livre: reativa
        appt.refresh_from_db()
        assert appt.status == Appointment.Status.CONFIRMED

    def test_no_show_retains(self, olivia, catalog):
        appt, _ = book(catalog, at(MONDAY, 10))
        services.confirm_deposit(appt, now=NOW)
        services.mark_no_show(appt)
        assert appt.payments.get().status == Payment.Status.RETAINED
