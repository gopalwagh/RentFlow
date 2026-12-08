from uuid import UUID
from datetime import datetime
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class DashboardStats(BaseModel):
    total_rooms: int
    occupied_rooms: int
    vacant_rooms: int
    maintenance_rooms: int
    active_tenants: int
    total_collected: Decimal
    pending_amount: Decimal

    total_electricity_units: int


class RecentPayment(BaseModel):
    id: UUID
    amount: Decimal
    payment_method: str
    paid_at: datetime
    invoice_id: UUID

    model_config = ConfigDict(from_attributes=True)


class RecentAllocation(BaseModel):
    id: UUID
    tenant_name: str
    room_name: str
    start_date: date | None = None

class DashboardResponse(BaseModel):
    stats: DashboardStats
    recent_payments: list[RecentPayment]
    recent_allocations: list[RecentAllocation]    