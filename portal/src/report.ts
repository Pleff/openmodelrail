import { t } from "./i18n.js";

const GITHUB_REPO = "https://github.com/Pleff/openmodelrail";

declare global {
  interface Window {
    OMRAIL_CONFIG?: {
      reportEndpoint?: string;
    };
  }
}

export interface ReportContext {
  mode: "correction" | "missing";
  domain: "track" | "vehicle" | "digital" | "compatibility";
  catalog?: string;
  article?: string;
  fields?: Array<{ path: string; current: string }>;
}

let dialogEl: HTMLDialogElement | null = null;
let currentFields: Array<{ path: string; current: string }> = [];

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function getPayload() {
  const mode = el<HTMLInputElement>("rep-mode").value;
  return {
    omrailReport: "0.1",
    type: mode,
    domain: el<HTMLSelectElement>("rep-domain").value,
    catalog: el<HTMLInputElement>("rep-catalog").value.trim(),
    article: el<HTMLInputElement>("rep-article").value.trim(),
    ...(mode === "missing"
      ? {
          scale: el<HTMLSelectElement>("rep-scale").value,
          maker: el<HTMLInputElement>("rep-maker").value.trim() || undefined,
          name: el<HTMLInputElement>("rep-name").value.trim() || undefined,
          specs: el<HTMLTextAreaElement>("rep-proposed").value.trim(),
        }
      : {
          field: el<HTMLInputElement>("rep-field").value.trim(),
          current: el<HTMLInputElement>("rep-current").value.trim() || undefined,
          proposed: el<HTMLTextAreaElement>("rep-proposed").value.trim(),
        }),
    sourceType: el<HTMLSelectElement>("rep-source-type").value,
    sourceTitle: el<HTMLInputElement>("rep-source-title").value.trim(),
    sourceUrl: el<HTMLInputElement>("rep-source-url").value.trim() || undefined,
    comment: el<HTMLTextAreaElement>("rep-comment").value.trim() || undefined,
    created: new Date().toISOString(),
  };
}

function buildGithubIssueUrl(): string {
  const mode = el<HTMLInputElement>("rep-mode").value;
  const p = getPayload() as Record<string, string | undefined>;
  const params = new URLSearchParams();
  if (mode === "missing") {
    params.set("template", "missing-article.yml");
    params.set("title", `[New] ${p.catalog ?? ""} ${p.article ?? ""}`.trim());
    if (p.domain) params.set("domain", p.domain);
    if (p.scale) params.set("scale", p.scale);
    if (p.maker) params.set("maker", p.maker);
    if (p.catalog) params.set("catalog", p.catalog);
    if (p.article) params.set("article", p.article);
    if (p.name) params.set("article_name", p.name);
    if (p.specs) params.set("specs", p.specs);
    if (p.sourceTitle) params.set("source_title", p.sourceTitle);
    if (p.sourceUrl) params.set("source_url", p.sourceUrl);
  } else {
    params.set("template", "data-correction.yml");
    params.set("title", `[Data] ${p.catalog ?? ""}:${p.article ?? ""} ${p.field ?? ""}`.trim());
    if (p.domain) params.set("domain", p.domain);
    if (p.catalog) params.set("catalog", p.catalog);
    if (p.article) params.set("article", p.article);
    if (p.field) params.set("field", p.field);
    if (p.current) params.set("current_value", p.current);
    if (p.proposed) params.set("proposed_value", p.proposed);
    if (p.sourceType) params.set("source_type", p.sourceType);
    if (p.sourceTitle) params.set("source_title", p.sourceTitle);
    if (p.sourceUrl) params.set("source_url", p.sourceUrl);
    if (p.comment) params.set("notes", p.comment);
  }
  return `${GITHUB_REPO}/issues/new?${params.toString()}`;
}

function showFeedback(msg: string, isError = false): void {
  const fb = el<HTMLParagraphElement>("rep-feedback");
  fb.textContent = msg;
  fb.style.color = isError ? "var(--err)" : "var(--ok)";
  fb.hidden = false;
}

