import { error } from "@sveltejs/kit";
import { and, eq } from "drizzle-orm";
import * as v from "valibot";
import { db } from "#lib/server/db/index.js";
import { tableSort } from "#lib/server/db/schema.js";
import { SORT_COLUMNS, SORT_DIRECTIONS, TABLE_IDS } from "#lib/table-sort.js";
import { command, getRequestEvent } from "$app/server";

/** Saves how the user sorted a table; a null sort puts it back to default. */
export const setTableSort = command(
  v.object({
    tableId: v.picklist(TABLE_IDS),
    sort: v.nullable(
      v.object({
        column: v.picklist(SORT_COLUMNS),
        direction: v.picklist(SORT_DIRECTIONS),
      }),
    ),
  }),
  async ({ tableId, sort }) => {
    const { locals } = getRequestEvent();
    if (!locals.auth) error(401, "You need to be signed in");
    const userId = locals.auth.user.id;

    if (!sort) {
      await db
        .delete(tableSort)
        .where(
          and(eq(tableSort.userId, userId), eq(tableSort.tableId, tableId)),
        );
      return;
    }

    const values = { ...sort, updatedAt: new Date() };
    await db
      .insert(tableSort)
      .values({ ...values, userId, tableId })
      .onConflictDoUpdate({
        target: [tableSort.userId, tableSort.tableId],
        set: values,
      });
  },
);
