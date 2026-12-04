import { db } from "#lib/server/db/index.js";
import { priceQuote } from "#lib/server/db/schema.js";
import { fetchPriceGbp, type LiveSource } from "#lib/server/live-prices.js";

export type LivePrice = { price: number; source: LiveSource };

/** Calls the price APIs and adds the result to the shared price history. */
export async function fetchAndRecord(ticker: string): Promise<LivePrice> {
  const live = await fetchPriceGbp(ticker);
  // stored at the column's precision so the UI matches what's saved
  const price = Math.round(live.price * 10_000) / 10_000;
  await db
    .insert(priceQuote)
    .values({
      ticker,
      price: String(price),
      quotedPrice: String(live.quotedPrice),
      currency: live.currency,
      source: live.source,
    })
    // a failure here shouldn't cost the user their price
    .catch((e: unknown) => console.error("Couldn't record price quote", e));
  return { price, source: live.source };
}
