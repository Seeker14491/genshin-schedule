<script lang="ts">
  import { getGame } from "#lib/game.ts";
  import Settings from "#lib/components/settings/Settings.svelte";
  import { m } from "#lib/paraglide/messages.js";

  let { data } = $props();
  const game = getGame();
</script>

<svelte:head>
  <title>{m.settings()} · {game.title()}</title>
</svelte:head>

<Settings user={data.user} />
