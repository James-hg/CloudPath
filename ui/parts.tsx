import {
  Component,
  useEffect,
  useRef,
  type ReactNode,
  type ErrorInfo,
} from "react";
import { X, ArrowUpRight } from "lucide-react";
import { current } from "./store";

// The desktop shell opens links in the default browser. A browser needs a tab.
const desktop = "cloudpathDesktop" in window || "__TAURI_INTERNALS__" in window;
export function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target={desktop ? undefined : "_blank"} rel="noreferrer">
      {children} <ArrowUpRight />
    </a>
  );
}
export function Meter({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  return (
    <div className="meter" role="img" aria-label={label} title={label}>
      <i style={{ width: (max ? (value / max) * 100 : 0) + "%" }} />
    </div>
  );
}
export function Tabs({
  items,
  active,
  pick,
}: {
  items: [string, string][];
  active: string;
  pick: (id: string) => void;
}) {
  return (
    <nav className="chips" aria-label="Sections">
      {items.map(([id, name]) => (
        <button
          key={id}
          aria-current={active === id ? "true" : undefined}
          onClick={() => pick(id)}
        >
          {name}
        </button>
      ))}
    </nav>
  );
}
const focusable =
  "a[href],button:not(:disabled),input:not(:disabled),select,textarea";
export function Dialog({
  title,
  close,
  children,
  className = "",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const box = useRef<HTMLElement>(null);
  const latest = useRef(close);
  latest.current = close;
  // Hold keyboard focus inside while open, then give it back.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const items = () => [
      ...box.current!.querySelectorAll<HTMLElement>(focusable),
    ];
    if (!box.current!.contains(before))
      (
        box.current!.querySelector<HTMLElement>("input,select") || items()[0]
      )?.focus();
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        latest.current();
      }
      if (e.key !== "Tab") return;
      const all = items();
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (
        document.activeElement === edge ||
        !box.current!.contains(document.activeElement)
      ) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
    }
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("keydown", keys);
      before?.focus?.();
    };
  }, []);
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        ref={box}
        className={"modal " + className}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="row spread">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
// Save text through the local service, which writes a new file in Downloads.
export async function saveFile(
  name: string,
  type: "md" | "json",
  text: string,
) {
  try {
    const res = await fetch(
      "/api/export?" + new URLSearchParams({ name, type }),
      {
        method: "POST",
        headers: { "X-CloudPath": "1", "Content-Type": "text/plain" },
        body: text,
      },
    );
    return res.ok ? "Saved to " + (await res.text()) : "Export failed";
  } catch {
    return "Export failed";
  }
}
// A broken page should never look like lost work.
export class Safe extends Component<
  { children: ReactNode; page: string },
  { error?: Error; note: string }
> {
  state: { error?: Error; note: string } = { note: "" };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }
  componentDidUpdate(old: { page: string }) {
    if (old.page !== this.props.page && this.state.error)
      this.setState({ error: undefined, note: "" });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section role="alert">
        <h2>This page could not be shown</h2>
        <p>
          Your saved work is still on this Mac. Open another page, or save a
          backup and reload. Details: {this.state.error.message}
        </p>
        <div className="row">
          <button className="primary" onClick={() => location.reload()}>
            Reload
          </button>
          <button
            onClick={async () =>
              this.setState({
                note: await saveFile(
                  "Backup",
                  "json",
                  JSON.stringify(current()),
                ),
              })
            }
          >
            Save a backup
          </button>
        </div>
        <small>{this.state.note}</small>
      </section>
    );
  }
}
