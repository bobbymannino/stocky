<!--
  A garland of tinsel draped in swags across the top of the screen, with a
  bauble hanging from each hook; the root layout shows it in December unless
  the user has turned decorations off. Purely visual: it ignores the pointer
  and is hidden from screen readers. Coloured from the theme's red, green and
  gold; the twinkle and sway are still for people who prefer reduced
  motion.
-->
<script lang="ts">
  const uid = $props.id();

  const HEIGHT = 46; // px, tall enough for the deepest swag and baubles
  const TOP = 3; // px, where the garland is hooked
  const SAG = 20; // px, how far each swag droops below its hooks
  const SWAG_WIDTH = 190; // px, roughly; swags stretch to fill the width

  // swags alternate red and green; baubles cycle through these
  const SWAG_COLOURS = ["red", "green"] as const;
  const BAUBLE_COLOURS = ["red", "yellow", "blue", "green", "mauve"] as const;

  let width = $state(0);

  const count = $derived(Math.max(2, Math.round(width / SWAG_WIDTH)));
  const span = $derived(width / count);

  /** point on swag `i` at `t` (0 = left hook, 1 = right hook) */
  function along(i: number, t: number) {
    const x = i * span + t * span;
    // quadratic with its control point at twice the sag: the middle droops SAG
    const y = TOP + 2 * (1 - t) * t * 2 * SAG;
    return { x, y };
  }

  const swags = $derived(
    Array.from({ length: count }, (_, i) => {
      const x0 = i * span;
      // a gentle tilt per swag so the garland doesn't look machine-made
      const sag = SAG * 2 + ((i * 7) % 3) * 2 - 2;
      return {
        d: `M ${x0} ${TOP} Q ${x0 + span / 2} ${TOP + sag} ${x0 + span} ${TOP}`,
        colour: SWAG_COLOURS[i % SWAG_COLOURS.length],
      };
    }),
  );

  // one hook between each pair of swags; fixed pseudo-random lengths so the
  // server and client render agree
  const baubles = $derived(
    Array.from({ length: count - 1 }, (_, i) => ({
      x: (i + 1) * span,
      drop: 8 + ((i * 5) % 4) * 3, // px of string
      r: 5.5 + ((i * 3) % 2), // px
      colour: BAUBLE_COLOURS[i % BAUBLE_COLOURS.length],
      delay: -((i * 1.3) % 4), // s, so they don't sway in step
    })),
  );

  // a couple of twinkles on each swag
  const sparkles = $derived(
    swags.flatMap((_, i) =>
      [0.28 + ((i * 3) % 5) * 0.04, 0.64 + ((i * 7) % 5) * 0.04].map((t, j) =>
        Object.assign(along(i, t), {
          size: 3 + ((i + j) % 3),
          delay: -(((i * 2 + j) * 0.7) % 3),
        }),
      ),
    ),
  );
</script>

<div
  aria-hidden="true"
  class="tinsel"
  style:height="{HEIGHT}px"
  bind:clientWidth={width}
