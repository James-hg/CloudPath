const title = "CloudPath · AWS study planner";
const description =
  "A study planner for the AWS Cloud Practitioner exam: lessons, practice questions, flashcards, labs, a calendar and notes. Your data stays in your browser.";

const meta = (key: string, name: string, content: string) =>
  `<meta ${key}="${name}" content="${content}">`;

// Extra tags for the public demo. "site" is its address, or "" when unknown.
export function head(site: string) {
  const tags = [
    meta("name", "description", description),
    meta("name", "theme-color", "#132e35"),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", "CloudPath"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("name", "twitter:card", site ? "summary_large_image" : "summary"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
  ];
  // Link previews only accept complete addresses.
  if (site) {
    const image = site + "/preview.png";
    const alt = "The CloudPath study overview with sample progress";
    tags.push(
      `<link rel="canonical" href="${site}/">`,
      meta("property", "og:url", site + "/"),
      meta("property", "og:image", image),
      meta("property", "og:image:width", "1200"),
      meta("property", "og:image:height", "630"),
      meta("property", "og:image:alt", alt),
      meta("name", "twitter:image", image),
      meta("name", "twitter:image:alt", alt),
    );
  }
  return tags.join("");
}
