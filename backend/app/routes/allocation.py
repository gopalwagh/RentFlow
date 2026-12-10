
import uuid
from uuid import UUID
import logging
from math import ceil
from datetime import timedelta, date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.orm import Session, joinedload, selectinload
from sqlalchemy import func
from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.user import User
from app.models.room import Room
from app.models.tenant import Tenant
from app.models.allocation import Allocation
from app.models.invoice import Invoice
from app.models.payment import Payment

from app.schemas.move_out import MoveOutRequest, MoveOutResponse
from app.schemas.allocation import AllocationCreate, AllocationResponse, AllocationListResponse
from app.schemas.common import APIResponse, PaginatedData
from app.schemas.room_history import AllocationHistoryResponse
from app.schemas.invoice import InvoiceResponse

from app.utils.billing import get_billing_period, get_cycle_number

from app.services.whatsapp_service import send_allocation_confirmation

from app.core.exceptions import NotFoundException, ConflictException, AppException

router = APIRouter(prefix="/allocations", tags=["Allocations"])

logger = logging.getLogger(__name__)

@router.post(
    "/",
    response_model=APIResponse[AllocationResponse],
    status_code=status.HTTP_201_CREATED
)
def create_allocation(
    allocation_data: AllocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    room = db.query(Room).filter(
        Room.id == allocation_data.room_id,
        Room.owner_id == current_user.id
    ).first()

    if not room:
        raise NotFoundException("Room not found")

    if room.status != "available":
        raise ConflictException("Room is not available")

    active_allocation = db.query(Allocation).filter(
        Allocation.room_id == room.id,
        Allocation.status == "active"
    ).first()

    if active_allocation:
        raise ConflictException("Room is already occupied")

    if allocation_data.number_of_members > room.capacity:
        raise ConflictException("Number of members exceeds room capacity")

    tenant = Tenant(
        name=allocation_data.tenant.name,
        phone=allocation_data.tenant.phone,
        email=allocation_data.tenant.email,
        owner_id=current_user.id
    )

    db.add(tenant)
    db.flush()

    allocation = Allocation(
        room_id=room.id,
        tenant_id=tenant.id,
        number_of_members=allocation_data.number_of_members,
        start_date=allocation_data.start_date,
        rent_snapshot=room.monthly_rent,
        electricity_rate=allocation_data.electricity_rate,
        status="active",
        initial_meter_reading=allocation_data.initial_meter_reading
    )

    db.add(allocation)
    db.commit()
    db.refresh(allocation)

    # Send WhatsApp allocation confirmation
    try:
        result = send_allocation_confirmation(
            phone= tenant.phone,
            tenant_name=tenant.name,
            room_name=room.name,
            monthly_rent=allocation.rent_snapshot,
            move_in_date= allocation.start_date.strftime("%d-%m-%Y"),
            initial_meter_reading= allocation.initial_meter_reading

        )
        if not result["success"]:
            logger.warning(
                "Allocation WhatsApp notification failed: %s",
                result.get("message")
            )

    except Exception:
        logger.exception(
            "Unexpected error while sending allocation WhatsApp notification"
        )

    return APIResponse(
        success=True,
        message="Tenant allocated successfully",
        data=allocation
    )


@router.get(
    "/",
    response_model=APIResponse[PaginatedData[AllocationListResponse]]
)
def get_allocations(
    page: int = Query(1, ge=1),
    limit: int = Query(9, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = (
        db.query(Allocation)
        .join(Room, Allocation.room_id == Room.id)
        .options(joinedload(Allocation.tenant))
        .filter(Room.owner_id == current_user.id)
    )

    total = query.count()

    allocations = (
        query
        .order_by(
            Allocation.start_date.desc(),
            Allocation.id.desc()
        )
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return APIResponse(
        success=True,
        message="Allocations fetched successfully",
        data=PaginatedData(
            items=allocations,
            total=total,
            page=page,
            limit=limit,
            total_pages=ceil(total / limit)
        )
    )



@router.get(
    "/{allocation_id}",
    response_model=APIResponse[AllocationHistoryResponse]
)
def get_allocation(
    allocation_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allocation = (
        db.query(Allocation)
        .join(Room, Allocation.room_id == Room.id)
        .options(
            joinedload(Allocation.tenant),
            selectinload(Allocation.invoices)
            .selectinload(Invoice.payments)
        )
        .filter(
            Allocation.id == allocation_id,
            Room.owner_id == current_user.id
        )
        .first()
    )

    if not allocation:
        raise NotFoundException("Allocation not found")

    return APIResponse(
        success=True,
        message="Allocation details fetched successfully",
        data=allocation
    )


@router.post(
    "/{allocation_id}/move-out",
    response_model=APIResponse[MoveOutResponse],
)
def move_out(
    allocation_id: UUID,
    moveout_data: MoveOutRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    # 1. Get owner-scoped allocation and lock it
    allocation = (
        db.query(Allocation)
        .join(Room, Allocation.room_id == Room.id)
        .filter(
            Allocation.id == allocation_id,
            Room.owner_id == current_user.id,
        )
        .with_for_update()
        .first()
    )

    if not allocation:
        raise NotFoundException("Allocation not found")

    if allocation.status != "active":
        raise ConflictException("Allocation is not active")

    end_date = moveout_data.end_date
    final_reading = moveout_data.final_meter_reading

    if end_date < allocation.start_date:
        raise AppException("Invalid move-out date")

    # 2. Get latest invoice
    last_invoice = (
        db.query(Invoice)
        .filter(Invoice.allocation_id == allocation.id)
        .order_by(Invoice.billing_start.desc())
        .first()
    )

    final_invoice = None

    if last_invoice:

        last_cycle = get_cycle_number(
            allocation.start_date,
            last_invoice.billing_start,
        )

        _, expected_last_end = get_billing_period(
            allocation.start_date,
            last_cycle,
        )

        if last_invoice.billing_end != expected_last_end:
            raise ConflictException(
                "Previous invoice has an invalid billing period"
            )

        previous_reading = last_invoice.current_reading

        if final_reading < previous_reading:
            raise AppException(
                "Final meter reading cannot be less than previous reading"
            )

        # 3. Check whether another billing period exists
        if end_date <= last_invoice.billing_end:

            if end_date < last_invoice.billing_end:
                raise ConflictException(
                    "Move-out date falls inside an already billed period"
                )

            if final_reading != previous_reading:
                raise ConflictException(
                    "Meter reading must match the last invoice reading"
                )

        else:

            cycle_number = last_cycle + 1

            billing_start, full_cycle_end = get_billing_period(
                allocation.start_date,
                cycle_number,
            )

            if end_date > full_cycle_end:
                raise ConflictException(
                    "Generate missing monthly invoices before move-out"
                )

            billing_end = end_date

            # 4. Calculate prorated rent
            total_cycle_days = (
                full_cycle_end - billing_start
            ).days + 1

            occupied_days = (
                billing_end - billing_start
            ).days + 1

            rent_amount = (
                allocation.rent_snapshot
                * Decimal(occupied_days)
                / Decimal(total_cycle_days)
            ).quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP,
            )

            # 5. Calculate electricity
            units_consumed = final_reading - previous_reading

            electricity_amount = (
                Decimal(units_consumed)
                * allocation.electricity_rate
            ).quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP,
            )

            other_charges = Decimal("0.00")

            total_amount = (
                rent_amount
                + electricity_amount
                + other_charges
            )

            # 6. Generate final invoice
            final_invoice = Invoice(
                allocation_id=allocation.id,
                billing_start=billing_start,
                billing_end=billing_end,
                rent_amount=rent_amount,
                previous_reading=previous_reading,
                current_reading=final_reading,
                units_consumed=units_consumed,
                electricity_rate=allocation.electricity_rate,
                electricity_amount=electricity_amount,
                other_charges=other_charges,
                total_amount=total_amount,
                due_date=end_date,
                status="unpaid",
            )

            db.add(final_invoice)

    else:

        # No previous invoice: first and final billing period
        if final_reading < allocation.initial_meter_reading:
            raise AppException(
                "Final meter reading cannot be less than initial reading"
            )

        billing_start, full_cycle_end = get_billing_period(
            allocation.start_date,
            0,
        )

        if end_date > full_cycle_end:
            raise ConflictException(
                "Generate missing monthly invoices before move-out"
            )

        total_cycle_days = (
            full_cycle_end - billing_start
        ).days + 1

        occupied_days = (
            end_date - billing_start
        ).days + 1

        rent_amount = (
            allocation.rent_snapshot
            * Decimal(occupied_days)
            / Decimal(total_cycle_days)
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )

        units_consumed = (
            final_reading - allocation.initial_meter_reading
        )

        electricity_amount = (
            Decimal(units_consumed)
            * allocation.electricity_rate
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )

        other_charges = Decimal("0.00")
        total_amount = (
            rent_amount
            + electricity_amount
            + other_charges
        )

        final_invoice = Invoice(
            allocation_id=allocation.id,
            billing_start=billing_start,
            billing_end=end_date,
            rent_amount=rent_amount,
            previous_reading=allocation.initial_meter_reading,
            current_reading=final_reading,
            units_consumed=units_consumed,
            electricity_rate=allocation.electricity_rate,
            electricity_amount=electricity_amount,
            other_charges=other_charges,
            total_amount=total_amount,
            due_date=end_date,
            status="unpaid",
        )

        db.add(final_invoice)

    # Flush so newly generated final invoice is included
    db.flush()

    invoices = (
        db.query(Invoice)
        .filter(Invoice.allocation_id == allocation.id)
        .with_for_update()
        .all()
    )

    total_outstanding = Decimal("0.00")

    # 10. Get actual payments grouped by invoice
    invoice_ids = [invoice.id for invoice in invoices]
    payment_totals = {}

    if invoice_ids:
        payment_rows = (
            db.query(
                Payment.invoice_id,
                func.sum(Payment.amount),
            )
            .filter(Payment.invoice_id.in_(invoice_ids))
            .group_by(Payment.invoice_id)
            .all()
        )

        payment_totals = {
            invoice_id: Decimal(str(amount))
            for invoice_id, amount in payment_rows
        }
    
    for invoice in invoices:
        paid_amount = payment_totals.get(
            invoice.id,
            Decimal("0.00"),
        )

        if paid_amount > invoice.total_amount:
            raise ConflictException(
                "Payment amount exceeds invoice total"
            )
        
        remaining_amount = (
            invoice.total_amount - paid_amount
        )

        if remaining_amount == 0:
            invoice.status = "paid"

        elif paid_amount > 0:
            invoice.status = "partial"

        else:
            invoice.status = "unpaid"

        total_outstanding += remaining_amount
    # 8. Calculate available deposit balance

    allocation.end_date = end_date
    allocation.final_meter_reading = final_reading
    allocation.status = "completed"

    # Add this
    if allocation.room.status != "maintenance":
        allocation.room.status = "available"

    # 8. Commit everything together
    db.commit()

    db.refresh(allocation)

    if final_invoice:
        db.refresh(final_invoice)

    return APIResponse(
        success=True,
        message="Move-out completed and final billing processed",
        data=MoveOutResponse(
            allocation=allocation,
            final_invoice=final_invoice,
            total_outstanding=total_outstanding,
        ),
    )
