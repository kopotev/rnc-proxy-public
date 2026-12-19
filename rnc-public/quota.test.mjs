import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { DAILY_ATTEMPTS, nextReset, reserveAttempt } from "./quota.mjs";

const state = JSON.parse(readFileSync(new URL("./release-state.json", import.meta.url), "utf8"));
const end = Date.parse("2026-12-20T00:00:00Z");
const today = end - 1;

function storage(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE usage (id INTEGER PRIMARY KEY CHECK(id=1), day INTEGER NOT NULL, n INTEGER NOT NULL)");
  const client = () => ({
    exec(statement, ...values) {
      const rows = db.prepare(statement).all(...values);
      return { toArray: () => rows };
    }
  });
  const used = () => db.prepare("SELECT n FROM usage WHERE id=1").get()?.n;
  return { db, client, used };
}

test("all clients share 1,000 reservations and cannot overspend", t => {
  const { client, used } = storage(t);
  const clients = [client(), client(), client()];
  assert.equal(DAILY_ATTEMPTS, 1000);
  assert.equal(DAILY_ATTEMPTS, state.budget.dailyAttempts);
  for (let i = 0; i < 1000; i++) {
    // The reservation is final before the source responds.
    assert.equal(reserveAttempt(clients[i % clients.length], today), true);
  }
  for (const sql of clients) assert.equal(reserveAttempt(sql, today), false);
  assert.equal(used(), 1000);
});

test("reopening a counter with 64 spent in the UTC day leaves 936 attempts", t => {
  const { db, client, used } = storage(t);
  db.prepare("INSERT INTO usage (id, day, n) VALUES (1, ?, 64)").run(Math.floor(today / 86400000));
  const sql = client();
  for (let i = 0; i < 936; i++) assert.equal(reserveAttempt(sql, today), true);
  assert.equal(reserveAttempt(client(), today), false);
  assert.equal(used(), 1000);
});

test("the first request at midnight UTC starts a new day and clock rollback cannot reopen yesterday", t => {
  const { db, client, used } = storage(t);
  db.prepare("INSERT INTO usage (id, day, n) VALUES (1, ?, 1000)").run(Math.floor(today / 86400000));
  const sql = client();
  assert.equal(reserveAttempt(sql, today), false);
  assert.equal(nextReset(today), "2026-12-20T00:00:00.000Z");
  assert.equal(reserveAttempt(sql, end), true);
  assert.equal(reserveAttempt(sql, today), false);
  assert.equal(used(), 1);
  assert.equal(nextReset(end), "2026-12-21T00:00:00.000Z");
});
