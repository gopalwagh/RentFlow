
import logging
import requests
from app.core.config import settings

logger = logging.getLogger(__name__)

FAST2SMS_URL = "https://www.fast2sms.com/dev/whatsapp"

def send_whatsapp_message(
    phone: str,
    message_id: str,
    variables: list
) -> dict:
    """
    Common function to send an approved WhatsApp template.
    """

    api_key = settings.FAST2SMS_API_KEY

    if not api_key:
        logger.error("Fast2SMS API key is missing")
        return {"success": False, "message": "API key missing"}

    if not message_id:
        logger.error("WhatsApp Message ID is missing")
        return {"success": False, "message": "Message ID missing"}

    if not phone:
        return {"success": False, "message": "Phone number missing"}

    # Normalize Indian mobile number
    phone = "".join(filter(str.isdigit, str(phone)))

    if phone.startswith("91") and len(phone) == 12:
        phone = phone[2:]

    if len(phone) != 10 or phone[0] not in "6789":
        return {"success": False, "message": "Invalid phone number"}

    # Prepare template variables in exact order
    if any("|" in str(value) for value in variables):
      return {
          "success": False,
          "message": "Template variable contains invalid pipe character"
      }

    variables_values = "|".join(str(value) for value in variables)

    payload = {
        "message_id": str(message_id),
        "numbers": phone,
        "variables_values": variables_values
    }

    headers = {
        "authorization": api_key,
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(
            FAST2SMS_URL,
            headers=headers,
            json=payload,
            timeout=30
        )

        try:
            result = response.json()
        except ValueError:
            logger.error("Fast2SMS returned a non-JSON response")
            return {
                "success": False,
                "message": "Invalid Fast2SMS response"
            }

        if response.ok and result.get("return") is True:
            logger.info(
                "WhatsApp message accepted. Request ID: %s",
                result.get("request_id")
            )

            return {
                "success": True,
                "request_id": result.get("request_id")
            }

        logger.error("Fast2SMS API error: %s", result)

        return {
            "success": False,
            "message": result.get("message", "WhatsApp sending failed"),
            "errors": result.get("errors")
        }

    except requests.RequestException:
        logger.exception("Fast2SMS request failed")

        return {
            "success": False,
            "message": "Fast2SMS service unavailable"
        }


# 1. Allocation Confirmation
def send_allocation_confirmation(
    phone,
    tenant_name,
    room_name,
    monthly_rent,
    move_in_date,
    initial_meter_reading
):
    message_id = settings.WHATSAPP_ALLOCATION_MESSAGE_ID

    variables = [
        tenant_name,
        room_name,
        monthly_rent,
        move_in_date,
        initial_meter_reading
    ]

    return send_whatsapp_message(phone, message_id, variables)


# 2. Invoice Generated
def send_invoice_generated(
    phone,
    tenant_name,
    invoice_month,
    room_name,
    rent_amount,
    electricity_charges,
    total_amount,
    due_date
):
    message_id = settings.WHATSAPP_INVOICE_MESSAGE_ID

    variables = [
        tenant_name,
        invoice_month,
        room_name,
        rent_amount,
        electricity_charges,
        total_amount,
        due_date
    ]

    return send_whatsapp_message(phone, message_id, variables)


# 3. Payment Received
def send_payment_received(
    phone,
    tenant_name,
    invoice_month,
    payment_received,
    remaining_balance
):
    message_id = settings.WHATSAPP_PAYMENT_MESSAGE_ID

    variables = [
        tenant_name,
        invoice_month,
        payment_received,
        remaining_balance
    ]

    return send_whatsapp_message(phone, message_id, variables)


# 4. Rent Due Reminder
def send_due_reminder(
    phone,
    tenant_name,
    room_name,
    invoice_month,
    outstanding_amount,
    due_date
):
    message_id = settings.WHATSAPP_DUE_REMINDER_MESSAGE_ID

    variables = [
        tenant_name,
        room_name,
        invoice_month,
        outstanding_amount,
        due_date
    ]

    return send_whatsapp_message(phone, message_id, variables)
