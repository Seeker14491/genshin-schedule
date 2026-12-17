<script lang="ts">
  import "../app.css";
  import { page } from "$app/state";
  import { onMount, type Snippet } from "svelte";
  import { dev } from "$app/env";
  import { games } from "#lib/game.ts";
  import { config } from "#lib/session.svelte.ts";
  import { locale } from "#lib/i18n.svelte.ts";
  import { applyTheme } from "#lib/theme.ts";
  import LoadingBar from "#lib/components/ui/LoadingBar.svelte";
  import Toaster from "#lib/components/ui/Toaster.svelte";

  let { children }: { children: Snippet } = $props();
  const silverPalace = $derived(page.params.game === "silver-palace");

  $effect(() => applyTheme(config.theme));
  $effect(() => {
    document.documentElement.classList.toggle("silver-palace", silverPalace);
  });

  $effect(() => {
    document.documentElement.lang = locale.current;
  });

  onMount(() => {
    // the app has loaded, including the user's data
    document.getElementById("boot-progress")?.remove();

    // makes the site installable as an app on older browsers
    navigator.serviceWorker?.register("/sw.js").catch(() => {});

    if (!dev) {
      const script = document.createElement("script");
      script.src = "https://bing.seekr.pw/chilling.js";
      script.dataset.websiteId = "c976809c-8201-40e1-bed0-238345a7635f";
      script.defer = true;
      document.head.append(script);
    }
  });
</script>

<svelte:head>
  {#if silverPalace}
    <link rel="icon" type="image/png" sizes="192x192" href={games["silver-palace"].icon} />
    <link rel="apple-touch-icon" sizes="192x192" href={games["silver-palace"].icon} />
  {:else}
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
    <link rel="mask-icon" href="/safari-pinned-tab.svg" color="#5bbad5" />
  {/if}
</svelte:head>

<LoadingBar />
<Toaster />
{@render children()}
