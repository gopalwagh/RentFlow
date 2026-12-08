
from uuid import UUID
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

class PaymentCreate(BaseModel):
    invoice_id: UUID

    amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )

    payment_method: str = Field(
        min_length=2,
        max_length=30
    )

    notes: str | None = Field(
        default=None,
        max_length=255
    )


class PaymentResponse(BaseModel):
    id: UUID
    invoice_id: UUID
    amount: Decimal
    payment_method: str
    paid_at: datetime
    notes: str | None

    model_config = ConfigDict(from_attributes=True)


class PaymentResult(BaseModel):
    payment: PaymentResponse
    paid_amount: Decimal
    remaining_amount: Decimal
    invoice_status: str

    model_config = ConfigDict(from_attributes=True)