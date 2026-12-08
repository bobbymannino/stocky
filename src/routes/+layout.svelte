<script lang="ts">
  import "./layout.css";
  import { onMount } from "svelte";
  import { MetaTags, deepMerge } from "svelte-meta-tags";
  import SiteFooter from "#lib/components/site-footer.svelte";
  import Snowfall from "#lib/components/snowfall.svelte";
  import Tinsel from "#lib/components/tinsel.svelte";
  import {
    DEFAULT_PREFERENCES,
    showXmasDecorations,
    type XmasDecorations,
  } from "#lib/preferences.js";
  import { page } from "$app/state";
  import type { LayoutProps } from "./$types";

  let { data, children }: LayoutProps = $props();

  let metaTags = $derived(
    deepMerge(
      data.baseMetaTags,
      // error pages have no page data of their own, so name them here
      page.error
        ? {
            title: page.status === 404 ? "Page not found" : "Error",
            robots: "noindex",
          }
        : page.data.pageMetaTags,
    ),
  );

  // signed-in pages carry the user's setting; anywhere else gets the default
  let xmasSetting = $derived<XmasDecorations>(
    page.data.preferences?.xmasDecorations ??
      DEFAULT_PREFERENCES.xmasDecorations,
  );

  // decided once mounted, in the visitor's own timezone, so the server render
  // and the first client render agree (both show nothing)
  let mounted = $state(false);
  onMount(() => (mounted = true));
  let festive = $derived(mounted && showXmasDecorations(xmasSetting));
</script>

<MetaTags {...metaTags} />

{#if festive}
  <Snowfall />
  <Tinsel />
{/if}

<div class="flex min-h-svh flex-col">
  <main class="flex flex-1 flex-col">
    {@render children()}
  </main>
  <SiteFooter nodeEnv={data.nodeEnv} />
</div>
