<script lang="ts">
  import { onMount } from "svelte";

  /**
   * Strands of tinsel along the top and bottom of the screen, shown only in
   * December like the snowfall. Purely visual: it ignores the pointer and is
   * hidden from screen readers. Coloured from the theme's red, gold and green,
   * and its shimmer is still for people who prefer reduced motion.
   */

  // decided on mount, in the visitor's own timezone, so the server render and
  // the first client render agree (both show nothing)
  let show = $state(false);

  onMount(() => {
    show = new Date().getMonth() === 11;
  });
</script>

{#if show}
  <div aria-hidden="true" class="tinsel top"></div>
  <div aria-hidden="true" class="tinsel bottom"></div>
{/if}

<style>
  .tinsel {
    /* twisted strand: diagonal bands of red, gold and green */
    --strand: repeating-linear-gradient(
      115deg,
      var(--color-ctp-red) 0 5px,
      var(--color-ctp-yellow) 5px 7px,
      var(--color-ctp-green) 7px 12px,
      var(--color-ctp-yellow) 12px 14px
    );

    position: fixed;
    inset-inline: 0;
    z-index: 50;
    height: 6px;
    pointer-events: none;
    user-select: none;
    background:
      /* glints that catch the light */
      radial-gradient(circle, rgb(255 255 255 / 0.85) 0 1px, transparent 1.6px)
        0 0 / 11px 6px,
      var(--strand);
    filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.3));
  }

  /* fringe of strands hanging off the edge */
  .tinsel::after {
    content: "";
    position: absolute;
    inset-inline: 0;
    top: 100%;
    height: 5px;
    background: var(--strand);
    mask: conic-gradient(from -30deg at bottom, #000 60deg, #0000 0) 0 0 / 6px
      100%;
  }

  .top {
    top: 0;
  }

  /* the same strand, flipped so the fringe points up into the page */
  .bottom {
    bottom: 0;
    transform: scaleY(-1);
  }

  @media (prefers-reduced-motion: no-preference) {
    .tinsel {
      animation: shimmer 4s linear infinite;
    }
  }

  @keyframes shimmer {
    to {
      background-position:
        110px 0,
        0 0;
    }
  }
</style>
