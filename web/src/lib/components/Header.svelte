<script lang="ts">
  import { games, getGame } from "#lib/game.ts";
  import { page } from "$app/state";
  import { LandmarkIcon, BellIcon, SettingsIcon } from "@lucide/svelte";
  import { PaimonIcon } from "#lib/assets/index.ts";
  import { m } from "#lib/paraglide/messages.js";
  import Tooltip from "./ui/Tooltip.svelte";

  const game = getGame();
</script>

<nav class="flex flex-wrap items-center gap-2 p-4">
  <a href="/{game.id}/home" class="link shrink-0 font-heading font-bold">
    <span class="flex items-center gap-2">
      {#if game.id === "genshin"}
        <img alt="" src={PaimonIcon} class="size-6 rounded-md" />
      {:else}
        <LandmarkIcon size={24} strokeWidth={1.5} />
      {/if}
      <span class="text-lg">{game.title()}</span>
    </span>
  </a>

  <div class="flex-1"></div>

  {#if page.url.pathname === `/${game.id}/home`}
    <a
      href="/{game.other}/home"
      class="me-2 link text-sm [--link-color:var(--color-fg-muted)] max-sm:order-last max-sm:w-full"
    >
      {games[game.other].name}
    </a>
  {/if}

  <div class="flex items-center gap-4">
    <Tooltip content={m.notifications()}>
      <a href="/{game.id}/home/notifications" class="link" aria-label={m.notifications()}><BellIcon size="1em" /></a>
    </Tooltip>

    <Tooltip content={m.settings()}>
      <a href="/{game.id}/settings" class="link" aria-label={m.settings()}><SettingsIcon size="1em" /></a>
    </Tooltip>
  </div>
</nav>
