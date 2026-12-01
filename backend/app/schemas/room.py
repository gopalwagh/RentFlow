
from uuid import UUID
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class RoomCreate(BaseModel):
    name: str = Field(
        min_length=1, max_length=100
    )

    monthly_rent: Decimal = Field(
        gt=0, max_digits=10, decimal_places=2
    )

    capacity: int = Field(ge=1)


class RoomUpdate(BaseModel):
    name: str | None = Field(
        default=None, min_length=1, max_length=100
    )

    monthly_rent: Decimal | None = Field(
        default=None, gt=0, max_digits=10, decimal_places=2
    )

    capacity: int | None = Field(
        default=None, ge=1
    )
    
    status: Literal["available", "maintenance"] | None = None


class RoomResponse(BaseModel):
    id: UUID
    name: str
    monthly_rent: Decimal
    capacity: int
    status: str

    model_config = ConfigDict(from_attributes=True)
