
import uuid

from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    Uuid,
    ForeignKey,
    Numeric,
    String,
    DateTime
)

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4
    )

    invoice_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("invoices.id"),
        nullable=False
    )

    amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    payment_method: Mapped[str] = mapped_column(
        String(30)
    )

    paid_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    notes: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    invoice = relationship(
        "Invoice",
        back_populates="payments"
    )
