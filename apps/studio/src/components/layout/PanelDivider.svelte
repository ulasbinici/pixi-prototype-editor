<script lang="ts">
  let {
    edge,
    label,
    value,
    min,
    max,
    resize,
    reset,
  }: {
    edge: "left" | "right" | "bottom";
    label: string;
    value: number;
    min: number;
    max: number;
    resize: (size: number) => void;
    reset: () => void;
  } = $props();
  const vertical = $derived(edge !== "bottom");
  let origin = $state<{ id: number; at: number; size: number }>();
  const direction = $derived(edge === "left" ? 1 : -1);
  function apply(size: number) {
    resize(Math.max(min, Math.min(max, Math.round(size))));
  }
  function start(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
    if (e.button !== 0 || origin) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    origin = {
      id: e.pointerId,
      at: vertical ? e.clientX : e.clientY,
      size: value,
    };
  }
  function move(e: PointerEvent) {
    if (origin?.id === e.pointerId)
      apply(
        origin.size +
          direction * ((vertical ? e.clientX : e.clientY) - origin.at),
      );
  }
  function key(e: KeyboardEvent) {
    const delta = vertical
      ? Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")
      : Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
    if (!delta) return;
    e.preventDefault();
    e.stopPropagation();
    apply(value + direction * delta * (e.shiftKey ? 32 : 8));
  }
</script>

<button
  type="button"
  class={["divider", "edge-" + edge, { dragging: !!origin }]}
  aria-label={"Resize " + label}
  title={label + " · Drag or use arrow keys · Double-click to reset"}
  onpointerdown={start}
  onpointermove={move}
  onlostpointercapture={() => (origin = undefined)}
  onkeydown={key}
  ondblclick={reset}
  onclick={(e) => {
    if (e.detail === 0) reset();
  }}
>
</button>

<style>
  .divider {
    position: relative;
    z-index: 5;
    touch-action: none;
    padding: 0;
    border-radius: 0;
    outline-offset: -2px;
    background: transparent;
    grid-row: 1;
    width: 9px;
    cursor: col-resize;
  }
  .edge-left {
    grid-column: 2;
    justify-self: end;
    transform: translateX(5px);
  }
  .edge-right {
    grid-column: 4;
    grid-row: 1/3;
    justify-self: start;
    transform: translateX(-5px);
  }
  .edge-bottom {
    grid-column: 2/4;
    grid-row: 2;
    align-self: start;
    transform: translateY(-5px);
    width: 100%;
    height: 9px;
    cursor: row-resize;
  }
  .divider::before,
  .divider::after {
    content: "";
    position: absolute;
    border-radius: 3px;
    inset: 0 3px;
  }
  .divider::after {
    inset: calc(50% - 15px) 3px;
    background: #586276;
  }
  .edge-bottom::before {
    inset: 3px 0;
  }
  .edge-bottom::after {
    inset: 3px calc(50% - 15px);
  }
  .divider:hover,
  .divider:focus-visible {
    background: transparent;
  }
  .divider:is(:hover, :focus-visible, .dragging)::before {
    background: var(--mint);
  }
</style>
