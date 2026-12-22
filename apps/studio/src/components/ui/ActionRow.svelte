<script lang="ts">
  let { children }: { children: import("svelte").Snippet } = $props();
</script>

<div>{@render children()}</div>

<style>
  div {
    display: grid;
    gap: 6px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @container (min-width:278px) {
    div {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
</style>
