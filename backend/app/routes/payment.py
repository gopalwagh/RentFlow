import logging
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user

from app.models.payment import Payment
from app.models.invoice import Invoice
from app.models.allocation import Allocation
from app.models.room import Room
from app.models.tenant import Tenant

from app.schemas.payment import PaymentCreate
from app.schemas.payment import PaymentResponse
from app.schemas.payment import PaymentResult
from app.schemas.common import APIResponse

from app.core.exceptions import (
    NotFoundException,
    ConflictException,
    AppException,
)
from app.services.whatsapp_service import send_payment_received

router = APIRouter(prefix="/payments", tags=["Payments"])

logger = logging.getLogger(__name__)

@router.post(
    "/",
    response_model=APIResponse[PaymentResult],
    status_code=status.HTTP_201_CREATED,
)
def create_payment(
    payment_data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):

    # 1. Find invoice belonging to current owner
    invoice = (
        db.query(Invoice)
        .join(Allocation, Invoice.allocation_id == Allocation.id)
        .join(Room, Allocation.room_id == Room.id)
        .filter(
            Invoice.id == payment_data.invoice_id,
            Room.owner_id == current_user.id,
        )
        .with_for_update()
        .first()
    )

    if not invoice:
        raise NotFoundException("Invoice not found")

    # 2. Calculate already paid amount
    paid_amount = (
        db.query(func.coalesce(func.sum(Payment.amount), 0))
        .filter(Payment.invoice_id == invoice.id)
        .scalar()
    )

    paid_amount = Decimal(paid_amount)

    remaining_amount = invoice.total_amount - paid_amount

    # 3. Validate payment
    if remaining_amount <= 0:
        raise ConflictException("Invoice is already fully paid")

    if payment_data.amount > remaining_amount:
        raise AppException(
            f"Payment exceeds remaining balance: {remaining_amount}"
        )

    # 4. Create new payment record
    payment = Payment(
        invoice_id=invoice.id,
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        notes=payment_data.notes,
    )

    db.add(payment)

    # 5. Update invoice status
    new_paid_amount = paid_amount + payment_data.amount
    new_remaining_amount = invoice.total_amount - new_paid_amount

    if new_remaining_amount == 0:
        invoice.status = "paid"
    else:
        invoice.status = "partial"

    db.commit()
    db.refresh(payment)

    try:
        allocation = db.query(Allocation).filter(
            Allocation.id == invoice.allocation_id,

        ).first()

        # Allocation -> Tenant
        tenant = db.query(Tenant).filter(
            Tenant.id == allocation.tenant_id,
            Tenant.owner_id == current_user.id
        ).first()

        result = send_payment_received(
            phone= tenant.phone,
            tenant_name=tenant.name,
            invoice_month=invoice.billing_start.strftime("%B %Y"),
            payment_received=payment.amount,
            remaining_balance=new_remaining_amount
        )

        if not result["success"]:
            logger.warning(
                "Payment WhatsApp notification failed: %s",
                result.get("message")
            )

    except Exception:
        logger.exception(
            "Unexpected error while sending payment WhatsApp notification"
        )
        
    return APIResponse(
        success=True,
        message="Payment recorded successfully",
        data=PaymentResult(
            payment=payment,
            paid_amount=new_paid_amount,
            remaining_amount=new_remaining_amount,
            invoice_status=invoice.status,
        ),
    )
