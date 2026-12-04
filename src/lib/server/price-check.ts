import { and, gt, inArray, isNull } from "drizzle-orm";
import { isMarketWeekend } from "#lib/market-hours.js";
import { db } from "#lib/server/db/index.js";
import { priceQuote, purchase } from "#lib/server/db/schema.js";
import { fetchAndRecord } from "#lib/server/price-quotes.js";

/** How often every held or wishlisted company's price is recorded. */
export const PRICE_CHECK_INTERVAL = 60 * 60 * 1000;

/**
 * A ticker quoted more recently than this is skipped, as it already has a
 * point for this hour. Less than the interval, so a check that ran a little
 * late last time doesn't skip a ticker.
 */
const FRESH_FOR = PRICE_CHECK_INTERVAL - 5 * 60 * 1000;

/**
 * Records the live price of every company in anyone's current purchases or
 * wishlist, unless it was quoted recently. Does nothing at the weekend, when
 * prices can't move. One failing ticker doesn't stop the others.
 */
export async function checkAllPrices(now = new Date()) {
  if (isMarketWeekend(now)) return;

  const tickers = await db
    .selectDistinct({ ticker: purchase.ticker })
    .from(purchase)
    .where(isNull(purchase.archivedAt));
  if (tickers.length === 0) return;

  const fresh = await db
    .selectDistinct({ ticker: priceQuote.ticker })
    .from(priceQuote)
    .where(
      and(
        inArray(
          priceQuote.ticker,
          tickers.map((t) => t.ticker),
        ),
        gt(priceQuote.fetchedAt, new Date(now.getTime() - FRESH_FOR)),
      ),
    );
  const skip = new Set(fresh.map((f) => f.ticker));

  // one at a time, to stay well inside the price APIs' rate limits
  for (const { ticker } of tickers) {
    if (skip.has(ticker)) continue;
    try {
      // eslint-disable-next-line no-await-in-loop
      await fetchAndRecord(ticker);
    } catch (e) {
      console.error(`Hourly price check failed for ${ticker}`, e);
    }
  }
}

function runPriceCheck() {
  checkAllPrices().catch((e: unknown) =>
    console.error("Hourly price check failed", e),
  );
}

/** Set on globalThis so a hot reload in dev doesn't start a second timer. */
const TIMER = Symbol.for("stocky.priceCheckTimer");
type WithTimer = typeof globalThis & {
  [TIMER]?: ReturnType<typeof setInterval>;
};

/**
 * Checks prices now and then every hour for as long as the server runs.
 * Checking at start-up is safe: tickers quoted in the last hour are skipped.
 */
export function startPriceChecks() {
  const g = globalThis as WithTimer;
  if (g[TIMER]) clearInterval(g[TIMER]);

  runPriceCheck();
  g[TIMER] = setInterval(runPriceCheck, PRICE_CHECK_INTERVAL);
}
