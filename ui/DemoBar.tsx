import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import type { Fresh } from "./backend";
import { reset } from "./store";
import { Dialog, Ext } from "./parts";
// Inlined so the Mac build, which never shows this, does not carry the styles.
import styles from "./demo.css?inline";

const KEY = "cloudpath-demo-hidden";
const listeners = new Set<() => void>();
// Also kept in memory, because the browser can block storage.
let dismissed = false;
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function isHidden() {
  try {
    return dismissed || sessionStorage.getItem(KEY) === "1";
  } catch {
    return dismissed;
  }
}
function hide() {
  dismissed = true;
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // The notice then stays hidden until the next reload.
  }
  listeners.forEach((fn) => fn());
  // The pressed button is gone, so leave keyboard users near where they were.
  document.querySelector<HTMLElement>("header .find")?.focus();
}
const choices = {
  empty: ["Start with an empty workspace?", "an empty one", "Start empty"],
  sample: ["Reset the demo?", "a fresh copy of the sample", "Reset demo"],
} as const;

// The notice sits at the top. Once hidden, its actions move to the page foot.
export function DemoBar({ foot }: { foot?: boolean }) {
  const hidden = useSyncExternalStore(subscribe, isHidden);
  const [asking, ask] = useState<keyof typeof choices | "">("");
  if (hidden !== !!foot) return null;
  async function replace(kind: Fresh) {
    ask("");
    await reset(kind);
    // The screen was rebuilt, so put keyboard users back on the same button.
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-reset=${kind}]`)?.focus(),
    );
  }
  return (
    <>
      <style>{styles}</style>
      <div
        className={foot ? "demo demo-foot" : "demo demo-bar"}
        role="region"
        aria-label="Demo"
      >
        <p>
          {foot ? (
            "Demo"
          ) : (
            <>
              <b>This is a demo</b> with sample progress. Your changes stay in
              this browser.
            </>
          )}
        </p>
        <div className="demo-actions">
          <button
            className="outline"
            data-reset="empty"
            onClick={() => ask("empty")}
          >
            Start empty
          </button>
          <button
            className="outline"
            data-reset="sample"
            onClick={() => ask("sample")}
          >
            Reset demo
          </button>
          <Ext href="https://github.com/James-hg/CloudPath">View code</Ext>
        </div>
        {!foot && (
          <button
            className="demo-hide"
            aria-label="Hide demo notice"
            title="Hide. The actions move to the bottom of the page."
            onClick={hide}
          >
            <X />
          </button>
        )}
      </div>
      {asking && (
        <Dialog title={choices[asking][0]} close={() => ask("")}>
          <p>
            This replaces your notes, sessions and progress in this browser with{" "}
            {choices[asking][1]}. To keep them, save a backup on the Progress
            page first.
          </p>
          <div className="row spread">
            <button onClick={() => ask("")}>Cancel</button>
            <button className="primary" onClick={() => replace(asking)}>
              {choices[asking][2]}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
