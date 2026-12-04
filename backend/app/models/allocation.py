import uuid

from datetime import date
from decimal import Decimal

from sqlalchemy import (
    String,
    ForeignKey,
    Numeric,
    Date,
    Uuid,
    UniqueConstraint,
    Integer
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Allocation(Base):
    __tablename__ = "allocations"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4
    )

    room_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("rooms.id")
    )

    number_of_members: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )
    
    start_date: Mapped[date] = mapped_column(Date)

    end_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )

    rent_snapshot: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    electricity_rate: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    deposit_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="active"
    )

    tenant_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("tenants.id"),
        nullable=False
    )

    initial_meter_reading: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    final_meter_reading: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )

    room = relationship(
        "Room",
        back_populates="allocations"
    )

    tenant = relationship(
        "Tenant",
        back_populates="allocations"
    )

    invoices = relationship(
        "Invoice",
        back_populates="allocation"
    )

    deposit_transactions = relationship(
        "DepositTransaction",
        back_populates="allocation",
        cascade="all, delete-orphan"
    )
    