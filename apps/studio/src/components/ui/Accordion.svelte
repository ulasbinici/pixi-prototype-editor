<script lang="ts">
  import type { Snippet } from "svelte";
  import { ChevronRight } from "lucide-svelte";
  let {
    title,
    children,
    expanded = true,
  }: { title: string; children: Snippet; expanded?: boolean } = $props();
</script>

<details open={expanded}>
  <summary><ChevronRight size={14} />{title}</summary>
  <div>{@render children()}</div>
</details>

<style>
  details {
    border-top: 1px solid var(--line);
    margin-top: 10px;
  }
  summary {
    display: flex;
    gap: 7px;
    align-items: center;
    min-height: 35px;
    font-weight: 600;
    font-size: 13px;
    list-style: none;
    cursor: pointer;
    user-select: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary :global(svg) {
    color: var(--dim);
    width: 14px;
    height: 14px;
  }
  details[open] > summary :global(svg) {
    transform: rotate(90deg);
  }
  summary:hover,
  summary:focus-visible {
    color: var(--mint);
  }
  summary:focus-visible {
    outline: 1px solid var(--mint);
  }
  div {
    min-width: 0;
    padding: 1px 0;
  }
</style>
