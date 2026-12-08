
from pydantic import ConfigDict, Field

from app.schemas.allocation import AllocationResponse
from app.schemas.tenant import TenantResponse
from app.schemas.invoice import InvoiceResponse
from app.schemas.payment import PaymentResponse


class InvoiceHistoryResponse(InvoiceResponse):
    payments: list[PaymentResponse] = Field(default_factory=list)


class AllocationHistoryResponse(AllocationResponse):
    tenant: TenantResponse
    invoices: list[InvoiceHistoryResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)
