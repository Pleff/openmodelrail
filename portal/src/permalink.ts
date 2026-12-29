export type PermalinkTab =
  | "tracks"
  | "vehicles"
  | "prototypes"
  | "manufacturers"
  | "railways"
  | "signals"
  | "digital"
  | "layouts"
  | "backlog"
  | "tools"
  | "docs"
  | "api";

export interface ParsedPermalink {
  tab: PermalinkTab;
  id?: string;
}

const CANONICAL_TABS = new Set<PermalinkTab>([
  "tracks",
  "vehicles",
  "prototypes",
  "manufacturers",
  "railways",
  "signals",
  "digital",
  "layouts",
  "backlog",
  "tools",
  "docs",
  "api",
]);

const TAB_ALIASES: Record<string, PermalinkTab> = {
  track: "tracks",
  vehicle: "vehicles",
  prototype: "prototypes",
  manufacturer: "manufacturers",
  maker: "manufacturers",
  railway: "railways",
  signal: "signals",
  layout: "layouts",
};

const REPORT_DOMAIN_TO_TAB: Record<string, PermalinkTab> = {
  track: "tracks",
  vehicle: "vehicles",
  prototype: "prototypes",
  manufacturer: "manufacturers",
  maker: "manufacturers",
  railway: "railways",
  signal: "signals",
  digital: "digital",
};

export const DEFAULT_PORTAL_BASE_URL = "https://pleff.github.io/openmodelrail/";

/**
 * Encodes an entity ID for hash permalinks while keeping `:`, `/`, `-`, `_`, `.`, `~`
 * human-readable (e.g. `h0-maerklin:37526`, `n-fleischmann:6260006/2`).
 */
export function encodePermalinkId(id: string): string {
  return encodeURIComponent(id)
    .replace(/%3A/gi, ":")
    .replace(/%2F/gi, "/");
}

export function buildPermalinkHash(tab: PermalinkTab, id?: string | null): string {
  const cleanId = id?.trim();
  return cleanId ? `#${tab}/${encodePermalinkId(cleanId)}` : `#${tab}`;
}

export function parsePermalinkHash(rawHash: string): ParsedPermalink | null {
  const stripped = rawHash.trim().replace(/^#/, "").replace(/^\/+/, "");
  if (!stripped) return null;

  const slashIdx = stripped.indexOf("/");
  const rawTab = (slashIdx === -1 ? stripped : stripped.slice(0, slashIdx)).toLowerCase();
  const tab = CANONICAL_TABS.has(rawTab as PermalinkTab)
    ? (rawTab as PermalinkTab)
    : TAB_ALIASES[rawTab];
  if (!tab) return null;

  if (slashIdx === -1) return { tab };
  const rawId = stripped.slice(slashIdx + 1);
  if (!rawId) return { tab };

  let id: string;
  try {
    id = decodeURIComponent(rawId).trim();
  } catch {
    id = rawId.trim();
  }
  if (!id) return { tab };

  if (tab === "railways" && !id.includes(":")) {
    id = `railway:${id}`;
  }
  if (tab === "manufacturers" && !id.includes(":")) {
    id = `maker:${id}`;
  }
  return { tab, id };
}

export function buildAbsolutePermalink(
  tab: PermalinkTab,
  id?: string | null,
  baseUrl: string = DEFAULT_PORTAL_BASE_URL
): string {
  const hashIdx = baseUrl.indexOf("#");
  const cleanBase = hashIdx === -1 ? baseUrl : baseUrl.slice(0, hashIdx);
  return `${cleanBase}${buildPermalinkHash(tab, id)}`;
}

export function domainToPermalinkTab(domain: string): PermalinkTab | undefined {
  return REPORT_DOMAIN_TO_TAB[domain.toLowerCase()];
}
