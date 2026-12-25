"use client";
import { useEffect, useRef } from "react";
import { initAnalytics, trackEvent } from "@/lib/analytics";

/** Sends one non-personal analytics event, then removes the flash parameters from the address bar. */
export function TrackFlash({ event, service, doctor, daysAhead }: { event: string; service?: string; doctor?: string; daysAhead?: number }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void initAnalytics().then(() => trackEvent(event, { service, doctor, days_ahead: daysAhead }));
    window.history.replaceState(null, "", window.location.pathname);
  }, [event, service, doctor, daysAhead]);
  return null;
}
