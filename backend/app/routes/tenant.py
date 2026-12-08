
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.tenant import Tenant
from app.schemas.tenant import TenantCreate, TenantResponse
from app.schemas.common import APIResponse

router = APIRouter(prefix="/tenants", tags=["Tenants"])


@router.post(
    "/",
    response_model=APIResponse[TenantResponse],
    status_code=status.HTTP_201_CREATED
)
def create_tenant(
    tenant_data: TenantCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tenant = Tenant(
        name=tenant_data.name,
        phone=tenant_data.phone,
        email=tenant_data.email,
        owner_id=current_user.id
    )

    db.add(tenant)
    db.commit()
    db.refresh(tenant)

    return APIResponse(
        success=True,
        message="Tenant created successfully",
        data=tenant
    )
