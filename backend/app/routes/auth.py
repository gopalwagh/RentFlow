
import os
import uuid
import hashlib

from fastapi import APIRouter, Depends, Response, Request, Cookie
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.database import get_db
from app.models.user import User
from app.models.refresh_token import RefreshToken

from app.schemas.auth import GoogleLoginRequest, TokenResponse
from app.schemas.common import APIResponse

from app.services.google_auth import verify_google_token
from app.services.token_service import (
    create_access_token,
    create_refresh_token,
    REFRESH_TOKEN_EXPIRE_DAYS,
)

from app.core.exceptions import (
    UnauthorizedException,
    ConflictException,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

is_production = os.getenv("ENVIRONMENT", "development") == "production"

@router.post("/google", response_model=APIResponse[TokenResponse])
def google_login(
    payload: GoogleLoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    # 1. Verify Google ID token
    try:
        google_user = verify_google_token(payload.id_token)
    except ValueError:
        raise UnauthorizedException("Invalid Google ID token")

    # 2. Find existing user
    user = db.query(User).filter(
        User.google_id == google_user["google_id"]
    ).first()

    # 3. Create user if this is first login
    if not user:
        existing_email = db.query(User).filter(
            User.email == google_user["email"]
        ).first()

        if existing_email:
            raise ConflictException(
                "An account with this email already exists"
            )

        user = User(
            name=google_user["name"],
            email=google_user["email"],
            google_id=google_user["google_id"],
        )

        db.add(user)
        db.flush()

    # 4. Generate access token
    access_token, expires_in = create_access_token(
        str(user.id)
    )

    # 5. Generate refresh token
    raw_token, token_hash, expires_at = create_refresh_token()

    family_id = uuid.uuid4()

    refresh_record = RefreshToken(
        user_id=user.id,
        token_hash=token_hash,
        family_id=family_id,
        expires_at=expires_at,
    )

    db.add(refresh_record)

    # Save user and refresh token together
    db.commit()

    # 6. Set refresh token in HttpOnly cookie
    is_production = os.getenv("ENVIRONMENT") == "production"

    response.set_cookie(
        key="refresh_token",
        value=raw_token,
        httponly=True,
        secure=is_production,
        samesite="lax",
        path="/auth",
        max_age=30 * 24 * 60 * 60,
    )

    # 7. Return access token
    return APIResponse[TokenResponse](
        success=True,
        message="Login successful",
        data=TokenResponse(
            access_token=access_token,
            expires_in=expires_in,
        ),
    )


@router.post("/refresh", response_model=APIResponse[TokenResponse])
def refresh_access_token(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db)
):
    if not refresh_token:
        raise UnauthorizedException("Refresh token missing")

    # 1. Hash incoming refresh token
    token_hash = hashlib.sha256(
        refresh_token.encode("utf-8")
    ).hexdigest()

    # 2. Find and lock existing session
    stored_token = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_hash)
        .with_for_update()
        .first()
    )

    if not stored_token:
        raise UnauthorizedException("Invalid refresh token")

    # 3. Check whether session is revoked or expired
    if stored_token.revoked_at is not None:
        raise UnauthorizedException("Refresh token has been revoked")

    if stored_token.expires_at <= datetime.now(timezone.utc):
        raise UnauthorizedException("Refresh token has expired")

    # 4. Generate new tokens
    access_token, expires_in = create_access_token(
        str(stored_token.user_id)
    )

    new_refresh_token, new_token_hash, new_expires_at = (
        create_refresh_token()
    )

    # 5. Update the SAME database record
    stored_token.token_hash = new_token_hash
    stored_token.expires_at = new_expires_at

    db.commit()

    is_production = os.getenv("ENVIRONMENT", "development") == "production"

    # 6. Set new refresh token cookie
    response.set_cookie(
        key="refresh_token",
        value=new_refresh_token,
        httponly=True,
        secure=is_production,
        samesite="lax",
        path="/auth",
        max_age=REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    )
    
    return APIResponse(
        success=True,
        message="Token refreshed successfully",
        data=TokenResponse(
            access_token=access_token,
            expires_in=expires_in,
        )
    )


@router.post("/logout", response_model=APIResponse[None])
def logout(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db)
):
    if refresh_token:
        token_hash = hashlib.sha256(
            refresh_token.encode("utf-8")
        ).hexdigest()

        stored_token = db.query(RefreshToken).filter(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked_at.is_(None)
        ).first()

        if stored_token:
            stored_token.revoked_at = datetime.now(timezone.utc)
            db.commit()

    response.delete_cookie(
        key="refresh_token",
        path="/auth",
        httponly=True,
        secure=is_production,
        samesite="lax"
    )

    return APIResponse(
        success=True,
        message="Logout successful",
        data=None
    )