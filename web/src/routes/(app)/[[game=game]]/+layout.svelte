<script lang="ts">
  import type { LayoutProps } from "./$types";
  import { games } from "#lib/game.ts";
  import AppShell from "#lib/components/AppShell.svelte";

  let { children, data }: LayoutProps = $props();
</script>

{#key data.game}
  <AppShell game={games[data.game]}>
    {@render children()}
  </AppShell>
{/key}
