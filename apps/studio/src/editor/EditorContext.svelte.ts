import { createContext } from "svelte";
import { createSession } from "./EditorSession.svelte";

export type EditorSession = ReturnType<typeof createSession>;
export const [useEditor, provideEditor] = createContext<EditorSession>();

export function createEditor() {
  return provideEditor(createSession());
}
