import { createContext } from "svelte";
import { createSession } from "./EditorSession.svelte";

export type EditorSession = ReturnType<typeof createSession>;
export const [useEditor, provideEditor] = createContext<EditorSession>();

/** Call once during root initialization. Descendants resolve this session with useEditor(). */
export function createEditor() {
  return provideEditor(createSession());
}
