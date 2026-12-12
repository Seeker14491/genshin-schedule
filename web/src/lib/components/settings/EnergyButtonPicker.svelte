<script lang="ts">
  import { getGame, buttonTitle } from "#lib/game.ts";
  import { formatEnergyButton, EnergyButtonValues, sortEnergyButtons } from "#lib/db/energy.ts";
  import { config } from "#lib/session.svelte.ts";

  const game = getGame();

  const selected = $derived(new Set(config[game.buttons]));

  // earlier versions of the site allowed other values. They're shown after the others, and disappear when turned off
  const others = $derived(
    sortEnergyButtons(config[game.buttons].filter((value) => !EnergyButtonValues.includes(value))),
  );

  // saved from lowest to highest, the order they're shown in
  function toggle(value: number) {
    config[game.buttons] = sortEnergyButtons(
      selected.has(value) ? config[game.buttons].filter((v) => v !== value) : [...config[game.buttons], value],
    );
  }
</script>

<!-- toggles for the energy calculator buttons. With 9 columns, subtracting and adding are a row each -->
<div class="grid max-w-xs grid-cols-9 gap-1">
  {#each [...EnergyButtonValues, ...others] as value (value)}
    <button
      type="button"
      class={[
        "h-9 min-w-0 cursor-pointer rounded-sm border text-style-sm font-medium focus-ring outline-0 transition-colors duration-200 select-none",
        selected.has(value)
          ? "border-blue-solid bg-blue-solid text-white [--focus-ring-color:var(--color-blue-focus-ring)] hover:bg-blue-solid/90"
          : "border-border text-fg-muted hover:bg-gray-subtle",
      ]}
      aria-pressed={selected.has(value)}
      title={buttonTitle(game, value)}
      onclick={() => toggle(value)}
    >
      {formatEnergyButton(value)}
    </button>
  {/each}
</div>
