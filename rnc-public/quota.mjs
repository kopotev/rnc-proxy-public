// Extracted from src/budget.js in the RNC Public Worker, version 10.
export const DAILY_ATTEMPTS = 1000;

export function reserveAttempt(sql, now = Date.now()) {
  const day = Math.floor(now / 86400000);
  // One SQLite statement, no await, one singleton DO: concurrent clients and
  // restarts cannot spend the same slot. A clock rollback does not reset quota.
  return sql.exec(`INSERT INTO usage (id, day, n) VALUES (1, ?, 1)
    ON CONFLICT(id) DO UPDATE SET day=excluded.day,
    n=CASE WHEN usage.day=excluded.day THEN usage.n+1 ELSE 1 END
    WHERE usage.day<excluded.day OR (usage.day=excluded.day AND usage.n<?)
    RETURNING n`, day, DAILY_ATTEMPTS).toArray().length === 1;
}
export function nextReset(now = Date.now()) {
  return new Date((Math.floor(now / 86400000) + 1) * 86400000).toISOString();
}
