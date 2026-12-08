
import os
import logging

from fastapi import APIRouter, Request, Query, HTTPException
from fastapi.responses import PlainTextResponse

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
async def receive_whatsapp_webhook(request: Request):
    payload = await request.json()

    logger.info(
        "WhatsApp webhook event received"
    )

    # Delivery status and message handling
    # will be implemented in the next step.

    return {"status": "received"}
