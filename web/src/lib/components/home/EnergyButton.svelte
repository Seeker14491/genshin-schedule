<script lang="ts">
  import { getGame, buttonTitle } from "#lib/game.ts";
  import { formatEnergyButton } from "#lib/db/energy.ts";
  import Button from "../ui/Button.svelte";

  const game = getGame();

  let { delta, onclick }: { delta: number; onclick: () => void } = $props();
</script>

<Button size="compact" palette="muted" title={buttonTitle(game, delta)} {onclick}>
  {formatEnergyButton(delta)}
</Button>
