/// <reference lib="webworker" />
/**
 * Dec 2026 — runs the chart calculation off the main thread, so the page stays responsive
 * (and its "calculating…" message can show) even on a slow phone.
 */
import { runOnDevice, warm } from '@/lib/deviceCalc';

self.onmessage = async (e: MessageEvent<{ id: number; url: string; warm?: boolean }>) => {
  if (e.data.warm) { void warm(); return; }
  const { id, url } = e.data;
  const result = await runOnDevice(url);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, ...result });
};
