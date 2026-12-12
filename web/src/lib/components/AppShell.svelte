<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import { type Game, games, setGame } from "#lib/game.ts";
  import Header from "./Header.svelte";
  import Footer from "./Footer.svelte";
  import Background from "./Background.svelte";
  import ShortcutHelp from "./ShortcutHelp.svelte";

  let {
    header = true,
    game = games.genshin,
    children,
  }: { header?: boolean; game?: Game; children: Snippet } = $props();
  // The layout creates a new shell when the game changes.
  setGame(untrack(() => game));

  let shortcuts = $state(false);
</script>

<!-- page layout with header, footer and background -->
<ShortcutHelp bind:open={shortcuts} />
{#if game.id === "genshin"}<Background />{/if}

<div class="mx-auto flex min-h-screen max-w-[1200px] flex-col">
  {#if header}
    <Header />
  {/if}

  <main class="flex flex-col p-4">
    {@render children()}
  </main>

  <div class="flex-1"></div>

  <Footer showShortcuts={() => (shortcuts = true)} />
</div>
