"use client";

import { useEffect, useRef } from "react";
import { pushQuoteEvent } from "@/lib/attribution";

export function QuoteSuccessEvent({ sourcePage, attribution, paid }: { sourcePage: string; attribution: string; paid: boolean }) {
  const sent = useRef(false);
  useEffect(() => {
    if (!paid || sent.current) return;
    sent.current = true;
    pushQuoteEvent("quote_success", sourcePage, attribution);
  }, [attribution, paid, sourcePage]);
  return null;
}
