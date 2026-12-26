import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Fake pool: a query "runs" for a set time; end({timeout}) waits for it, then cuts it off at the timeout.
const pools: { running: number; killed: boolean; end: ReturnType<typeof vi.fn> }[] = [];
vi.mock("postgres", () => ({
  default: () => {
    const pool = { running: 0, killed: false, end: vi.fn() };
    pool.end.mockImplementation(({ timeout }: { timeout: number }) => {
      const cutAt = Date.now() + timeout * 1000;
      return new Promise<void>((resolve) => {
        const tick = setInterval(() => {
          if (pool.running === 0 || Date.now() >= cutAt) {
            pool.killed = pool.running > 0;
            clearInterval(tick);
            resolve();
          }
        }, 100);
      });
    });
    pools.push(pool);
    return pool;
  },
}));

import { getSql } from "../src/server/db";

describe("getSql pool recycling", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("DATABASE_URL", "postgres://x");
    globalThis.__sql = undefined;
    pools.length = 0;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("does not cut off a 12s query running on a pool replaced as stale", async () => {
    getSql();
    const old = pools[0]!;
    old.running = 1; // long query in flight
    vi.advanceTimersByTime(6_000);
    getSql(); // another request arrives after the stale window
    expect(pools).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(12_000);
    expect(old.killed).toBe(false);
    old.running = 0; // query finished
    await vi.advanceTimersByTimeAsync(200);
    expect(old.killed).toBe(false);
  });

  it("reuses a fresh pool", () => {
    expect(getSql()).toBe(getSql());
    expect(pools).toHaveLength(1);
  });
});