>
  {#if width}
    <svg {width} height={HEIGHT} viewBox="0 0 {width} {HEIGHT}">
      <defs>
        {#each SWAG_COLOURS as c (c)}
          <!-- lit from above: bright on top, deep underneath -->
          <linearGradient id="{uid}-{c}" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0"
              style:stop-color="color-mix(in oklab, var(--color-ctp-{c}), white
              35%)"
            />
            <stop offset="0.5" style:stop-color="var(--color-ctp-{c})" />
            <stop
              offset="1"
              style:stop-color="color-mix(in oklab, var(--color-ctp-{c}), black
              40%)"
            />
          </linearGradient>
        {/each}

        {#each BAUBLE_COLOURS as c (c)}
          <radialGradient id="{uid}-ball-{c}" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stop-color="white" stop-opacity="0.95" />
            <stop
              offset="0.25"
              style:stop-color="color-mix(in oklab, var(--color-ctp-{c}), white
              20%)"
            />
            <stop offset="0.7" style:stop-color="var(--color-ctp-{c})" />
            <stop
              offset="1"
              style:stop-color="color-mix(in oklab, var(--color-ctp-{c}), black
              45%)"
            />
          </radialGradient>
        {/each}

        <linearGradient id="{uid}-cap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#8a6a1f" />
          <stop offset="0.45" stop-color="#f5dc8a" />
          <stop offset="1" stop-color="#7a5c18" />
        </linearGradient>

        <filter id="{uid}-shadow" x="-5%" y="-50%" width="110%" height="200%">
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="1.5"
            flood-color="black"
            flood-opacity="0.3"
          />
        </filter>
      </defs>

      <g filter="url(#{uid}-shadow)">
        {#each swags as swag, i (i)}
          <!-- fluffy outer fringe: thin bristles at right angles to the strand -->
          <path
            d={swag.d}
            class="bristles"
            stroke="url(#{uid}-{swag.colour})"
            stroke-width="17"
            stroke-dasharray="0.9 1.7"
            opacity="0.55"
          />
          <!-- dense core -->
          <path
            d={swag.d}
            class="bristles"
            stroke="url(#{uid}-{swag.colour})"
            stroke-width="12"
            stroke-dasharray="1.1 0.9"
            stroke-dashoffset="0.6"
          />
          <!-- gold threads woven through -->
          <path
            d={swag.d}
            class="bristles gold"
            stroke-width="14"
            stroke-dasharray="0.7 3.3"
            stroke-dashoffset="1.4"
          />
        {/each}
      </g>

      {#each baubles as b, i (i)}
        <g
          class="bauble"
          style:transform-origin="{b.x}px {TOP}px"
          style:animation-delay="{b.delay}s"
        >
          <line x1={b.x} y1={TOP} x2={b.x} y2={TOP + b.drop} class="string" />
          <rect
            x={b.x - 2.5}
            y={TOP + b.drop - 0.5}
            width="5"
            height="3"
            rx="0.8"
            fill="url(#{uid}-cap)"
          />
          <circle
            cx={b.x}
            cy={TOP + b.drop + 2 + b.r}
            r={b.r}
            fill="url(#{uid}-ball-{b.colour})"
          />
        </g>
      {/each}

      {#each sparkles as s, i (i)}
        <path
          class="sparkle"
          style:transform-origin="{s.x}px {s.y}px"
          style:animation-delay="{s.delay}s"
          d="M {s.x} {s.y - s.size} Q {s.x} {s.y} {s.x +
            s.size} {s.y} Q {s.x} {s.y} {s.x} {s.y +
            s.size} Q {s.x} {s.y} {s.x -
            s.size} {s.y} Q {s.x} {s.y} {s.x} {s.y - s.size} Z"
        />
      {/each}
    </svg>
  {/if}
</div>

<style>
  .tinsel {
    position: fixed;
    inset-inline: 0;
    top: 0;
    z-index: 50;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
  }

  svg {
    display: block;
    overflow: visible;
  }

  .bristles {
    fill: none;
    stroke-linecap: butt;
  }

  .gold {
    stroke: var(--color-ctp-yellow);
  }

  .string {
    stroke: color-mix(in oklab, var(--color-ctp-yellow), black 25%);
    stroke-width: 0.8;
  }

  .sparkle {
    fill: white;
    opacity: 0;
    filter: drop-shadow(0 0 1.5px white);
  }

  @media (prefers-reduced-motion: no-preference) {
    .bauble {
      animation: sway 4s ease-in-out infinite alternate;
    }

    .sparkle {
      animation: twinkle 3s ease-in-out infinite;
    }
  }

  @keyframes sway {
    from {
      transform: rotate(-4deg);
    }
    to {
      transform: rotate(4deg);
    }
  }

  @keyframes twinkle {
    0%,
    60%,
    100% {
      opacity: 0;
      transform: scale(0.3) rotate(0deg);
    }
    75% {
      opacity: 1;
      transform: scale(1) rotate(45deg);
    }
  }
</style>
