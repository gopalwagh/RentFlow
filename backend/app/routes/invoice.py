import logging
from uuid import UUID
from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, status, Query
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.allocation import Allocation
from app.models.room import Room
from app.models.invoice import Invoice
from app.models.payment import Payment
from app.models.tenant import Tenant

from app.schemas.invoice import InvoiceCreate, InvoiceResponse, InvoiceDetailResponse
from app.schemas.common import APIResponse, PaginatedData

from app.core.exceptions import (
    NotFoundException,
    ConflictException,
    AppException,
)

from app.utils.billing import (
    get_billing_period,
    get_cycle_number,
)
from app.services.whatsapp_service import send_invoice_generated

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/invoices", tags=["Invoices"])

@router.post(
    "/",
    response_model=APIResponse[InvoiceResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_invoice(
    invoice_data: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # 1. Find allocation belonging to current owner
    allocation = (
        db.query(Allocation)
        .join(Room, Allocation.room_id == Room.id)
        .filter(
            Allocation.id == invoice_data.allocation_id,
            Room.owner_id == current_user.id,
        )
        .with_for_update()
        .first()
    )

    if not allocation:
        raise NotFoundException("Allocation not found")

    if allocation.status != "active":
        raise ConflictException(
            "Cannot generate invoice for inactive allocation"
        )

    # 2. Find previous invoice
    previous_invoice = (
        db.query(Invoice)
        .filter(
            Invoice.allocation_id == allocation.id,
        )
        .order_by(
            Invoice.billing_start.desc(),
            Invoice.id.desc(),
        )
        .first()
    )

    # 3. Determine billing cycle and previous reading
    if previous_invoice:
        previous_cycle = get_cycle_number(
            allocation.start_date,
            previous_invoice.billing_start,
        )

        _, expected_previous_end = get_billing_period(
            allocation.start_date,
            previous_cycle,
        )

        if previous_invoice.billing_end != expected_previous_end:
            raise ConflictException(
                "Previous invoice has an invalid billing period"
            )

        cycle_number = previous_cycle + 1
        expected_reading = previous_invoice.current_reading

    else:
        cycle_number = 0
        expected_reading = allocation.initial_meter_reading

    # 4. Calculate expected billing period
    expected_start, expected_end = get_billing_period(
        allocation.start_date,
        cycle_number,
    )

    # 5. Validate meter reading
    if invoice_data.current_reading < expected_reading:
        raise AppException(
            "Current reading cannot be less than previous reading"
        )

    # 6. Prevent duplicate invoice
    existing_invoice = (
        db.query(Invoice)
        .filter(
            Invoice.allocation_id == allocation.id,
            Invoice.billing_start == expected_start,
        )
        .first()
    )

    if existing_invoice:
        raise ConflictException(
            "Invoice already exists for this billing cycle"
        )

    # 7. Calculate invoice amounts
    units_consumed = (
        invoice_data.current_reading - expected_reading
    )

    rent_amount = allocation.rent_snapshot
    electricity_rate = allocation.electricity_rate

    electricity_amount = (
        Decimal(units_consumed) * electricity_rate
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    total_amount = (
        rent_amount
        + electricity_amount
        + invoice_data.other_charges
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )

    # 8. Create invoice
    invoice = Invoice(
        allocation_id=allocation.id,
        billing_start=expected_start,
        billing_end=expected_end,
        rent_amount=rent_amount,
        previous_reading=expected_reading,
        current_reading=invoice_data.current_reading,
        units_consumed=units_consumed,
        electricity_rate=electricity_rate,
        electricity_amount=electricity_amount,
        other_charges=invoice_data.other_charges,
        total_amount=total_amount,
        due_date=invoice_data.due_date,
        status="unpaid",
    )

    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    #Invoice se Allocation
    allocation = db.query(Allocation).filter(
        Allocation.id == invoice.allocation_id
    ).first()

    #Allocation se tenat tak
    tenant = db.query(Tenant).filter(
        Tenant.id == allocation.tenant_id,
        Tenant.owner_id == current_user.id
    ).first()

    #Allocation se room tak
    room = db.query(Room).filter(
        Room.id == allocation.room_id,
        Room.owner_id == current_user.id
    ).first()

    try:
        result = send_invoice_generated(
            phone=tenant.phone,
            tenant_name=tenant.name,
            invoice_month=invoice.billing_start.strftime("%B %Y"),
            room_name=room.name,
            rent_amount=invoice.rent_amount,
            electricity_charges=invoice.electricity_amount,
            total_amount=invoice.total_amount,
            due_date=invoice.due_date.strftime("%d-%m-%Y")
        )

        if not result["success"]:
            logger.warning(
                "Invoice WhatsApp notification failed: %s",
                result.get("message")
            )

    except Exception:
        logger.exception(
            "Unexpected error while sending invoice WhatsApp notification"
        )

    return APIResponse(
        success=True,
        message="Invoice generated successfully",
        data=invoice,
    )


@router.get(
    "/",
    response_model=APIResponse[PaginatedData[InvoiceResponse]],
)
def get_invoices(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    query = (
        db.query(Invoice)
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(Room.owner_id == current_user.id)
    )

    total = query.count()

    invoices = (
        query
        .order_by(
            Invoice.billing_start.desc(),
            Invoice.id.desc(),
        )
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    total_pages = (total + limit - 1) // limit

    return APIResponse(
        success=True,
        message="Invoices fetched successfully",
        data=PaginatedData(
            items=invoices,
            total=total,
            page=page,
            limit=limit,
            total_pages=total_pages,
        ),
    )


@router.get(
    "/{invoice_id}",
    response_model=APIResponse[InvoiceDetailResponse],
)
def get_invoice(
    invoice_id: UUID,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    invoice = (
        db.query(Invoice)
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .options(
            selectinload(Invoice.payments)
        )
        .filter(
            Invoice.id == invoice_id,
            Room.owner_id == current_user.id,
        )
        .first()
    )

    if not invoice:
        raise NotFoundException("Invoice not found")

    return APIResponse(
        success=True,
        message="Invoice details fetched successfully",
        data=invoice,
    )