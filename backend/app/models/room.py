import uuid

from sqlalchemy import String, ForeignKey, Numeric, Integer, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from decimal import Decimal
from app.database import Base


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4
    )

    owner_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("users.id")
    )

    name: Mapped[str] = mapped_column(String(100))

    monthly_rent: Mapped[Decimal] = mapped_column(
        Numeric(10, 2)
    )

    capacity: Mapped[int] = mapped_column(Integer)

    status: Mapped[str] = mapped_column(
        String(20),
        default="available"
    )

    owner = relationship("User", back_populates="rooms")

    allocations = relationship(
        "Allocation",
        back_populates="room"
    )