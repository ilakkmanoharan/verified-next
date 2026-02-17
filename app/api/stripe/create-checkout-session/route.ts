/**
 * POST /api/stripe/create-checkout-session
 *
 * Creates a Stripe Checkout session for the $2/month premium subscription.
 * Requires Firebase ID token in Authorization header.
 */

import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";
import { stripe, getStripePriceId } from "@/lib/stripe";
import { getAdminDb } from "@/lib/firebase/admin";

export async function POST(request: NextRequest) {
  const auth = getAdminAuth();
  if (!auth) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  const bearer = request.headers.get("Authorization");
  const idToken = bearer?.startsWith("Bearer ") ? bearer.slice(7) : null;
  if (!idToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let uid: string;
  let email: string | null = null;
  try {
    const decoded = await auth.verifyIdToken(idToken);
    uid = decoded.uid;
    email = decoded.email ?? null;
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  if (!stripe || !getStripePriceId()) {
    return NextResponse.json(
      { error: "Stripe is not configured" },
      { status: 503 }
    );
  }

  const origin = request.headers.get("origin") || request.nextUrl.origin;
  const successUrl = `${origin}/settings?success=1`;
  const cancelUrl = `${origin}/settings?canceled=1`;

  try {
    // Optional: attach existing Stripe customer if user already has one
    let customerId: string | undefined;
    const db = getAdminDb();
    if (db) {
      const userSnap = await db.collection("users").doc(uid).get();
      const data = userSnap.data();
      if (data?.stripeCustomerId) {
        customerId = data.stripeCustomerId as string;
      }
    }

    const sessionParams: {
      mode: "subscription";
      line_items: { price: string; quantity: number }[];
      success_url: string;
      cancel_url: string;
      client_reference_id: string;
      customer?: string;
      customer_email?: string;
    } = {
      mode: "subscription",
      line_items: [{ price: getStripePriceId()!, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: uid,
    };

    if (customerId) {
      sessionParams.customer = customerId;
    } else if (email) {
      sessionParams.customer_email = email;
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    return NextResponse.json({ url: session.url });
  } catch (e) {
    const err = e as { message?: string; type?: string; raw?: { message?: string } };
    console.error("Stripe checkout session error:", e);
    const message =
      err?.message ??
      err?.raw?.message ??
      (typeof e === "object" && e !== null && "message" in e
        ? String((e as { message: unknown }).message)
        : "Failed to create checkout session");
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
