<script lang="ts">
  import { getGame, timeSettings } from "#lib/game.ts";
  import { BellIcon } from "@lucide/svelte";
  import { sortEnergyButtons } from "#lib/db/energy.ts";
  import { getDigit, onHotkey } from "#lib/utils/hotkeys.svelte.ts";
  import { formatClockTime, formatShortDuration, getDisplayTime, getEstimate } from "#lib/utils/time.ts";
  import { config } from "#lib/session.svelte.ts";
  import { clock } from "#lib/clock.svelte.ts";
  import { locale } from "#lib/i18n.svelte.ts";
  import { m } from "#lib/paraglide/messages.js";
  import Widget from "./Widget.svelte";
  import HoverReveal from "./HoverReveal.svelte";
  import EnergyButton from "./EnergyButton.svelte";
  import Panel from "../Panel.svelte";
  import AutoSizeInput from "../AutoSizeInput.svelte";

  const game = getGame();

  const energyAt = (ms: number) => game.energy.at(config[game.key], ms);

  // updated every second, so that energy reaches a value when it's due (e.g. when the Discord notification is sent)
  const time = $derived(getDisplayTime(clock.now, timeSettings(game, config), game.zones));
  const current = $derived(energyAt(clock.now));

  // from lowest to highest, even if saved in another order. Buttons that would go below 0 or above the maximum are left out
  const buttons = $derived(
    sortEnergyButtons(config[game.buttons]).filter((delta) => game.energy.add(current, delta) !== undefined),
  );

  // 1-9 subtract 10-90 energy, and add it while holding shift, whichever buttons there are.
  // They only work while the energy calculator is open, so that energy doesn't change without the user seeing it
  onHotkey(
    (e) => getDigit(e) !== undefined,
    (e) => {
      const amount = getDigit(e)! * 10;
      changeEnergy(e.shiftKey ? amount : -amount);
    },
    () => game.key === "vitality" || !config.hiddenWidgets[game.key],
  );

  // e.g. "1h 20m (4:05 PM)"
  function estimateTime(value: number) {
    const estimate = getEstimate(time, game.energy.timeAt(config[game.key], value));
    const duration = formatShortDuration(locale.current, estimate.duration, ["hour", "minute"]);
    return `${duration} (${formatClockTime(estimate.time, { locale: locale.current, hour12: locale.hour12 })})`;
  }

  /** When energy will cover each additional run, up to the cap. */
  const estimates = $derived.by(() => {
    const result: { duration: string; value: number }[] = [];

    for (let value = game.estimateStep; value <= game.energy.cap; value += game.estimateStep) {
      if (value > current) {
        result.push({ duration: estimateTime(value), value });
      }
    }

    return result;
  });

  /** Adds energy (or subtracts it, if `delta` is negative), unless that would go below 0 or above the maximum. */
  function changeEnergy(delta: number) {
    const now = Date.now();
    const value = game.energy.add(energyAt(now), delta);

    if (value !== undefined) {
      config[game.key] = { value, time: now };
    }
  }
</script>

{#snippet calculator()}
  <Panel>
    <!--
      phones: the icon and buttons share the first row, and the counter gets a row of its own below them.
      wider screens: everything is on one row; wrap-reverse makes the buttons wrap above the counter if they don't fit
    -->
    <div class="flex flex-wrap items-center gap-2 sm:flex-wrap-reverse">
      <img alt={game.label()} src={game.icon} class={["size-10", game.id === "genshin" && "scale-140"]} />

      <div class="order-1 flex w-full items-center gap-2 sm:order-none sm:w-auto">
        <AutoSizeInput
          min={0}
          max={game.energy.max}
          class="text-xl font-bold"
          aria-label={game.label()}
          value={game.energy.round(current)}
          onvalue={(value) => (config[game.key] = { value: game.energy.round(value || 0), time: Date.now() })}
        />

        <div class="shrink-0 text-sm text-gray-500">/ {game.energy.cap}</div>
      </div>

      <div class="ms-auto">
        <HoverReveal>
          <!-- attached buttons: inner corners are square, and borders overlap -->
          <div
            class="inline-flex items-center [&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:-me-px [&>*:not(:last-child)]:rounded-e-none"
          >
            {#each buttons as delta (delta)}
              <EnergyButton {delta} onclick={() => changeEnergy(delta)} />
            {/each}
          </div>
        </HoverReveal>
      </div>
    </div>

    <!-- indented to line up with the counter, which is only next to the icon on wider screens -->
    <div
      class="flex flex-col text-sm text-gray-500 sm:ps-12 [&>*+*]:mt-2 [&>*+*]:border-t [&>*+*]:border-border [&>*+*]:pt-2"
    >
      {#if current >= game.energy.cap}
        <span class="self-start bg-highlight">{game.full()}</span>
      {:else}
        <div>
          {#each estimates as { duration, value }, i (i)}
            <div>{m.value_in_duration({ value, duration })}</div>
          {/each}
        </div>
      {/if}

      {#if config[game.notifyEnabled] && config[game.mark] !== game.energy.cap && current < config[game.mark]}
        <div class="flex items-center gap-1 sm:-ms-4">
          <BellIcon size="0.75em" />

          <a href="/{game.id}/home/notifications" class="link">
            {m.value_in_duration({ value: config[game.mark], duration: estimateTime(config[game.mark]) })}
          </a>
        </div>
      {/if}
    </div>
  </Panel>
{/snippet}

{#if game.key === "vitality"}
  <section>
    <h2 class="font-heading text-xl font-bold">{game.heading()}</h2>
    <div class="group mt-4">
      {@render calculator()}
    </div>
  </section>
{:else}
  <Widget type={game.key} heading={game.heading()}>
    {@render calculator()}
  </Widget>
{/if}
