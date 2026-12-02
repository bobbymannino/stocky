<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";

  /**
   * Light, decorative snowfall shown only in December. Purely visual: it sits
   * above the page but ignores the pointer and is hidden from screen readers.
   * Skipped entirely for people who prefer reduced motion.
   */

  const FLAKE_COUNT = 40;

  type Flake = {
    left: number; // vw
    size: number; // px
    opacity: number;
    duration: number; // s, top to bottom
    delay: number; // s, negative so the screen starts partly filled
    drift: number; // px, sideways sway
  };

  const random = (min: number, max: number) =>
    min + Math.random() * (max - min);

  // decided on mount, in the visitor's own timezone, so the server render and
  // the first client render agree (both show nothing)
  let flakes = $state<Flake[]>([]);

  onMount(() => {
    if (new Date().getMonth() !== 11) return;

    flakes = Array.from({ length: FLAKE_COUNT }, () => {
      const duration = random(10, 20);
      return {
        left: random(0, 100),
        size: random(2, 5),
        opacity: random(0.4, 0.9),
        duration,
        delay: -random(0, duration),
        drift: random(-40, 40),
      };
    });
  });
</script>

{#if flakes.length && !prefersReducedMotion.current}
  <div
    aria-hidden="true"
    class="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
  >
    {#each flakes as flake, i (i)}
      <span
        class="flake"
        style:left="{flake.left}vw"
        style:width="{flake.size}px"
        style:height="{flake.size}px"
        style:opacity={flake.opacity}
        style:animation-duration="{flake.duration}s"
        style:animation-delay="{flake.delay}s"
        style:--drift="{flake.drift}px"
      ></span>
    {/each}
  </div>
{/if}

<style>
  .flake {
    position: absolute;
    top: -10px;
    border-radius: 9999px;
    /* soft grey on light backgrounds, near-white on dark */
    background: light-dark(var(--color-ctp-overlay0), var(--color-ctp-text));
    animation-name: fall;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
    will-change: transform;
  }

  @keyframes fall {
    0% {
      transform: translate3d(0, 0, 0);
    }
    50% {
      transform: translate3d(var(--drift), 50vh, 0);
    }
    100% {
      transform: translate3d(0, calc(100vh + 20px), 0);
    }
  }
</style>
