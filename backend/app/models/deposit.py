import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    Uuid,
    ForeignKey,
    Numeric,
    String,
    DateTime,
    CheckConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DepositTransaction(Base):
    __tablename__ = "deposit_transactions"

    __table_args__ = (
        CheckConstraint(
            "amount > 0",
            name="check_deposit_amount_positive",
        ),
        CheckConstraint(
            "transaction_type IN ('received', 'refunded', 'adjusted')",
            name="check_deposit_transaction_type",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )

    allocation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("allocations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )

    transaction_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    payment_method: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    notes: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    allocation = relationship(
        "Allocation",
        back_populates="deposit_transactions",
    )