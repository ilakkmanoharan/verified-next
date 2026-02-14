/**
 * Server-side Stripe client for premium subscriptions.
 * Use only in API routes (Node); do not expose STRIPE_SECRET_KEY to the client.
 */

import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;

export const stripe: Stripe | null = secretKey ? new Stripe(secretKey) : null;

export function getStripePriceId(): string | null {
  return process.env.STRIPE_PRICE_ID ?? null;
}

export function getStripeWebhookSecret(): string | null {
  return process.env.STRIPE_WEBHOOK_SECRET ?? null;
}
