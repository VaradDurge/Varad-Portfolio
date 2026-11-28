"use client";

// Live argus-agents PyPI stats, refreshed daily by ArgusLabs-ai/ARGUS .github/workflows/downloads.yml.
// Fetched once per page load and shared; callers keep their static fallback until it arrives.
import { useEffect, useState } from "react";

const BASE = "https://raw.githubusercontent.com/ArgusLabs-ai/ARGUS/stats";

let totalReq: Promise<number | null> | undefined;
let chartReq: Promise<string | null> | undefined;

function get(path: string): Promise<Response> {
  return fetch(`${BASE}/${path}`).then((r) => (r.ok ? r : Promise.reject(r.status)));
}

function loadTotal() {
  totalReq ??= get("downloads.json")
    .then((r) => r.json())
    .then((d: { total?: unknown }) => (typeof d.total === "number" ? d.total : null))
    .catch(() => null);
  return totalReq;
}

// README chart -> portfolio theme: drop its <style>, prefix classes dl- (themed in globals.css).
export function themeChart(svg: string): string | null {
  if (!svg.trimStart().startsWith("<svg") || /<script|\son\w+\s*=/i.test(svg)) return null;
  return svg
    .replace(/<style>[\s\S]*?<\/style>\s*/, "")
    .replace(/class="([^"]*)"/g, (_, c: string) => `class="${c.split(/\s+/).map((n) => `dl-${n}`).join(" ")}"`)
    .replace(/width="\d+" height="\d+"/, 'width="100%" role="img" aria-label="Cumulative PyPI downloads of argus-agents"');
}

function loadChart() {
  chartReq ??= get("downloads.svg")
    .then((r) => r.text())
    .then(themeChart)
    .catch(() => null);
  return chartReq;
}

function useLoaded<T>(load: () => Promise<T | null>): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let live = true;
    load().then((v) => live && setValue(v));
    return () => {
      live = false;
    };
  }, [load]);
  return value;
}

export const useArgusTotal = () => useLoaded(loadTotal);
export const useArgusChart = () => useLoaded(loadChart);

// "13k+" for prose; falls back to the last hand-written figure.
export function installsRounded(total: number | null): string {
  return total === null ? "12k+" : `${Math.floor(total / 1000)}k+`;
}
