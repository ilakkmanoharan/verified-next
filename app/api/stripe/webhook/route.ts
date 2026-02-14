/**
 * POST /api/stripe/webhook
 *
 * Stripe webhook handler. Updates Firestore user subscription status.
 * Configure this URL in Stripe Dashboard → Developers → Webhooks.
 * Events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted
 */

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe, getStripeWebhookSecret } from "@/lib/stripe";
import { getAdminDb } from "@/lib/firebase/admin";
import type { SubscriptionStatus } from "@/types/user";

export async function POST(request: NextRequest) {
  if (!stripe || !getStripeWebhookSecret()) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      getStripeWebhookSecret()!
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const db = getAdminDb();
  if (!db) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const uid = session.client_reference_id;
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id;

        if (!uid || !subscriptionId || !customerId) {
          console.error("checkout.session.completed missing uid/subscription/customer", session.id);
          break;
        }

        const userRef = db.collection("users").doc(uid);
        await userRef.set(
          {
            stripeCustomerId: customerId,
            subscriptionId,
            subscriptionStatus: "active",
            updatedAt: new Date(),
          },
          { merge: true }
        );
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;
        const status = subscription.status as SubscriptionStatus;

        if (!customerId) break;

        const usersSnap = await db
          .collection("users")
          .where("stripeCustomerId", "==", customerId)
          .limit(1)
          .get();

        if (usersSnap.empty) {
          console.warn("No user found for Stripe customer", customerId);
          break;
        }

        const userRef = usersSnap.docs[0].ref;
        const newStatus: SubscriptionStatus =
          status === "active" ? "active" : status === "canceled" || status === "unpaid" ? "canceled" : "past_due";

        await userRef.set(
          {
            subscriptionId: subscription.id,
            subscriptionStatus: newStatus,
            updatedAt: new Date(),
          },
          { merge: true }
        );
        break;
      }

      default:
        // Unhandled event type
        break;
    }
  } catch (e) {
    console.error("Stripe webhook handler error:", e);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
