<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { X, TriangleAlert, Grid2X2 } from "lucide-svelte";
  let {
    title,
    action,
    cancel,
    accept,
    children,
    extra,
    danger = false,
    busy = false,
    disabled = false,
  }: {
    title: string;
    action: string;
    cancel: () => void;
    accept: () => void;
    children: Snippet;
    extra?: Snippet;
    danger?: boolean;
    busy?: boolean;
    disabled?: boolean;
  } = $props();
  let panel: HTMLDialogElement, back: HTMLButtonElement;
  const id = $props.id();
  onMount(() => {
    panel.showModal();
    if (danger) back.focus();
    else panel.querySelector("input")?.focus();
    return () => panel.close();
  });
</script>

<dialog
  bind:this={panel}
  aria-labelledby={id}
  aria-describedby={id + "-body"}
  oncancel={(e) => {
    e.preventDefault();
    if (!busy) cancel();
  }}
>
  <div class="heading">
    <div class={["badge", { danger }]}>
      {#if danger}<TriangleAlert />{:else}<Grid2X2 />{/if}
    </div>
    <h2 {id}>{title}</h2>
    <button title="Close" aria-label="Close" disabled={busy} onclick={cancel}>
      <X />
    </button>
  </div>
  <div class="body" id={id + "-body"}>{@render children()}</div>
  <div class="actions">
    {@render extra?.()}<b></b>
    <button class="cancel" bind:this={back} disabled={busy} onclick={cancel}>
      Cancel
    </button>
    <button
      class={["primary", { danger }]}
      disabled={busy || disabled}
      onclick={accept}
    >
      {action}
    </button>
  </div>
</dialog>

<style>
  dialog {
    width: min(430px, 92vw);
    max-height: 90vh;
    padding: 0;
    background: #20232c;
    border: 1px solid #434858;
    border-radius: 13px;
    color: var(--text);
    box-shadow: 0 24px 80px #0009;
  }
  dialog::backdrop {
    background: #080b14a8;
    backdrop-filter: blur(3px);
  }
  .heading,
  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 18px 20px;
  }
  h2 {
    font-size: 16px;
    margin: 0;
    flex: 1;
    font-weight: 600;
  }
  .badge {
    display: grid;
    place-items: center;
    background: var(--sel);
    color: var(--mint);
    width: 32px;
    height: 32px;
    border-radius: 9px;
  }
  .badge.danger {
    color: #ffb474;
    background: #493432;
  }
  .body {
    padding: 0 22px 18px;
    color: #c5cbd9;
    font-size: 14px;
    line-height: 1.55;
    overflow-wrap: anywhere;
  }
  .body :global(p) {
    margin: 7px 0 0;
    font-size: 13px;
    color: var(--dim);
  }
  .actions {
    padding: 14px 20px;
    background: #1b1e26;
    border-top: 1px solid var(--line);
  }
  .actions button {
    padding: 8px 14px;
    font-weight: 600;
  }
  .cancel {
    background: #303540;
    color: var(--text);
  }
  .primary {
    background: var(--mint);
    color: #102720;
  }
  .primary.danger {
    background: #ff8586;
    color: #300f18;
  }
  .primary:hover:not(:disabled) {
    filter: brightness(1.12);
  }
</style>
