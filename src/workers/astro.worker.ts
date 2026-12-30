/// <reference lib="webworker" />
/**
 * Dec 2026 — runs the chart calculation off the main thread, so the page stays responsive
 * (and its "calculating…" message can show) even on a slow phone.
 */
import { runOnDevice, warm } from '@/lib/deviceCalc';

self.onmessage = async (e: MessageEvent<{ id: number; url: string; body?: string | null; warm?: boolean }>) => {
  if (e.data.warm) { void warm(); return; }
  const { id, url, body } = e.data;
  const result = await runOnDevice(url, body);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, ...result });
};
