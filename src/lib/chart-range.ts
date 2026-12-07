/** Windows of price history the holding chart can show, shortest first. */
export const CHART_RANGES = ["hour", "today", "week", "month", "year"] as const;
export type ChartRange = (typeof CHART_RANGES)[number];

export const DEFAULT_CHART_RANGE: ChartRange = "year";

export const CHART_RANGE_LABELS: Record<ChartRange, string> = {
  hour: "1H",
  today: "Today",
  week: "1W",
  month: "1M",
  year: "1Y",
};

/** For screen readers and empty states: "No prices in the last hour". */
export const CHART_RANGE_NAMES: Record<ChartRange, string> = {
  hour: "the last hour",
  today: "today",
  week: "the last week",
  month: "the last month",
  year: "the last year",
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** The longest range's reach, so the server knows how much history to send. */
export const LONGEST_RANGE_MS = 366 * DAY;

export function parseChartRange(value: string | null): ChartRange {
  return CHART_RANGES.find((r) => r === value) ?? DEFAULT_CHART_RANGE;
}

/**
 * When `range` starts, counting back from `now`. "Today" starts at midnight in
 * the runtime's time zone, so call this in the browser for the viewer's day.
 */
export function chartRangeStart(range: ChartRange, now: number): number {
  switch (range) {
    case "hour":
      return now - HOUR;
    case "today":
      return new Date(now).setHours(0, 0, 0, 0);
    case "week":
      return now - 7 * DAY;
    case "month": {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 1);
      return d.getTime();
    }
    case "year": {
      const d = new Date(now);
      d.setFullYear(d.getFullYear() - 1);
      return d.getTime();
    }
  }
}

/**
 * At most `max` points, evenly spaced through `points`, always keeping the
 * newest, so a long range doesn't draw thousands of points nobody can see.
 */
export function thin<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points;
  const step = points.length / max;
  const out: T[] = [];
  for (let i = points.length - 1; i >= 0; i -= step)
    out.push(points[Math.floor(i)]);
  return out.toReversed();
}
