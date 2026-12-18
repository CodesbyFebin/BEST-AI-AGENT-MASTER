"use client";

import { useReportWebVitals } from "next/web-vitals";

type AnalyticsWindow = Window & {
  bestaiagentAnalyticsConsent?: boolean;
  gtag?: (command: "event", name: string, values: Record<string, number | string>) => void;
};

const metricNames = { LCP: "lcp_ms", INP: "inp_ms", CLS: "cls_milli" } as const;
type MetricName = keyof typeof metricNames;

export function VitalsReporter() {
  useReportWebVitals(report);
  return null;
}

function report(metric: Parameters<Parameters<typeof useReportWebVitals>[0]>[0]) {
  if (!Object.hasOwn(metricNames, metric.name) || !Number.isFinite(metric.value)) return;
  const analytics = window as AnalyticsWindow;
  if (analytics.bestaiagentAnalyticsConsent !== true || typeof analytics.gtag !== "function") return;
  const name = metric.name as MetricName;
  analytics.gtag("event", "web_vital", {
    metric_name: metricNames[name],
    value: Math.round(name === "CLS" ? metric.value * 1000 : metric.value),
    metric_rating: metric.rating,
    send_to: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || ""
  });
}
