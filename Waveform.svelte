<script lang="ts">
  let {
    buffer,
    start = 0,
    end = buffer.duration,
  }: { buffer: AudioBuffer; start?: number; end?: number } = $props();
  const path = $derived.by(() => {
    const data = buffer.getChannelData(0),
      from = Math.floor(start * buffer.sampleRate),
      to = Math.min(data.length, Math.ceil(end * buffer.sampleRate));
    const step = (to - from) / 120;
    let d = "";
    for (let i = 0; i < 120; i++) {
      let peak = 0;
      for (
        let j = Math.floor(from + i * step);
        j < from + (i + 1) * step;
        j += Math.max(1, Math.floor(step / 128))
      )
        peak = Math.max(peak, Math.abs(data[j] ?? 0));
      const h = Math.min(29, Math.round(peak * 39) + 1);
      d += "M" + (i * 3 + 1) + " " + (30 - h) + "v" + 2 * h;
    }
    return d;
  });
</script>

<svg aria-hidden="true" viewBox="0 0 360 60" preserveAspectRatio="none">
  <path d={path} stroke="currentColor" stroke-width="2" />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 54px;
    background: #121a22;
    border-radius: 5px;
    color: #72d7fc;
  }
</style>
