from fastapi import APIRouter, Depends, HTTPException, Request, Header
from pydantic import BaseModel
from typing import Optional
import stripe
import logging

from auth_utils import get_current_user, get_optional_user, update_user, get_user_by_email, get_all_users
from config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

stripe.api_key = settings.STRIPE_SECRET_KEY

PLANS = {
    "monthly": {
        "price_id": settings.STRIPE_PRICE_ID_MONTHLY,
        "name": "Pro Monthly",
        "amount": 1900,   # CAD cents
        "currency": "cad",
    },
    "yearly": {
        "price_id": settings.STRIPE_PRICE_ID_YEARLY,
        "name": "Pro Yearly",
        "amount": 14900,
        "currency": "cad",
    },
    "family": {
        "price_id": settings.STRIPE_PRICE_ID_FAMILY,
        "name": "Family Plan",
        "amount": 2900,
        "currency": "cad",
    }
}

class CheckoutRequest(BaseModel):
    plan: str  # "monthly" | "yearly" | "family"

@router.post("/create-checkout-session")
async def create_checkout_session(
    req: CheckoutRequest,
    user: dict = Depends(get_current_user)
):
    plan = PLANS.get(req.plan)
    if not plan:
        raise HTTPException(400, "Invalid plan")

    if not settings.STRIPE_SECRET_KEY or not plan["price_id"]:
        # Dev mode: return mock URL
        return {
            "url": f"{settings.FRONTEND_URL}/payment/success?session_id=dev_mock&plan={req.plan}",
            "dev_mode": True
        }

    try:
        # Create or retrieve Stripe customer
        customer_id = user.get("stripe_customer_id")
        if not customer_id:
            customer = stripe.Customer.create(
                email=user["email"],
                metadata={"user_id": user["id"]}
            )
            customer_id = customer.id
            update_user(user["email"], stripe_customer_id=customer_id)

        session = stripe.checkout.Session.create(
            customer=customer_id,
            payment_method_types=["card"],
            line_items=[{
                "price": plan["price_id"],
                "quantity": 1,
            }],
            mode="subscription",
            success_url=f"{settings.FRONTEND_URL}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{settings.FRONTEND_URL}/payment/cancel",
            metadata={
                "user_id": user["id"],
                "user_email": user["email"],
                "plan": req.plan,
            },
            allow_promotion_codes=True,
            billing_address_collection="auto",
            locale="zh",  # Show Chinese UI in Stripe
        )
        return {"url": session.url}

    except stripe.StripeError as e:
        logger.error(f"Stripe error: {e}")
        raise HTTPException(500, f"Payment service error: {str(e)}")

@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: Optional[str] = Header(None)
):
    payload = await request.body()

    if not settings.STRIPE_WEBHOOK_SECRET:
        logger.warning("Webhook secret not configured — skipping signature verification in dev mode")
        try:
            event = stripe.Event.construct_from(
                stripe.util.convert_to_stripe_object(
                    stripe.util.json.loads(payload)
                ), stripe.api_key
            )
        except Exception as e:
            raise HTTPException(400, f"Webhook parse error: {e}")
    else:
        try:
            event = stripe.Webhook.construct_event(
                payload, stripe_signature, settings.STRIPE_WEBHOOK_SECRET
            )
        except stripe.SignatureVerificationError:
            raise HTTPException(400, "Invalid webhook signature")

    # Handle events
    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        user_email = session.get("metadata", {}).get("user_email")
        subscription_id = session.get("subscription")
        if user_email:
            update_user(user_email, is_pro=True, stripe_subscription_id=subscription_id)
            logger.info(f"User {user_email} upgraded to Pro")

    elif event["type"] in ("customer.subscription.deleted", "customer.subscription.paused"):
        subscription = event["data"]["object"]
        customer_id = subscription.get("customer")
        # Find user by customer ID
        for user in get_all_users().values():
            if user.get("stripe_customer_id") == customer_id:
                update_user(user["email"], is_pro=False)
                logger.info(f"User {user['email']} downgraded to Free")
                break

    elif event["type"] == "invoice.payment_failed":
        logger.warning(f"Payment failed for invoice: {event['data']['object'].get('id')}")

    return {"received": True}

@router.post("/create-portal-session")
async def create_portal_session(user: dict = Depends(get_current_user)):
    customer_id = user.get("stripe_customer_id")
    if not customer_id:
        raise HTTPException(400, "No billing account found")

    if not settings.STRIPE_SECRET_KEY:
        return {"url": f"{settings.FRONTEND_URL}/dashboard"}

    try:
        session = stripe.billing_portal.Session.create(
            customer=customer_id,
            return_url=f"{settings.FRONTEND_URL}/dashboard",
        )
        return {"url": session.url}
    except stripe.StripeError as e:
        raise HTTPException(500, str(e))

@router.get("/status")
async def payment_status(user: dict = Depends(get_current_user)):
    return {
        "is_pro": user.get("is_pro", False),
        "generations_this_month": user.get("generations_this_month", 0),
        "free_limit": settings.FREE_GENERATIONS_PER_MONTH,
        "stripe_customer_id": user.get("stripe_customer_id"),
    }
