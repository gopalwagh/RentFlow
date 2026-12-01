
from uuid import UUID
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class AllocationCreate(BaseModel):
    room_id: UUID
    tenant_id: UUID

    number_of_members: int = Field(ge=1)

    start_date: date

    electricity_rate: Decimal = Field(
        gt=0, max_digits=10, decimal_places=2
    )

    deposit_amount: Decimal = Field(
        ge=0, max_digits=10, decimal_places=2
    )


class AllocationResponse(BaseModel):
    id: UUID
    room_id: UUID
    tenant_id: UUID
    number_of_members: int

    start_date: date
    end_date: date | None

    rent_snapshot: Decimal
    electricity_rate: Decimal
    deposit_amount: Decimal

    status: str

    model_config = ConfigDict(from_attributes=True)
