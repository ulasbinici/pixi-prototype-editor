<script lang="ts">
  let {
    label,
    children,
    action,
  }: {
    label: string;
    children: import("svelte").Snippet;
    action?: import("svelte").Snippet;
  } = $props();
</script>

<div class="propfield">
  {@render action?.()}<label><span>{label}</span>{@render children()}</label>
</div>

<style>
  span {
    padding-right: 22px;
    white-space: normal;
    line-height: 14px;
  }
  label :global(input) {
    grid-column: 2/-1;
  }
</style>
