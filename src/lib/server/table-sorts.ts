import { eq } from "drizzle-orm";
import { db } from "#lib/server/db/index.js";
import { tableSort } from "#lib/server/db/schema.js";
import type { TableSorts } from "#lib/table-sort.js";

/** How the user has sorted each table; tables they haven't sorted are left out. */
export async function loadTableSorts(userId: string): Promise<TableSorts> {
  const rows = await db
    .select({
      tableId: tableSort.tableId,
      column: tableSort.column,
      direction: tableSort.direction,
    })
    .from(tableSort)
    .where(eq(tableSort.userId, userId));
  return Object.fromEntries(
    rows.map((r) => [r.tableId, { column: r.column, direction: r.direction }]),
  );
}
