import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import Uuid, ForeignKey, Numeric, String, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DepositTransaction(Base):
    __tablename__ = "deposit_transactions"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid, primary_key=True, default=uuid.uuid4
    )

    allocation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("allocations.id"), nullable=False
    )

    transaction_type: Mapped[str] = mapped_column(String(20), nullable=False)
    # Allowed values: "received" or "refunded"

    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    transaction_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)

    allocation = relationship(
        "Allocation", back_populates="deposit_transactions"
    )