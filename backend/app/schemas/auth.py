
from pydantic import BaseModel,Field

class GoogleLoginRequest(BaseModel):
    id_token: str = Field(min_length=1)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
