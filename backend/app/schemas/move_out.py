from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict
from app.schemas.allocation import AllocationResponse
from app.schemas.invoice import InvoiceResponse

class MoveOutRequest(BaseModel):
    end_date: date
    final_meter_reading: int = Field(ge=0)


class MoveOutResponse(BaseModel):
    allocation: AllocationResponse
    final_invoice: InvoiceResponse | None = None
    total_outstanding: Decimal
    
    model_config = ConfigDict(from_attributes=True)