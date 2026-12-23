<script lang="ts">
  let {
    x,
    y,
    title,
    items,
    close,
  }: {
    x: number;
    y: number;
    title: string;
    items: { label: string; run: () => unknown; disabled?: boolean }[];
    close: () => void;
  } = $props();
  let panel: HTMLDivElement;
</script>

<svelte:window
  onpointerdown={(e) => {
    if (!panel.contains(e.target as Node)) close();
  }}
  onkeydown={(e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }}
  onblur={close}
/>
<div
  bind:this={panel}
  class="projectMenu"
  role="group"
  aria-label="Project actions"
  style:left={Math.max(4, Math.min(x, window.innerWidth - 216)) + "px"}
  style:top={Math.max(
    4,
    Math.min(y, window.innerHeight - 54 - 36 * items.length),
  ) + "px"}
>
  <strong>{title}</strong>
  {#each items as action}
    <button
      disabled={action.disabled}
      onclick={() => {
        close();
        action.run();
      }}
    >
      {action.label}
    </button>
  {/each}
</div>

<style>
  .projectMenu {
    position: fixed;
    z-index: 1100;
    display: grid;
    background: #23262f;
    border: 1px solid #414956;
    border-radius: 8px;
    padding: 6px;
    box-shadow: 0 8px 26px #0006;
    width: 210px;
    max-height: 90vh;
    overflow: auto;
  }
  .projectMenu strong {
    margin: 0;
    padding: 6px;
    font-size: 12px;
    letter-spacing: 0;
    color: var(--dim);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .projectMenu button {
    justify-content: flex-start;
    padding: 8px;
    font-size: 13px;
  }
  .projectMenu button:hover:not(:disabled) {
    background: #28514e;
  }
</style>
