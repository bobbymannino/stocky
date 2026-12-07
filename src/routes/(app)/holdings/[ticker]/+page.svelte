<script lang="ts">
  import ArrowLeftIcon from "@lucide/svelte/icons/arrow-left";
  import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
  import LoaderCircleIcon from "@lucide/svelte/icons/loader-circle";
  import RefreshCwIcon from "@lucide/svelte/icons/refresh-cw";
  import { onMount } from "svelte";
  import {
    CHART_RANGE_LABELS,
    CHART_RANGE_NAMES,
    CHART_RANGES,
    chartRangeStart,
    DEFAULT_CHART_RANGE,
    parseChartRange,
    thin,
    type ChartRange,
  } from "#lib/chart-range.js";
  import { companyColorVar } from "#lib/company-colors.js";
  import CompanySwatch from "#lib/components/company-swatch.svelte";
  import NumberRoll from "#lib/components/number-roll.svelte";
  import PriceChart from "#lib/components/price-chart.svelte";
  import PurchasesTable from "#lib/components/purchases-table.svelte";
  import { Button } from "#lib/components/ui/button/index.js";
  import * as Card from "#lib/components/ui/card/index.js";
  import { CurrentPrices } from "#lib/current-prices.svelte.js";
  import { MARKETS_CLOSED_MESSAGE } from "#lib/market-hours.js";
  import { useMoney } from "#lib/money.svelte.js";
  import { rise, stagger } from "#lib/motion.js";
  import { useNow } from "#lib/now.svelte.js";
  import { purchaseCosts } from "#lib/purchases.js";
  import { trading212Url } from "#lib/trading212.js";
  import { cn, formatPercent, formatUpdatedAt } from "#lib/utils.js";
  import { goto, refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const money = useMoney();

  // one per page view: prices are per-user, so this must not be module state
  // svelte-ignore state_referenced_locally
  const prices = new CurrentPrices(data.prices);

  let color = $derived(companyColorVar(data.colors[data.ticker]));
  let price = $derived(prices.get(data.ticker));
  let fetching = $derived(prices.isFetching(data.ticker));
  let priceError = $derived(prices.error(data.ticker));
  let source = $derived(prices.source(data.ticker));
  let updatedAt = $derived(prices.updatedAt(data.ticker));

  // undefined until mounted: times show in the viewer's time zone
  const now = useNow();

  onMount(async () => {
    // a fresh fetch adds a point to the shared history, so redraw the chart
    if (await prices.autoFetch(data.ticker)) await refreshAll();
  });
  // false until mounted (like `now`); the server refuses these fetches too
  let marketsClosed = $derived(
    now.current !== undefined && prices.isClosed(data.ticker, now.current),
  );
  let cooldown = $derived(
    now.current === undefined ? 0 : prices.cooldown(data.ticker, now.current),
  );

  let totals = $derived.by(() => {
    let shares = 0;
    let cost = 0;
    for (const p of data.purchases) {
      const c = purchaseCosts(p);
      shares += c.shares;
      cost += c.totalIncTax;
    }
    const value = price === undefined ? undefined : price * shares;
    return {
      shares,
      cost,
      value,
      gain: value === undefined ? undefined : value - cost,
    };
  });

  // one top-to-bottom cascade: the four stat tiles, then the purchase rows,
  // then the wishlist rows. The stats only show when there are purchases.
  let purchasesDelay = $derived(data.purchases.length > 0 ? stagger(4) : 0);
  let wishlistDelay = $derived(purchasesDelay + stagger(data.purchases.length));

  let buys = $derived(
    data.purchases.map((p) => {
      const c = purchaseCosts(p);
      // bought dates have no time; place them at midday so they sit in their day
      const t = new Date(`${p.boughtAt}T12:00:00`).getTime();
      return { t, price: c.price, shares: c.shares };
    }),
  );

  // --- chart range ---------------------------------------------------------------

  /** Kept in the URL (`?range=week`) so a reload or shared link keeps it. */
  let range = $state<ChartRange>(
    parseChartRange(page.url.searchParams.get("range")),
  );

  function setRange(next: ChartRange) {
    range = next;
    const url = new URL(page.url.href);
    if (next === DEFAULT_CHART_RANGE) url.searchParams.delete("range");
    else url.searchParams.set("range", next);
    chartNow = Date.now();
    void goto(url, { shallow: true, replace: true });
  }

  /**
   * The chart's right edge: set on mount and on each range change rather than
   * ticking, so the chart doesn't redraw every second. Undefined until mounted,
   * as "today" starts at midnight in the viewer's time zone.
   */
  let chartNow = $state<number>();
  onMount(() => {
    chartNow = Date.now();
  });
  // a fresh fetch can land after `chartNow`; keep the newest point in view
  let rangeEnd = $derived(
    chartNow === undefined
      ? undefined
      : Math.max(chartNow, data.history.at(-1)?.t ?? 0),
  );
  let rangeStart = $derived(
    rangeEnd === undefined ? undefined : chartRangeStart(range, rangeEnd),
  );
  let rangeHistory = $derived(
    rangeStart === undefined
      ? data.history
      : data.history.filter((p) => p.t >= rangeStart),
  );
  let rangeBuys = $derived(
    rangeStart === undefined ? buys : buys.filter((b) => b.t >= rangeStart),
  );
  /** Enough points for a detailed line; a year of hourly quotes is far more. */
  let chartHistory = $derived(thin(rangeHistory, 800));

  async function useCurrent() {
    await prices.fetchLive(data.ticker);
    // the fetch adds a point to the shared history, so redraw the chart
    if (!prices.error(data.ticker)) await refreshAll();
  }

  // ex-dates are calendar days, so format them in UTC to avoid shifting a day
  const exDateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const formatExDate = (d: string) =>
    exDateFormat.format(new Date(`${d}T00:00:00Z`));
  const yieldFormat = new Intl.NumberFormat(undefined, {
    style: "percent",
    maximumFractionDigits: 2,
  });

  const historyDate = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
</script>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
  <div>
    <Button href="/" variant="ghost" size="sm" class="-ml-2.5">
      <ArrowLeftIcon />
      Back to portfolio
    </Button>
  </div>

  <header class="flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <h1 class="flex items-center gap-2 font-mono text-2xl font-semibold">
        <CompanySwatch color={data.colors[data.ticker]} class="size-3" />
        {data.ticker}
      </h1>
      {#if data.companyName}
        <p class="truncate text-sm text-muted-foreground">
          {data.companyName}
        </p>
      {/if}
      <Button
        href={trading212Url(data.ticker)}
        target="_blank"
        rel="noopener noreferrer"
        class="mt-1 p-0"
        variant="link"
        size="xs"
      >
        Open in Trading 212
        <ExternalLinkIcon class="size-3.5" aria-hidden="true" />
        <span class="sr-only">(opens in a new tab)</span>
      </Button>
    </div>
    <div class="flex flex-col items-end gap-1">
      <div class="flex items-center gap-3">
        <p class="text-3xl font-semibold">
          <NumberRoll value={price === undefined ? "—" : money.format(price)} />
        </p>
        <Button
          variant="outline"
          disabled={fetching || cooldown > 0 || marketsClosed}
          title={marketsClosed ? MARKETS_CLOSED_MESSAGE : undefined}
          onclick={useCurrent}
          class="tabular-nums"
        >
          {#if fetching}
            <LoaderCircleIcon class="animate-spin" />
          {:else}
            <RefreshCwIcon />
          {/if}
          {marketsClosed
            ? "Markets closed"
            : cooldown > 0
              ? `Again in ${Math.ceil(cooldown / 1000)}s`
              : "Use current"}
        </Button>
      </div>
      <p
        class={cn(
          "text-xs",
          priceError ? "text-destructive" : "text-muted-foreground",
        )}
        aria-live="polite"
      >
        {#if priceError}
          {priceError}
        {:else if source === "finnhub" || source === "yahoo"}
          Live price from {source === "finnhub" ? "Finnhub" : "Yahoo Finance"}
          {#if now.current !== undefined && updatedAt !== undefined}
            · updated
            <time datetime={new Date(updatedAt).toISOString()}>
              {formatUpdatedAt(updatedAt, now.current)}
            </time>
          {/if}
        {:else}
          Your current price per share
        {/if}
      </p>
    </div>
  </header>

  <!-- stats only mean something once you hold the company -->
  {#if data.purchases.length > 0}
    <dl class="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {#each [{ label: "Shares", value: String(totals.shares) }, { label: "Cost (inc. tax)", value: money.format(totals.cost) }, { label: "Value", value: totals.value === undefined ? "—" : money.format(totals.value) }] as stat, i (stat.label)}
        <div
          in:rise|global={{ delay: stagger(i) }}
          class="rounded-lg border bg-card p-4 shadow-tile inset-shadow-highlight"
        >
          <dt class="text-xs text-muted-foreground">{stat.label}</dt>
          <dd class="text-lg font-semibold">
            <NumberRoll value={stat.value} />
          </dd>
        </div>
      {/each}
      <div
        in:rise|global={{ delay: stagger(3) }}
        class="rounded-lg border bg-card p-4 shadow-tile inset-shadow-highlight"
      >
        <dt class="text-xs text-muted-foreground">Gain / loss</dt>
        <dd
          class={cn(
            "text-lg font-semibold",
            totals.gain !== undefined && totals.gain > 0 && "text-ctp-green",
            totals.gain !== undefined && totals.gain < 0 && "text-ctp-red",
          )}
        >
          {#if totals.gain === undefined}
            —
          {:else}
            <NumberRoll value={money.signed(totals.gain)} />
            <span class="text-xs">
              <NumberRoll
                value="({formatPercent(totals.gain / totals.cost)})"
              />
            </span>
          {/if}
        </dd>
      </div>
    </dl>
  {/if}

  <Card.Root>
    <Card.Header>
      <Card.Title>Price history</Card.Title>
      <Card.Description>
        Live prices in GBP, recorded when anyone uses “Use current” for
        {data.ticker}, with the price you paid for each purchase.
      </Card.Description>
      <Card.Action>
        <div
          role="group"
          aria-label="Time range"
          class="flex rounded-md border bg-muted p-0.5"
        >
          {#each CHART_RANGES as r (r)}
            <button
              type="button"
              aria-pressed={range === r}
              aria-label="Show {CHART_RANGE_NAMES[r]}"
              onclick={() => setRange(r)}
              class={cn(
                "rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                range === r && "bg-background text-foreground shadow-xs",
              )}
            >
              {CHART_RANGE_LABELS[r]}
            </button>
          {/each}
        </div>
      </Card.Action>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
      {#if data.history.length === 0}
        <p class="text-sm text-muted-foreground">
          No live prices recorded yet. Use “Use current” to add the first one.
        </p>
      {:else if rangeHistory.length === 0}
        <p class="text-sm text-muted-foreground">
          No live prices recorded in {CHART_RANGE_NAMES[range]}.
        </p>
      {/if}
      <!-- nothing in range has nothing to plot; keyed so each range draws in -->
      {#if rangeHistory.length > 0 || rangeBuys.length > 0}
        {#key range}
          <PriceChart
            history={chartHistory}
            buys={rangeBuys}
            {color}
            domain={rangeStart === undefined || rangeEnd === undefined
              ? undefined
              : [rangeStart, rangeEnd]}
            label="{data.ticker} price over {CHART_RANGE_NAMES[
              range
            ]}, with your purchases"
          />
        {/key}
      {/if}

      {#if rangeHistory.length > 0}
        <details class="text-sm">
          <summary class="cursor-pointer text-muted-foreground">
            Show prices as a table
          </summary>
          <div class="mt-2 max-h-72 overflow-y-auto">
            <table class="w-full">
              <thead
                class="sticky top-0 bg-card text-left text-muted-foreground"
              >
                <tr>
                  <th
                    class="py-1 font-medium"
                    title="When the price was recorded">Recorded</th
                  >
                  <th
                    class="py-1 text-right font-medium"
                    title="Price per share at that time">Price</th
                  >
                </tr>
              </thead>
              <tbody>
                {#each rangeHistory.toReversed() as h, i (i)}
                  <tr class="border-t">
                    <td class="py-1 tabular-nums">{historyDate.format(h.t)}</td>
                    <td class="py-1 text-right tabular-nums">
                      {money.format(h.price)}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </details>
      {/if}
    </Card.Content>
  </Card.Root>

  <Card.Root>
    <Card.Header>
      <Card.Title>Dividends</Card.Title>
      <Card.Description>
        Per share in GBP from Yahoo Finance, refreshed once a day. Dates are
        ex-dividend dates, usually a few weeks before payment.
      </Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
      {#await data.dividends}
        <p class="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircleIcon class="size-4 animate-spin" aria-hidden="true" />
          Loading dividends…
        </p>
      {:then info}
        {@const last = info.dividends[0]}
        {#if info.error}
          <p class="text-sm text-destructive">{info.error}</p>
        {/if}
        {#if last}
          <dl class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt class="text-xs text-muted-foreground">Last dividend</dt>
              <dd class="text-lg font-semibold">{money.format(last.amount)}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Ex-dividend date</dt>
              <dd class="text-lg font-semibold">
                <time datetime={last.exDate}>{formatExDate(last.exDate)}</time>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Last 12 months</dt>
              <dd class="text-lg font-semibold">
                {money.format(info.trailingYear)}
                {#if price}
                  <span
                    class="text-xs text-muted-foreground"
                    title="Last 12 months' dividends over the current price"
                  >
                    ({yieldFormat.format(info.trailingYear / price)} yield)
                  </span>
                {/if}
              </dd>
            </div>
            {#if totals.shares > 0}
              <div>
                <dt
                  class="text-xs text-muted-foreground"
                  title="Last 12 months' dividends times the shares you hold now"
                >
                  Your yearly income (est.)
                </dt>
                <dd class="text-lg font-semibold">
                  {money.format(info.trailingYear * totals.shares)}
                </dd>
              </div>
            {/if}
          </dl>

          <details class="text-sm">
            <summary class="cursor-pointer text-muted-foreground">
              Show recent dividends
            </summary>
            <div class="mt-2 max-h-72 overflow-y-auto">
              <table class="w-full">
                <thead
                  class="sticky top-0 bg-card text-left text-muted-foreground"
                >
                  <tr>
                    <th class="py-1 font-medium">Ex-dividend date</th>
                    <th class="py-1 text-right font-medium">Per share</th>
                  </tr>
                </thead>
                <tbody>
                  {#each info.dividends as d (d.exDate)}
                    <tr class="border-t">
                      <td class="py-1 tabular-nums">
                        <time datetime={d.exDate}>{formatExDate(d.exDate)}</time
                        >
                      </td>
                      <td class="py-1 text-right tabular-nums">
                        {money.format(d.amount)}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </details>
        {:else if !info.error}
          <p class="text-sm text-muted-foreground">
            No dividends found for {data.ticker}.
          </p>
        {/if}
      {/await}
    </Card.Content>
  </Card.Root>

  <section aria-labelledby="purchases-heading" class="flex flex-col gap-4">
    <h2 id="purchases-heading" class="text-lg font-semibold">
      Your {data.ticker} purchases
    </h2>
    {#if data.purchases.length === 0}
      <p class="text-sm text-muted-foreground">
        You haven't bought any {data.ticker} yet.
        <a
          href="/purchases/new?ticker={encodeURIComponent(data.ticker)}"
          class="underline underline-offset-4"
        >
          Add a purchase
        </a>
        or
        <a
          href="/purchases/new?ticker={encodeURIComponent(
            data.ticker,
          )}&wishlist"
          class="underline underline-offset-4"
        >
          a wishlist trade
        </a>
      </p>
    {:else}
      <PurchasesTable
        id="holding-purchases"
        purchases={data.purchases}
        colors={data.colors}
        {prices}
        filterable={false}
        linkTickers={false}
        delay={purchasesDelay}
      />
    {/if}
  </section>

  {#if data.wishlist.length > 0}
    <section aria-labelledby="wishlist-heading" class="flex flex-col gap-4">
      <div>
        <h2 id="wishlist-heading" class="text-lg font-semibold">
          Your {data.ticker} wishlist
        </h2>
        <p class="text-sm text-muted-foreground">
          Pretend trades. They're left out of the totals and chart above.
        </p>
      </div>
      <PurchasesTable
        id="holding-wishlist"
        purchases={data.wishlist}
        colors={data.colors}
        {prices}
        filterable={false}
        linkTickers={false}
        wishlist
        delay={wishlistDelay}
      />
    </section>
  {/if}
</div>
