"use client";

import { useEffect } from "react";
import { pushPurchaseOnce } from "@/lib/attribution";

export function QuoteSuccessEvent({
  quoteId,
  sessionId,
  value,
  currency,
  sourcePage,
  attribution,
  paid,
}: {
  quoteId: string;
  sessionId: string;
  value: number | null;
  currency: "USD";
  sourcePage: string;
  attribution: string;
  paid: boolean;
}) {
  useEffect(() => {
    if (!paid || currency !== "USD") return;
    pushPurchaseOnce(window.sessionStorage, { quoteId, sessionId, value, sourcePage, attribution });
  }, [attribution, currency, paid, quoteId, sessionId, sourcePage, value]);
  return null;
}
