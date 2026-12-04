/**
 * Every table whose sort is remembered. The same table on different pages
 * gets its own id, so each keeps its own order.
 */
export const TABLE_IDS = [
  "home-purchases",
  "home-wishlist",
  "purchases",
  "purchases-wishlist",
  "holding-purchases",
  "holding-wishlist",
] as const;
export type TableId = (typeof TABLE_IDS)[number];

/** Columns of the purchases table that can be sorted by. */
export const SORT_COLUMNS = [
  "ticker",
  "boughtAt",
  "currentPrice",
  "price",
  "shares",
  "totalIncTax",
  "gain",
  "currentValue",
] as const;
export type SortColumn = (typeof SORT_COLUMNS)[number];

export const SORT_DIRECTIONS = ["asc", "desc"] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

export type TableSort = { column: SortColumn; direction: SortDirection };

/** Saved sorts by table; a table missing here is in its default order. */
export type TableSorts = Partial<Record<TableId, TableSort>>;

/** How a table is sorted until the user picks something else: newest first. */
export const DEFAULT_SORT: TableSort = {
  column: "boughtAt",
  direction: "desc",
};

/**
 * Clicking a header: ascending, then descending, then back to the default.
 * The default's own column just toggles. Returns undefined for the default,
 * so it's never saved.
 */
export function nextSort(
  current: TableSort | undefined,
  column: SortColumn,
): TableSort | undefined {
  const shown = current ?? DEFAULT_SORT;
  let next: TableSort | undefined;
  if (shown.column !== column) next = { column, direction: "asc" };
  else if (shown.direction === "asc") next = { column, direction: "desc" };
  else if (column === DEFAULT_SORT.column) next = { column, direction: "asc" };
  return withoutDefault(next);
}

/** The sort to save: undefined when it's the default, which is never saved. */
export function withoutDefault(sort: TableSort | undefined) {
  return sort?.column === DEFAULT_SORT.column &&
    sort.direction === DEFAULT_SORT.direction
    ? undefined
    : sort;
}

/** Names for each column and its two directions, for a sort picker. */
const SORT_LABELS: Record<SortColumn, [string, string, string]> = {
  ticker: ["Ticker", "A–Z", "Z–A"],
  boughtAt: ["Bought", "oldest first", "newest first"],
  currentPrice: ["Current price", "low to high", "high to low"],
  price: ["Price", "low to high", "high to low"],
  shares: ["Shares", "fewest first", "most first"],
  totalIncTax: ["Total (inc. tax)", "low to high", "high to low"],
  gain: ["Gain / loss", "low to high", "high to low"],
  currentValue: ["Current value", "low to high", "high to low"],
};

/** Every column in both directions, with a key and a label, for a picker. */
export const SORT_OPTIONS = SORT_COLUMNS.flatMap((column) => {
  const [name, asc, desc] = SORT_LABELS[column];
  return SORT_DIRECTIONS.map((direction) => ({
    key: sortKey({ column, direction }),
    label: `${name}: ${direction === "asc" ? asc : desc}`,
    sort: { column, direction } satisfies TableSort,
  }));
});

/** A sort as one string, e.g. `boughtAt:desc`, for a picker's value. */
export function sortKey(sort: TableSort) {
  return `${sort.column}:${sort.direction}`;
}

/**
 * Sorts `rows` by `sort` without changing the original; with no sort they keep
 * their order, and ties keep it too. Rows without a value (e.g. no current
 * price) always go last.
 */
export function sortRows<T>(
  rows: T[],
  sort: TableSort | undefined,
  value: (row: T, column: SortColumn) => string | number | undefined,
): T[] {
  if (!sort) return rows;
  const sign = sort.direction === "asc" ? 1 : -1;
  return rows.toSorted((a, b) => {
    const x = value(a, sort.column);
    const y = value(b, sort.column);
    if (x === undefined || y === undefined)
      return x === y ? 0 : x === undefined ? 1 : -1;
    if (typeof x === "string" && typeof y === "string")
      return sign * x.localeCompare(y);
    return sign * (Number(x) - Number(y));
  });
}
