
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func, case
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.room import Room
from app.models.allocation import Allocation
from app.models.tenant import Tenant
from app.models.invoice import Invoice
from app.models.payment import Payment

from app.schemas.dashboard import (
    DashboardStats,
    RecentPayment,
    RecentAllocation,
    DashboardResponse
)
from app.schemas.common import APIResponse


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/", response_model=APIResponse)
def get_owner_dashboard(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    owner_id = current_user.id

    # 1. Room statistics
    room_stats = (
        db.query(
            func.count(Room.id).label("total"),

            func.coalesce(
                func.sum(
                    case(
                        (Room.status == "maintenance", 1),
                        else_=0,
                    )
                ),
                0,
            ).label("maintenance"),
        )
        .filter(Room.owner_id == owner_id)
        .one()
    )

    total_rooms = room_stats.total
    maintenance_rooms = room_stats.maintenance

    # 2. Occupied rooms
    occupied_rooms = (
        db.query(func.count(func.distinct(Allocation.room_id)))
        .join(Room, Allocation.room_id == Room.id)
        .filter(
            Room.owner_id == owner_id,
            Allocation.status == "active",
        )
        .scalar()
    )

    vacant_rooms = (
        total_rooms - maintenance_rooms - occupied_rooms
    )

    # 3. Active tenants
    active_tenants = (
        db.query(func.count(func.distinct(Allocation.tenant_id)))
        .join(Room, Allocation.room_id == Room.id)
        .filter(
            Room.owner_id == owner_id,
            Allocation.status == "active",
        )
        .scalar()
    )

    # 4. Total payment collection
    total_collected = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .join(Invoice, Payment.invoice_id == Invoice.id)
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(Room.owner_id == owner_id)
        .scalar()
    )

    # 5. Pending invoice amount
    pending_amount = (
        db.query(
            func.coalesce(
                func.sum(
                    Invoice.total_amount
                    - func.coalesce(
                        db.query(func.sum(Payment.amount))
                        .filter(Payment.invoice_id == Invoice.id)
                        .correlate(Invoice)
                        .scalar_subquery(),
                        0,
                    )
                ),
                0,
            )
        )
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(
            Room.owner_id == owner_id,
        )
        .scalar()
    )

    # 6. Total electricity units consumed
    total_electricity_units = (
        db.query(
            func.coalesce(func.sum(Invoice.units_consumed), 0)
        )
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(Room.owner_id == owner_id)
        .scalar()
    )

    stats = DashboardStats(
        total_rooms=total_rooms,
        occupied_rooms=occupied_rooms,
        vacant_rooms=vacant_rooms,
        maintenance_rooms=maintenance_rooms,
        active_tenants=active_tenants,
        total_collected=Decimal(total_collected),
        pending_amount=Decimal(pending_amount),
        total_electricity_units=total_electricity_units,
    )

    # 7. Recent payments
    recent_payments = (
        db.query(Payment)
        .join(Invoice, Payment.invoice_id == Invoice.id)
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(Room.owner_id == owner_id)
        .order_by(Payment.paid_at.desc(), Payment.id.desc())
        .limit(5)
        .all()
    )

    # 8. Recent allocations
    recent_allocations = (
        db.query(
            Allocation.id.label("id"),
            Tenant.name.label("tenant_name"),
            Room.name.label("room_name"),
            Allocation.start_date.label("start_date"),
        )
        .join(Tenant, Allocation.tenant_id == Tenant.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(Room.owner_id == owner_id)
        .order_by(
            Allocation.start_date.desc(),
            Allocation.id.desc(),
        )
        .limit(5)
        .all()
    )

    recent_payments_data = [
        RecentPayment.model_validate(payment)
        for payment in recent_payments
    ]

    recent_allocations_data = [
        RecentAllocation(
            id=allocation.id,
            tenant_name=allocation.tenant_name,
            room_name=allocation.room_name,
            start_date=allocation.start_date,
        )
        for allocation in recent_allocations
    ]

    return APIResponse(
        success=True,
        message="Dashboard data fetched successfully",
        data=DashboardResponse(
            stats=stats,
            recent_payments=recent_payments_data,
            recent_allocations=recent_allocations_data,
        ),
    )
