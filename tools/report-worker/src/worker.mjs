/**
 * Cloudflare Worker relay for OpenModelRail (`omrail`) account-free reports.
 *
 * Accepts POST JSON payloads (omrailReport: "0.2") from the portal, applies
 * CORS allowlist, size limit, honeypot, and optional Cloudflare Turnstile
 * verification, then opens a GitHub Issue using a Fine-Grained PAT secret.
 */

const MAX_BODY_BYTES = 32 * 1024;
const ALLOWED_DOMAINS = new Set(["track", "vehicle", "prototype", "signal", "digital"]);
const ALLOWED_MODES = new Set(["correction", "missing"]);
const ALLOWED_SUBTYPES = new Set([
  "COMMAND_STATION",
  "BOOSTER",
  "FEEDBACK",
  "DECODER",
  "ACCESSORY_DECODER",
  "TURNOUT_DRIVE",
  "REVERSE_LOOP",
]);

function parseAllowedOrigins(env) {
  const raw = String(env?.ALLOWED_ORIGINS ?? "https://pleff.github.io");
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(origin, allowed) {
  const allow = origin && allowed.includes(origin) ? origin : allowed[0] ?? "";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(body, status, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers,
    },
  });
}

function mdCell(s) {
  return String(s ?? "")
    .trim()
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ") || "—";
}

function sanitizeUrl(url) {
  const s = String(url ?? "").trim();
  return /^https?:\/\//i.test(s) ? s : "";
}

function validatePayload(p) {
  if (!p || typeof p !== "object") return "Invalid JSON object.";
  if (p.omrailReport !== "0.2") return "Unsupported report format.";
  if (!ALLOWED_MODES.has(p.mode)) return "Invalid mode.";
  if (!ALLOWED_DOMAINS.has(p.domain)) return "Invalid domain.";
  if (p.subtype !== undefined && !ALLOWED_SUBTYPES.has(p.subtype)) {
    return "Invalid digital subtype.";
  }

  if (p.mode === "correction") {
    const hasChanges = Array.isArray(p.changes) && p.changes.length > 0;
    const hasFnChange = Boolean(p.functionsChanged);
    const hasComment = typeof p.comment === "string" && p.comment.trim().length > 0;
    if (!hasChanges && !hasFnChange && !hasComment) {
      return "Empty correction report: provide at least one change, function key change, or comment.";
    }
  } else {
    const hasName = typeof p.data?.name === "string" && p.data.name.trim().length > 0;
    const hasArticle = typeof p.data?.article === "string" && p.data.article.trim().length > 0;
    const hasComment = typeof p.comment === "string" && p.comment.trim().length > 0;
    if (!hasName && !hasArticle && !hasComment) {
      return "Empty missing-article report: provide name, article number, or comment.";
    }
  }
  return null;
}

function buildTitle(p) {
  const prefix = p.mode === "missing" ? `[New:${p.domain}]` : `[Data:${p.domain}]`;
  if (p.mode === "missing") {
    const ref = [p.data?.catalog || p.data?.maker, p.data?.article, p.data?.name]
      .filter((x) => typeof x === "string" && x.trim())
      .join(" ")
      .trim();
    return `${prefix} ${ref || "Neuer Artikel"}`.slice(0, 140);
  }
  const targetId =
    p.target?.itemId ||
    [p.target?.catalog, p.target?.article].filter(Boolean).join(":");
  const changed = Array.isArray(p.changes)
    ? p.changes.map((c) => String(c.field ?? "")).filter(Boolean)
    : [];
  if (p.functionsChanged) changed.push("functions");
  const suffix = changed.length > 0 ? changed.slice(0, 3).join(", ") : "Hinweis";
  return `${prefix} ${targetId || p.target?.itemName || "Eintrag"} (${suffix})`.slice(0, 140);
}

