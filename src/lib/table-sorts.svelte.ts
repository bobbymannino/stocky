import { createContext } from "svelte";
import { setTableSort } from "#lib/remote/table-sorts.remote.js";
import type { TableId, TableSort, TableSorts } from "#lib/table-sort.js";

/**
 * The user's table sorts for this visit. Starts from what the server loaded
 * and changes straight away when the user sorts, while the save happens in
 * the background, so going back to a page shows the sort just picked.
 */
export class TableSortStore {
  // raw, so a stored sort stays the same object and can be compared below
  #sorts: TableSorts = $state.raw({});

  constructor(saved: TableSorts) {
    this.#sorts = saved;
  }

  get(id: TableId): TableSort | undefined {
    return this.#sorts[id];
  }

  /** Shows the new sort now and saves it; on failure the old one comes back. */
  async set(id: TableId, sort: TableSort | undefined) {
    const previous = this.#sorts[id];
    this.#sorts = { ...this.#sorts, [id]: sort };
    try {
      await setTableSort({ tableId: id, sort: sort ?? null });
    } catch {
      // only undo if nothing newer has replaced it meanwhile
      if (this.#sorts[id] === sort)
        this.#sorts = { ...this.#sorts, [id]: previous };
    }
  }
}

// context, not module state: the server renders many users at once
const [getStore, setStore] = createContext<TableSortStore>();

/** Call in a layout so the tables inside it remember the user's sorts. */
export function setTableSorts(store: TableSortStore) {
  setStore(store);
}

/** The user's table sorts, or undefined outside a layout that set them. */
export function useTableSorts(): TableSortStore | undefined {
  try {
    return getStore();
  } catch {
    return undefined;
  }
}
