
import uuid
import jwt

from fastapi import Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.core.exceptions import UnauthorizedException
from app.services.token_service import JWT_SECRET_KEY, JWT_ALGORITHM

bearer_scheme = HTTPBearer(auto_error=False)

def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> User:

    if not credentials:
      raise UnauthorizedException("Authentication required")

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        # Only access tokens are accepted
        if payload.get("type") != "access":
            raise UnauthorizedException("Invalid access token")

        user_id = uuid.UUID(payload["sub"])

    except (jwt.InvalidTokenError, ValueError, KeyError):
        raise UnauthorizedException("Invalid or expired access token")

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise UnauthorizedException("User not found")

    return user
