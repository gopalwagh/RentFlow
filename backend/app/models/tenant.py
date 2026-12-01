import uuid

from sqlalchemy import String, ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Tenant(Base):
    __tablename__ = "tenants"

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

    phone: Mapped[str] = mapped_column(String(20))

    email: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    allocations = relationship(
        "Allocation",
        back_populates="tenant"
    )