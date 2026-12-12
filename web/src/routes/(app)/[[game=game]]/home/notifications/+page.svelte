<script lang="ts">
  import { getGame } from "#lib/game.ts";
  import NotificationSetup from "#lib/components/notifications/NotificationSetup.svelte";
  import { m } from "#lib/paraglide/messages.js";
  const game = getGame();
</script>

<svelte:head>
  <title>{m.notifications()} · {game.title()}</title>
</svelte:head>

<NotificationSetup />
