
import os
import logging
import hmac
import hashlib

from fastapi import APIRouter, Request, Query, HTTPException, Header
from fastapi.responses import PlainTextResponse,JSONResponse

router = APIRouter(
    prefix="/webhooks",
    tags=["Webhooks"]
)

logger = logging.getLogger(__name__)


@router.get("/whatsapp")
def verify_whatsapp_webhook(
    mode: str = Query(None, alias="hub.mode"),
    token: str = Query(None, alias="hub.verify_token"),
    challenge: str = Query(None, alias="hub.challenge")
):
    verify_token = os.getenv("WHATSAPP_VERIFY_TOKEN")

    if (
        mode == "subscribe"
        and token == verify_token
        and challenge
    ):
        return PlainTextResponse(
            content=challenge,
            status_code=200
        )

    raise HTTPException(
        status_code=403,
        detail="Webhook verification failed"
    )

@router.post("/whatsapp")
async def receive_whatsapp_webhook(
    request: Request,
    signature: str | None = Header(
        default=None,
        alias="X-Hub-Signature-256"
    )
):
    app_secret = os.getenv("WHATSAPP_APP_SECRET")

    if not app_secret:
        raise HTTPException(
            status_code=500,
            detail="Webhook secret is not configured"
        )

    if not signature or not signature.startswith("sha256="):
        raise HTTPException(
            status_code=401,
            detail="Invalid webhook signature"
        )

    body = await request.body()

    expected_signature = hmac.new(
        app_secret.encode("utf-8"),
        body,
        hashlib.sha256
    ).hexdigest()

    received_signature = signature.removeprefix("sha256=")

    if not hmac.compare_digest(
        expected_signature,
        received_signature
    ):
        raise HTTPException(
            status_code=401,
            detail="Webhook signature verification failed"
        )

    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid JSON payload"
        )

    logger.info("Verified WhatsApp webhook event received")

    # Event processing will be implemented next.

    return JSONResponse(
        content={"status": "received"},
        status_code=200
    )
