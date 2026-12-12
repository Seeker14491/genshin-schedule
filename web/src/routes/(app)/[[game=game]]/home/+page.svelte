<script lang="ts">
  import { getGame } from "#lib/game.ts";
  import Clock from "#lib/components/home/Clock.svelte";
  import Energy from "#lib/components/home/Energy.svelte";
  import RealmCurrency from "#lib/components/home/RealmCurrency.svelte";
  const game = getGame();
</script>

<svelte:head>
  <title>{game.title()}</title>
</svelte:head>

<div class="flex flex-col gap-16">
  <Clock />
  <Energy />
  {#if game.id === "genshin"}<RealmCurrency />{/if}
</div>
