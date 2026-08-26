import { subscribeStockEvents } from "@/lib/supabase";

/**
 * GET /api/events — Server-Sent Events stream broadcasting inventory stock changes.
 *
 * Every mutation that flows through the store (checkoutItem / returnItem /
 * admin restock & reset) calls emitStockEvent(); this route fans those events
 * out to all connected dashboard clients in real time.
 *
 * Wire format:
 *   event: connected   -> initial handshake payload
 *   event: stock       -> { itemId, availableQty, ... } emitted by the store
 *   : heartbeat        -> comment line every 15s to keep proxies alive
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEARTBEAT_INTERVAL_MS = 15_000;

export async function GET(request: Request): Promise<Response> {
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;

      const enqueue = (chunk: string): void => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Client disconnected between ticks; the abort handler below runs cleanup.
          closed = true;
        }
      };

      const sendEvent = (eventName: string, data: unknown): void => {
        enqueue(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      // Initial handshake so clients know the stream is live.
      sendEvent("connected", {
        message: "SpaceSync stock event stream",
        timestamp: new Date().toISOString(),
      });

      // Fan out every stock mutation broadcast by the in-memory store.
      // Rest-typed handler stays assignment-compatible with any single-argument
      // callback signature the store module declares.
      const unsubscribe = subscribeStockEvents((...args: unknown[]) => {
        sendEvent("stock", args[0] ?? {});
      });

      // Comment-only heartbeat keeps intermediaries from closing idle streams.
      const heartbeat = setInterval((): void => {
        enqueue(": heartbeat\n\n");
      }, HEARTBEAT_INTERVAL_MS);

      cleanup = (): void => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        try {
          unsubscribe();
        } catch {
          // Store may already have torn down this subscriber.
        }
        try {
          controller.close();
        } catch {
          // Stream already closed by the platform.
        }
      };

      request.signal.addEventListener("abort", () => {
        if (cleanup) cleanup();
      });
    },
    cancel() {
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
