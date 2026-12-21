import {
  assetUsers,
  selectedResource,
  removeResource,
} from "../apps/studio/src/editor/AssetRemoval";
import { expect, test } from "@playwright/test";
import { blank } from "@orbit/core";
import { recordChange, stepHistory } from "../apps/studio/src/editor/History";
import { advance } from "../apps/studio/src/editor/Playback";
import { selectFrames } from "../apps/studio/src/editor/AssetSelection";
import { focusBounds } from "../apps/studio/src/editor/ViewportState";

test("history caps snapshots and editing after undo clears redo", () => {
  const scenes = Array.from({ length: 52 }, (_, i) => ({
    ...blank(),
    name: String(i),
  }));
  const history = recordChange(scenes.slice(0, 50), scenes[50]);
  expect(history.past).toHaveLength(50);
  expect(history.past[0]).toBe(scenes[1]);
  const undo = stepHistory(history, scenes[51], false);
  expect(undo.scene).toBe(scenes[50]);
  expect(stepHistory(undo, undo.scene, true).scene).toBe(scenes[51]);
  const branch = recordChange(undo.past, undo.scene);
  expect(stepHistory(branch, blank(), true)).toBeUndefined();
});

test("playback stops exactly at the endpoint or keeps advancing", () => {
  expect(advance(2, 0.25, 2, false)).toEqual({ time: 2, playing: false });
  expect(advance(2, 0.25, 2, true)).toEqual({ time: 2.25, playing: true });
});

test("frame range selection follows visible order and keeps its anchor", () => {
  const visible = ["a", "b", "c"].map((name) => ({ name }));
  const result = selectFrames(
    { shiftKey: true },
    "a",
    visible,
    ["c"],
    "c",
    false,
  );
  expect(result).toEqual({ frames: ["a", "b", "c"], anchor: "c" });
  expect(
    selectFrames({ ctrlKey: true }, "b", visible, result.frames, "c", false)
      .frames,
  ).toEqual(["a", "c"]);
});

test("viewport focus centers the selected bounds and clamps extreme zoom", () => {
  const scene = blank();
  const bounds = {
    x: scene.width / 2,
    y: scene.height / 2,
    width: 0,
    height: 0,
  };
  expect(focusBounds(scene, 800, 600, bounds)).toEqual({
    zoom: 6,
    px: 0,
    py: 0,
  });
});

test("asset removal protects scene, template, component and timeline references", () => {
  const s = blank();
  const asset = { id: "sprite", name: "rocket" };
  const font = { id: "font", name: "display" };
  const sound = { id: "audio", name: "effect" };
  s.assets = [asset];
  s.fonts = [font];
  s.sounds = [sound];
  s.items = [
    {
      name: "Title",
      font: font.id,
      components: [
        {
          component: "Button",
          values: { icons: [{ $ref: "Asset", id: asset.id }] },
        },
      ],
    },
  ];
  s.prefabs = [
    { id: "template", items: [{ name: "Rocket", asset: asset.id }] },
  ];
  s.audioClips = [{ asset: sound.id }];
  expect(assetUsers(s, selectedResource(s, asset.id))).toEqual([
    "Title",
    "Prefab · Rocket",
  ]);
  expect(assetUsers(s, selectedResource(s, font.id))).toEqual(["Title"]);
  expect(assetUsers(s, selectedResource(s, sound.id))).toEqual([
    "Audio timeline",
  ]);
  for (const r of [asset, font, sound])
    expect(() => removeResource(s, selectedResource(s, r.id))).toThrow(
      /In use/,
    );
  s.items = [];
  s.prefabs = [];
  s.audioClips = [];
  for (const r of [asset, font, sound]) {
    removeResource(s, selectedResource(s, r.id));
    expect(selectedResource(s, r.id)).toBeUndefined();
  }
});
