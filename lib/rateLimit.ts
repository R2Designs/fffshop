/**
 * Token-bucket rate limiter for outbound API calls (per process).
 * `acquire()` resolves when a token is available, or rejects if `signal` aborts.
 */
export function createRateLimiter(perSecond: number) {
  let tokens = perSecond;
  let last = Date.now();

  const refill = () => {
    const now = Date.now();
    tokens = Math.min(perSecond, tokens + ((now - last) / 1000) * perSecond);
    last = now;
  };

  return async function acquire(signal?: AbortSignal): Promise<void> {
    for (;;) {
      if (signal?.aborted) throw signal.reason ?? new Error("aborted");
      refill();
      if (tokens >= 1) {
        tokens -= 1;
        return;
      }
      const waitMs = Math.ceil(((1 - tokens) / perSecond) * 1000);
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(resolve, waitMs);
        signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(t);
            reject(signal.reason ?? new Error("aborted"));
          },
          { once: true },
        );
      });
    }
  };
}
