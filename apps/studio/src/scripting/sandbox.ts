import type { BodyState } from "@orbit/runtime";
import authoring from "@orbit/sdk/authoring?raw";
import runner from "./runner.js?raw";
// Only this fixed bridge runs in the opaque frame. Source travels by MessagePort,
// never through HTML. The worker inherits the frame's restrictive CSP.
const bridge = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; connect-src 'none'">
<script>
addEventListener('message',e=>{
 if(e.source!==parent||!e.ports[0])return;
 const port=e.ports[0];
 try {
 const url=URL.createObjectURL(new Blob([e.data],{type:'text/javascript'}));
 const worker=new Worker(url);
 URL.revokeObjectURL(url);
 worker.onerror=e=>port.postMessage(e.message||'Worker failed');
 worker.onmessage=e=>port.postMessage(e.data);
 port.onmessage=e=>worker.postMessage(e.data);
 } catch(error){port.postMessage(String(error))}
},{once:true});
</script>`;
export type EventCall = [string, string?, string?];
export function sandbox(
  code: Record<string, string>,
  bindings: unknown[],
  resources: unknown,
  receive: (commands: unknown[][]) => void,
  fail: (reason: string) => void,
) {
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.sandbox.add("allow-scripts");
  const { port1, port2 } = new MessageChannel();
  // The opaque frame uses a classic worker. Inline the SDK helpers without ESM exports.
  const program =
    authoring.replace(/^export const authoring\b/m, "const authoring") +
    "\n" +
    runner +
    "\nconst modules=Object.create(null);\n" +
    Object.entries(code)
      .map(
        ([name, js]) =>
          "modules[" +
          JSON.stringify(name) +
          "]=(()=>{const exports={};\n" +
          js +
          "\nreturn exports.default;})();",
      )
      .join("\n");
  let waiting = true,
    closed = false,
    stopping = false,
    elapsed = 0;
  let events: EventCall[] = [];
  let bodies = new Map<string, BodyState>();
  let timeout = setTimeout(() => fail("Script startup timed out"), 5000);
  function close() {
    closed = true;
    clearTimeout(timeout);
    port1.close();
    frame.remove();
  }
  function flush() {
    if (closed || waiting) return;
    waiting = true;
    timeout = setTimeout(() => fail("Script timed out"), 2000);
    port1.postMessage({ dt: elapsed, events, bodies });
    elapsed = 0;
    events = [];
  }
  port1.onmessage = ({ data }) => {
    if (closed) return;
    clearTimeout(timeout);
    waiting = false;
    if (stopping) {
      if (data === "disposed") close();
      else timeout = setTimeout(close, 100);
      return;
    }
    if (
      !Array.isArray(data) ||
      data.length > 4096 ||
      !data.every(Array.isArray)
    ) {
      fail(
        typeof data === "string"
          ? data.slice(0, 500)
          : "Invalid script response",
      );
      return;
    }
    try {
      receive(data);
    } catch (e) {
      fail(String(e));
    }
  };
  frame.onload = () => {
    if (closed) return;
    frame.contentWindow!.postMessage(program, "*", [port2]);
    port1.postMessage({ init: bindings, resources });
  };
  frame.srcdoc = bridge;
  document.body.append(frame);
  return {
    setBodies(next: Map<string, BodyState>) {
      bodies = next;
    },
    tick(dt: number) {
      elapsed += dt;
      flush();
    },
    event(...args: EventCall) {
      if (events.length < 256) events.push(args);
    },
    dispose() {
      if (closed) return;
      stopping = true;
      port1.postMessage({ dispose: true });
      clearTimeout(timeout);
      timeout = setTimeout(close, 100);
    },
  };
}