function buildMarkdown(p) {
  const lines = [];
  if (p.mode === "correction") {
    lines.push("### Korrekturmeldung (Portal ohne GitHub-Account)");
    lines.push(`- **Bereich:** \`${p.domain}\`${p.subtype ? ` (\`${p.subtype}\`)` : ""}`);
    const id =
      p.target?.itemId ||
      [p.target?.catalog, p.target?.article].filter(Boolean).join(":");
    if (id) lines.push(`- **ID:** \`${id}\``);
    if (p.target?.itemName) lines.push(`- **Name:** ${p.target.itemName}`);

    if (Array.isArray(p.changes) && p.changes.length > 0) {
      lines.push("", "#### Geänderte Felder", "| Feld | Alt | Neu |", "| --- | --- | --- |");
      for (const c of p.changes) {
        lines.push(
          `| ${mdCell(c.label || c.field)} (\`${mdCell(c.field)}\`) | ${mdCell(c.before)} | **${mdCell(c.after)}** |`
        );
      }
    }
  } else {
    lines.push("### Fehlender Artikel (Portal ohne GitHub-Account)");
    lines.push(`- **Bereich:** \`${p.domain}\`${p.subtype ? ` (\`${p.subtype}\`)` : ""}`);
    const entries = Object.entries(p.data ?? {}).filter(
      ([, v]) => typeof v === "string" && v.trim() !== ""
    );
    if (entries.length > 0) {
      lines.push("", "#### Angegebene Daten", "| Feld | Wert |", "| --- | --- |");
      for (const [k, v] of entries) {
        lines.push(`| \`${k}\` | ${mdCell(v)} |`);
      }
    }
  }

  if (
    Array.isArray(p.functions) &&
    p.functions.length > 0 &&
    (p.mode === "missing" || p.functionsChanged)
  ) {
    lines.push("", "#### Funktionstasten (F0–F68)", "| Taste | Bezeichnung | Rolle |", "| --- | --- | --- |");
    for (const fn of p.functions.slice(0, 80)) {
      const key = Number(fn.key);
      if (!Number.isInteger(key) || key < 0 || key > 68) continue;
      lines.push(`| **F${key}** | ${mdCell(fn.label)} | ${fn.role ? `\`${mdCell(fn.role)}\`` : "—"} |`);
    }
  }

  if (typeof p.comment === "string" && p.comment.trim()) {
    lines.push("", "#### Freitext / Bemerkung", p.comment.trim());
  }

  const srcUrl = sanitizeUrl(p.source?.url);
  if (p.source && (p.source.title || srcUrl)) {
    lines.push("", "#### Quelle");
    lines.push(`- **Art:** \`${p.source.type || "OTHER"}\``);
    if (p.source.title) lines.push(`- **Beleg:** ${p.source.title}`);
    if (srcUrl) lines.push(`- **URL:** ${srcUrl}`);
  }

  const cleanPayload = { ...p };
  delete cleanPayload._hp;
  delete cleanPayload.turnstileToken;

  lines.push(
    "",
    "<details><summary>Maschinenlesbares JSON (omrail-report v0.2)</summary>",
    "",
    "```json",
    JSON.stringify(cleanPayload, null, 2),
    "```",
    "</details>"
  );
  return lines.join("\n");
}

async function verifyTurnstile(token, secret, remoteIp) {
  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token || "");
  if (remoteIp) form.set("remoteip", remoteIp);

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.success);
}

export default {
  async fetch(request, env) {
    const allowed = parseAllowedOrigins(env);
    const origin = request.headers.get("Origin") ?? "";
    const headers = corsHeaders(origin, allowed);

    if (origin && !allowed.includes(origin)) {
      return jsonResponse({ ok: false, error: "Origin not allowed." }, 403, headers);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: "Method not allowed." }, 405, headers);
    }

    const contentLength = Number(request.headers.get("Content-Length") ?? "0");
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Payload too large (max 32 KB)." }, 413, headers);
    }

    let rawText;
    try {
      rawText = await request.text();
    } catch {
      return jsonResponse({ ok: false, error: "Could not read request body." }, 400, headers);
    }
    if (new TextEncoder().encode(rawText).byteLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: "Payload too large (max 32 KB)." }, 413, headers);
    }

    let payload;
    try {
      payload = JSON.parse(rawText);
    } catch {
      return jsonResponse({ ok: false, error: "Invalid JSON." }, 400, headers);
    }

    // Silent drop for honeypot bots
    if (typeof payload?._hp === "string" && payload._hp.trim() !== "") {
      return jsonResponse({ ok: true, issueNumber: 0, issueUrl: "" }, 200, headers);
    }

    const validationError = validatePayload(payload);
    if (validationError) {
      return jsonResponse({ ok: false, error: validationError }, 400, headers);
    }

    // Optional Cloudflare Turnstile verification
    if (env?.TURNSTILE_SECRET_KEY) {
      const ip = request.headers.get("CF-Connecting-IP") ?? "";
      const ok = await verifyTurnstile(payload.turnstileToken, env.TURNSTILE_SECRET_KEY, ip);
      if (!ok) {
        return jsonResponse({ ok: false, error: "Anti-bot verification failed." }, 403, headers);
      }
    }

    const token = env?.GITHUB_TOKEN;
    const owner = env?.GITHUB_OWNER || "Pleff";
    const repo = env?.GITHUB_REPO || "openmodelrail";
    if (!token) {
      return jsonResponse({ ok: false, error: "Worker GITHUB_TOKEN secret not configured." }, 500, headers);
    }

    const labels = [
      payload.mode === "missing" ? "missing-article" : "data-correction",
      `domain:${payload.domain}`,
      "via-portal",
    ];

    const ghRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "omrail-report-worker/0.2",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        title: buildTitle(payload),
        body: buildMarkdown(payload),
        labels,
      }),
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text().catch(() => "");
      return jsonResponse(
        { ok: false, error: `GitHub API error (${ghRes.status}): ${errText.slice(0, 300)}` },
        502,
        headers
      );
    }

    const issue = await ghRes.json();
    return jsonResponse(
      { ok: true, issueNumber: issue.number, issueUrl: issue.html_url },
      201,
      headers
    );
  },
};
