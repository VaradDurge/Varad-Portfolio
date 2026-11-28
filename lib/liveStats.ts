"use client";

// Live numbers fetched in the browser, once per page load and shared; callers keep a static fallback.
// Argus stats come from the ARGUS `stats` branch, refreshed daily by .github/workflows/downloads.yml.
import { useEffect, useState } from "react";
import { ARGUS_STATS, ARGUS_TOTAL } from "@/lib/content";


const numbers = new Map<string, Promise<number | null>>();
let chartReq: Promise<string | null> | undefined;

function get(url: string): Promise<Response> {
  return fetch(url).then((r) => (r.ok ? r : Promise.reject(r.status)));
}

// A numeric field of a JSON document (e.g. GitHub's stargazers_count).
function loadNumber(url: string, key: string): Promise<number | null> {
  const id = `${url}#${key}`;
  if (!numbers.has(id)) {
    numbers.set(
      id,
      get(url)
        .then((r) => r.json())
        .then((d: Record<string, unknown>) => (typeof d[key] === "number" ? d[key] : null))
        .catch(() => null),
    );
  }
  return numbers.get(id)!;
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
  chartReq ??= get(`${ARGUS_STATS}/downloads.svg`)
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

export function useLiveNumber(src: { url: string; key: string } | undefined): number | null {
  const [value, setValue] = useState<number | null>(null);
  const url = src?.url;
  const key = src?.key;
  useEffect(() => {
    if (!url || !key) return;
    let live = true;
    loadNumber(url, key).then((v) => live && setValue(v));
    return () => {
      live = false;
    };
  }, [url, key]);
  return value;
}

export const useArgusTotal = () => useLiveNumber(ARGUS_TOTAL);
export const useArgusChart = () => useLoaded(loadChart);

// "13k+" for prose; falls back to the last hand-written figure.
export function installsRounded(total: number | null): string {
  return total === null ? "12k+" : `${Math.floor(total / 1000)}k+`;
}
