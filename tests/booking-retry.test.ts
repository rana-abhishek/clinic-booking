import { PostgresError } from "postgres";
import type { Sql } from "postgres";
import { describe, expect, it } from "vitest";
import { bookAppointment, rescheduleAppointment, SLOT_TAKEN } from "../src/server/booking";

const pgError = (code: string) => Object.assign(Object.create(PostgresError.prototype), { code, message: code }) as PostgresError;

/**
 * A stub `sql` tag: each transaction attempt consumes the next scripted outcome (an error to throw, or rows to return)
 * on its first statement. Later statements in the same attempt (the reminder lookup) just return no rows.
 */
function stub(...outcomes: (PostgresError | { id: string }[])[]) {
  let calls = 0;
  const sql = {
    begin: async (fn: (tx: unknown) => Promise<unknown>) => {
      let first = true;
      return fn(async () => {
        if (!first) return [];
        first = false;
        const o = outcomes[calls++]!;
        if (o instanceof Error) throw o;
        return o;
      });
    },
  } as unknown as Sql;
  return { sql, calls: () => calls };
}

const start = new Date("2031-01-01T05:00:00Z");
const end = new Date("2031-01-01T05:20:00Z");
const book = (sql: Sql) => bookAppointment(sql, { patientId: "p", doctorId: "d", serviceId: "s", start, end });
const move = (sql: Sql) => rescheduleAppointment(sql, { id: "a", patientId: "p", start, end });

describe("deadlock retry", () => {
  it("retries once after 40P01 and maps a following 23P01 to slot_taken", async () => {
    for (const run of [book, move]) {
      const s = stub(pgError("40P01"), pgError("23P01"));
      expect(await run(s.sql)).toEqual({ ok: false, reason: "slot_taken", message: SLOT_TAKEN });
      expect(s.calls()).toBe(2);
    }
  });

  it("returns ok when the retry after 40P01 succeeds", async () => {
    const b = stub(pgError("40P01"), [{ id: "x" }]);
    expect(await book(b.sql)).toEqual({ ok: true, id: "x" });
    expect(b.calls()).toBe(2);
    const m = stub(pgError("40P01"), [{ id: "a" }]);
    expect(await move(m.sql)).toEqual({ ok: true, id: "a" });
  });

  it("maps a second 40P01 to slot_taken without a third attempt", async () => {
    const s = stub(pgError("40P01"), pgError("40P01"));
    expect(await book(s.sql)).toMatchObject({ ok: false, reason: "slot_taken" });
    expect(s.calls()).toBe(2);
  });

  it("maps a first-attempt 23P01 to slot_taken without retrying, and rethrows other errors", async () => {
    const s = stub(pgError("23P01"));
    expect(await book(s.sql)).toMatchObject({ reason: "slot_taken" });
    expect(s.calls()).toBe(1);
    await expect(book(stub(pgError("40001")).sql)).rejects.toMatchObject({ code: "40001" });
    await expect(book(stub(pgError("40P01"), pgError("40001")).sql)).rejects.toMatchObject({ code: "40001" });
  });
});
