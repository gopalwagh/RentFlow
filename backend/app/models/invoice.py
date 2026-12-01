
import uuid

from datetime import date
from decimal import Decimal

from sqlalchemy import (
    Uuid,
    ForeignKey,
    Numeric,
    Integer,
    Date,
    String,
    UniqueConstraint
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Invoice(Base):
    __tablename__ = "invoices"

    __table_args__ = (
        UniqueConstraint(
            "allocation_id",
            "billing_start",
            name="unique_allocation_billing_cycle"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4
    )

    allocation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("allocations.id"),
        nullable=False
    )

    billing_start: Mapped[date] = mapped_column(Date)
    billing_end: Mapped[date] = mapped_column(Date)

    # Rent details
    rent_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    # Electricity details
    previous_reading: Mapped[int] = mapped_column(Integer)
    current_reading: Mapped[int] = mapped_column(Integer)
    units_consumed: Mapped[int] = mapped_column(Integer)

    electricity_rate: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    electricity_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    # Additional charges
    other_charges: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        default=Decimal("0.00")
    )

    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    due_date: Mapped[date] = mapped_column(Date)

    status: Mapped[str] = mapped_column(
        String(20),
        default="unpaid"
    )

    allocation = relationship(
        "Allocation",
        back_populates="invoices"
    )

    payments = relationship(
        "Payment",
        back_populates="invoice"
    )
