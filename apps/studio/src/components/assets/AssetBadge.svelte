<script lang="ts">
  import { Type, Bone, Grid2X2, Image as Picture } from "lucide-svelte";
  let { kind }: { kind: "image" | "spine" | "sheet" | "font" } = $props();
</script>

<span
  class={"assetBadge " + kind}
  title={kind === "spine"
    ? "Spine"
    : kind === "image"
      ? "Image"
      : kind === "sheet"
        ? "Sprite sheet"
        : "Font"}
>
  {#if kind === "spine"}<Bone />{:else if kind === "image"}<Picture
    />{:else if kind === "sheet"}<Grid2X2 />{:else}<Type />{/if}
</span>
