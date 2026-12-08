
from uuid import UUID
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field
from app.schemas.payment import PaymentResponse

class InvoiceCreate(BaseModel):
    allocation_id: UUID
    current_reading: int = Field(ge=0)
    other_charges: Decimal = Field(
        default=Decimal("0.00"),
        ge=0,
        max_digits=10,
        decimal_places=2
    )
    due_date: date


class InvoiceResponse(BaseModel):
    id: UUID
    allocation_id: UUID

    billing_start: date
    billing_end: date

    rent_amount: Decimal

    previous_reading: int
    current_reading: int
    units_consumed: int

    electricity_rate: Decimal
    electricity_amount: Decimal

    other_charges: Decimal
    total_amount: Decimal
    due_date: date
    status: str

    model_config = ConfigDict(from_attributes=True)


class InvoiceDetailResponse(InvoiceResponse):
    payments: list[PaymentResponse] = Field(default_factory=list)
    model_config = ConfigDict(from_attributes=True)