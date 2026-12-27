import { useSyncExternalStore } from "react";
export const pages = [
  "overview",
  "roadmap",
  "practice",
  "labs",
  "services",
  "calendar",
  "notebook",
  "progress",
] as const;
export type Page = (typeof pages)[number] | "lesson";
// The address holds the current page, so reload and the back button both work.
export function go(page: Page, detail: string | number = "") {
  location.hash =
    "#/" + page + (detail === "" ? "" : "/" + encodeURIComponent(detail));
}
function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  const [, name, rest = ""] = hash.split("/");
  const page: Page =
    name === "lesson" ? name : pages.find((p) => p === name) || "overview";
  let detail = rest;
  try {
    detail = decodeURIComponent(rest);
  } catch {
    // Keep the raw text when someone edits the address by hand.
  }
  return { page, detail };
}
