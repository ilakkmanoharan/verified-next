"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { getUserDoc } from "@/lib/firebase/firestore";
import { isPremiumUser } from "@/types/user";
import type { UserRecord } from "@/types/user";
import { Button } from "@/components/ui/Button";

function SettingsContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [userRecord, setUserRecord] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const success = searchParams.get("success") === "1";
  const canceled = searchParams.get("canceled") === "1";

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?redirect=/settings");
      return;
    }
    if (!user) return;

    let cancelled = false;
    (async () => {
      try {
        const record = await getUserDoc(user.uid);
        if (!cancelled) setUserRecord(record ?? null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, router]);

  useEffect(() => {
    if (success) {
      setMessage({ type: "success", text: "Thank you! You are now a premium member." });
      setUserRecord((prev) => (prev ? { ...prev, subscriptionStatus: "active" } : null));
    }
    if (canceled) {
      setMessage({ type: "error", text: "Checkout was canceled." });
    }
  }, [success, canceled]);

  const handleSubscribe = async () => {
    if (!user) return;
    setMessage(null);
    setCheckoutLoading(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? `Something went wrong (${res.status}).`,
        });
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setMessage({ type: "error", text: "No checkout URL returned." });
    } catch (e) {
      setMessage({ type: "error", text: "Failed to start checkout." });
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-white">Settings</h1>
      <p className="mt-1 text-sm text-zinc-400">
        Manage your account and subscription.
      </p>

      {message && (
        <div
          className={`mt-4 rounded-lg px-4 py-3 text-sm ${
            message.type === "success"
              ? "bg-green-500/10 text-green-400"
              : "bg-red-500/10 text-red-400"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Premium section */}
      <section className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="text-lg font-medium text-white">Premium</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Get full access with a $2/month subscription. Support the product and unlock premium features.
        </p>

        {loading ? (
          <div className="mt-4 h-10 w-32 animate-pulse rounded-lg bg-zinc-700" />
        ) : isPremiumUser(userRecord) ? (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-green-500/10 px-4 py-3 text-green-400">
            <span className="text-sm font-medium">You are a premium member.</span>
          </div>
        ) : (
          <Button
            onClick={handleSubscribe}
            disabled
            className="mt-4"
            title="Subscribe is temporarily disabled"
          >
            Subscribe — $2/month
          </Button>
        )}
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
