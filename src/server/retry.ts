/** Runs a read again, once, if it hit `query_timeout`. Never use it for writes: their outcome is unknown. */
export function retryRead<T>(read: () => Promise<T>): Promise<T> {
  return read().catch((e: { code?: string }) => {
    if (e?.code !== "QUERY_TIMEOUT") throw e;
    return read();
  });
}