export function initReportModal(): void {
  dialogEl = document.getElementById("report-dialog") as HTMLDialogElement | null;
  if (!dialogEl) return;

  el<HTMLButtonElement>("report-close").addEventListener("click", () => dialogEl?.close());
  dialogEl.addEventListener("click", (ev) => {
    if (ev.target === dialogEl) dialogEl?.close();
  });

  el<HTMLInputElement>("rep-field").addEventListener("input", () => {
    const val = el<HTMLInputElement>("rep-field").value.trim();
    const match = currentFields.find((f) => f.path === val);
    el<HTMLInputElement>("rep-current").value = match ? match.current : "";
  });

  el<HTMLButtonElement>("rep-open-issue").addEventListener("click", () => {
    const form = el<HTMLFormElement>("report-form");
    if (!form.reportValidity()) return;
    window.open(buildGithubIssueUrl(), "_blank", "noopener,noreferrer");
  });

  el<HTMLButtonElement>("rep-copy-json").addEventListener("click", async () => {
    const text = JSON.stringify(getPayload(), null, 2);
    await navigator.clipboard.writeText(text);
    showFeedback(t("copied"));
  });

  el<HTMLButtonElement>("rep-download-json").addEventListener("click", () => {
    const p = getPayload();
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `omrail-report-${p.catalog || "item"}-${p.article || "new"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const endpoint = window.OMRAIL_CONFIG?.reportEndpoint;
  const sendBtn = el<HTMLButtonElement>("rep-send-endpoint");
  if (endpoint) {
    sendBtn.hidden = false;
    sendBtn.addEventListener("click", async () => {
      const form = el<HTMLFormElement>("report-form");
      if (!form.reportValidity()) return;
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(getPayload()),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        showFeedback(t("sentOk"));
      } catch (e) {
        showFeedback(t("sentErr") + (e as Error).message, true);
      }
    });
  }
}

export function openReportModal(ctx: ReportContext): void {
  if (!dialogEl) return;
  const isMissing = ctx.mode === "missing";
  el<HTMLInputElement>("rep-mode").value = ctx.mode;
  el<HTMLElement>("report-dialog-title").textContent = t(isMissing ? "reportTitleMissing" : "reportTitle");
  el<HTMLSelectElement>("rep-domain").value = ctx.domain;
  el<HTMLInputElement>("rep-catalog").value = ctx.catalog ?? "";
  el<HTMLInputElement>("rep-article").value = ctx.article ?? "";
  el<HTMLTextAreaElement>("rep-proposed").value = "";
  el<HTMLInputElement>("rep-source-title").value = "";
  el<HTMLInputElement>("rep-source-url").value = "";
  el<HTMLTextAreaElement>("rep-comment").value = "";
  el<HTMLParagraphElement>("rep-feedback").hidden = true;

  el<HTMLElement>("rep-scale-wrap").hidden = !isMissing;
  el<HTMLElement>("rep-maker-wrap").hidden = !isMissing;
  el<HTMLElement>("rep-name-wrap").hidden = !isMissing;
  el<HTMLElement>("rep-field-wrap").hidden = isMissing;
  el<HTMLElement>("rep-current-wrap").hidden = isMissing;
  el<HTMLElement>("rep-proposed-label").textContent = t(isMissing ? "repSpecs" : "repProposed");

  currentFields = ctx.fields ?? [];
  const datalist = el<HTMLDataListElement>("rep-field-list");
  datalist.innerHTML = currentFields.map((f) => `<option value="${f.path}"></option>`).join("");
  if (!isMissing && currentFields.length > 0) {
    el<HTMLInputElement>("rep-field").value = currentFields[0].path;
    el<HTMLInputElement>("rep-current").value = currentFields[0].current;
  } else {
    el<HTMLInputElement>("rep-field").value = "";
    el<HTMLInputElement>("rep-current").value = "";
  }

  dialogEl.showModal();
}
