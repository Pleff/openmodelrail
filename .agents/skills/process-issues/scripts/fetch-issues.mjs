#!/usr/bin/env node
/**
 * Fetches open GitHub issues from Pleff/openmodelrail via `gh` CLI and
 * extracts embedded `omrail-report v0.2` JSON payloads or GitHub Issue Form
 * fields for structured triage.
 *
 * Usage:
 *   node .agents/skills/process-issues/scripts/fetch-issues.mjs
 *   node .agents/skills/process-issues/scripts/fetch-issues.mjs --issue 42
 *   node .agents/skills/process-issues/scripts/fetch-issues.mjs --repo Owner/Repo
 */

import { execFileSync } from "node:child_process";

const DEFAULT_REPO = "Pleff/openmodelrail";
const DATA_LABELS = new Set([
  "data-correction",
  "missing-article",
  "via-portal",
]);

function parseArgs(argv) {
  let repo = DEFAULT_REPO;
  let issue = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--issue" && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n <= 0) {
        throw new Error(`Invalid --issue number: ${argv[i]}`);
      }
      issue = n;
    } else if (arg === "--repo" && argv[i + 1]) {
      repo = argv[++i];
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node fetch-issues.mjs [--repo Pleff/openmodelrail] [--issue <number>]"
      );
      process.exit(0);
    }
  }
  return { repo, issue };
}

function runGh(args) {
  try {
    return execFileSync("gh", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr).trim() : "";
    const msg = stderr || err?.message || String(err);
    throw new Error(`gh CLI failed: ${msg}`);
  }
}

function extractOmrailReport(body) {
  if (!body) return null;
  const detailsRegex =
    /<details[^>]*>[\s\S]*?```json\s*([\s\S]*?)\s*```[\s\S]*?<\/details>/gi;
  let match;
  while ((match = detailsRegex.exec(body)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed.omrailReport === "0.2") {
        return parsed;
      }
    } catch {
      // Ignore non-JSON or malformed blocks
    }
  }
  // Fallback: standalone ```json block
  const fenceRegex = /```json\s*([\s\S]*?)\s*```/gi;
  while ((match = fenceRegex.exec(body)) !== null) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed.omrailReport === "0.2") {
        return parsed;
      }
    } catch {
      // Ignore
    }
  }
  return null;
}

function parseIssueFormFields(body) {
  if (!body) return {};
  const fields = {};
  const sections = body.split(/^###\s+/m);
  for (let i = 1; i < sections.length; i++) {
    const nl = sections[i].indexOf("\n");
    if (nl === -1) continue;
    const heading = sections[i].slice(0, nl).trim();
    const rawValue = sections[i].slice(nl + 1).trim();
    if (!heading) continue;
    if (!rawValue || rawValue === "_No response_") continue;
    fields[heading] = rawValue;
  }
  return fields;
}

function classifyIssue(labels, omrailReport, title) {
  const names = new Set(labels.map((l) => l.toLowerCase()));
  if (names.has("schema-proposal")) return "schema";
  if (omrailReport) return "data";
  for (const name of names) {
    if (DATA_LABELS.has(name) || name.startsWith("domain:")) return "data";
  }
  if (/^\[(data|new)(:|\])/i.test(title)) return "data";
  return "other";
}

function normalizeIssue(raw) {
  const labels = Array.isArray(raw.labels)
    ? raw.labels.map((l) => (typeof l === "string" ? l : l.name))
    : [];
  const body = typeof raw.body === "string" ? raw.body : "";
  const omrailReport = extractOmrailReport(body);
  const formFields = omrailReport ? {} : parseIssueFormFields(body);
  const category = classifyIssue(labels, omrailReport, raw.title ?? "");

  return {
    number: raw.number,
    title: raw.title,
    url: raw.url,
    state: raw.state,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    author: raw.author?.login ?? null,
    labels,
    category,
    omrailReport,
    formFields,
    bodyExcerpt: omrailReport ? "" : body.slice(0, 1200),
  };
}

function main() {
  const { repo, issue } = parseArgs(process.argv.slice(2));
  const fields =
    "number,title,url,state,createdAt,updatedAt,author,labels,body";

  const rawJson = issue
    ? runGh(["issue", "view", String(issue), "--repo", repo, "--json", fields])
    : runGh([
        "issue",
        "list",
        "--repo",
        repo,
        "--state",
        "open",
        "--limit",
        "100",
        "--json",
        fields,
      ]);

  const parsed = JSON.parse(rawJson);
  const items = Array.isArray(parsed) ? parsed : [parsed];
  const output = items.map(normalizeIssue);
  console.log(JSON.stringify(output, null, 2));
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
