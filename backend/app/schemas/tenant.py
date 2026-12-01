
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, EmailStr


class TenantCreate(BaseModel):
    name: str = Field(
        min_length=2, max_length=100
    )

    phone: str = Field(
        min_length=10, max_length=20
    )

    email: EmailStr | None = None


class TenantUpdate(BaseModel):
    name: str | None = Field(
        default=None, min_length=2, max_length=100
    )

    phone: str | None = Field(
        default=None, min_length=10, max_length=20
    )
    
    email: EmailStr | None = None


class TenantResponse(BaseModel):
    id: UUID
    name: str
    phone: str
    email: str | None

    model_config = ConfigDict(from_attributes=True)
