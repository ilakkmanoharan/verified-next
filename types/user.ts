import type { Timestamp } from "firebase/firestore";

export type UserRole = "candidate" | "employer" | "admin";

/** Stripe subscription status; active = premium user. */
export type SubscriptionStatus = "active" | "canceled" | "past_due" | "unpaid" | null;

export interface UserRecord {
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  role: UserRole;
  /** Set by Stripe webhook when user subscribes. */
  stripeCustomerId?: string | null;
  /** active = premium; updated by Stripe webhook. */
  subscriptionStatus?: SubscriptionStatus;
  /** Stripe subscription ID; used for portal and webhooks. */
  subscriptionId?: string | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserRecordInput {
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  role?: UserRole;
}

/** True when user has an active premium subscription. */
export function isPremiumUser(record: UserRecord | null): boolean {
  return record?.subscriptionStatus === "active";
}
