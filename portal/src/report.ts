import { t } from "./i18n.js";

const GITHUB_REPO = "https://github.com/Pleff/openmodelrail";
const CUSTOM_FIELD_VALUE = "__custom__";

declare global {
  interface Window {
    OMRAIL_CONFIG?: {
      reportEndpoint?: string;
    };
  }
}

export interface ReportFieldOption {
  path: string;
  label: string;
  current: string;
}

export interface ReportContext {
  mode: "correction" | "missing";
  domain: "track" | "vehicle" | "prototype" | "digital" | "compatibility";
  catalog?: string;
  article?: string;
  itemName?: string;
  scale?: string;
  maker?: string;
  initialComment?: string;
  fields?: ReportFieldOption[];
  initialField?: string;
}

let dialogEl: HTMLDialogElement | null = null;
let currentFields: ReportFieldOption[] = [];

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

function escHtml(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function getSelectedFieldPath(): string {
  const sel = el<HTMLSelectElement>("rep-field-select").value;
  if (sel === CUSTOM_FIELD_VALUE) {
    return el<HTMLInputElement>("rep-field-custom").value.trim();
  }
  return sel.trim();
}

function syncFieldSelection(): void {
  const sel = el<HTMLSelectElement>("rep-field-select").value;
  const customWrap = el<HTMLElement>("rep-field-custom-wrap");
  const customInput = el<HTMLInputElement>("rep-field-custom");
  const currentInput = el<HTMLInputElement>("rep-current");
  const isCustom = sel === CUSTOM_FIELD_VALUE;

  customWrap.hidden = !isCustom;
  customInput.required = el<HTMLInputElement>("rep-mode").value === "correction" && isCustom;

  if (isCustom) {
    currentInput.value = "";
  } else {
    const match = currentFields.find((f) => f.path === sel);
    currentInput.value = match && match.current !== "" ? match.current : t("emptyValue");
  }
}

function syncMissingDomainFields(): void {
  const isMissing = el<HTMLInputElement>("rep-mode").value === "missing";
  const isPrototype = el<HTMLSelectElement>("rep-domain").value === "prototype";
  el<HTMLElement>("rep-scale-wrap").hidden = !isMissing || isPrototype;
  el<HTMLElement>("rep-maker-wrap").hidden = !isMissing || isPrototype;
}

function getPayload() {
  const mode = el<HTMLInputElement>("rep-mode").value;
  const domain = el<HTMLSelectElement>("rep-domain").value;
  return {
    omrailReport: "0.1",
    type: mode,
    domain,
    catalog: el<HTMLInputElement>("rep-catalog").value.trim(),
    article: el<HTMLInputElement>("rep-article").value.trim(),
    ...(mode === "missing"
      ? {
          ...(domain !== "prototype" ? { scale: el<HTMLSelectElement>("rep-scale").value } : {}),
          ...(domain !== "prototype" ? { maker: el<HTMLInputElement>("rep-maker").value.trim() || undefined } : {}),
          name: el<HTMLInputElement>("rep-name").value.trim() || undefined,
          specs: el<HTMLTextAreaElement>("rep-proposed").value.trim(),
        }
      : {
          field: getSelectedFieldPath(),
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
    if (p.current && p.current !== t("emptyValue")) params.set("current_value", p.current);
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

  el<HTMLSelectElement>("rep-field-select").addEventListener("change", syncFieldSelection);
  el<HTMLSelectElement>("rep-domain").addEventListener("change", syncMissingDomainFields);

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
  const issueBtn = el<HTMLButtonElement>("rep-open-issue");
  if (endpoint) {
    // Keep strictly ONE primary blue button
    sendBtn.hidden = false;
    sendBtn.classList.add("btn-primary");
    issueBtn.classList.remove("btn-primary");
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
  } else {
    sendBtn.hidden = true;
    sendBtn.classList.remove("btn-primary");
    issueBtn.classList.add("btn-primary");
  }
}

export function openReportModal(ctx: ReportContext): void {
  if (!dialogEl) return;
  const isMissing = ctx.mode === "missing";
  const hasFixedTarget = !isMissing && Boolean(ctx.catalog) && Boolean(ctx.article);

  el<HTMLInputElement>("rep-mode").value = ctx.mode;
  el<HTMLElement>("report-dialog-title").textContent = t(isMissing ? "reportTitleMissing" : "reportTitle");
  el<HTMLSelectElement>("rep-domain").value = ctx.domain;
  el<HTMLInputElement>("rep-catalog").value = ctx.catalog ?? "";
  el<HTMLInputElement>("rep-article").value = ctx.article ?? "";
  el<HTMLInputElement>("rep-name").value = isMissing ? (ctx.itemName ?? "") : "";
  el<HTMLInputElement>("rep-maker").value = isMissing ? (ctx.maker ?? "") : "";
  if (isMissing && ctx.scale) {
    const scaleSel = el<HTMLSelectElement>("rep-scale");
    const hasOpt = Array.from(scaleSel.options).some((o) => o.value === ctx.scale);
    scaleSel.value = hasOpt ? ctx.scale : "OTHER";
  }
  el<HTMLTextAreaElement>("rep-proposed").value = "";
  el<HTMLInputElement>("rep-source-title").value = "";
  el<HTMLInputElement>("rep-source-url").value = "";
  el<HTMLTextAreaElement>("rep-comment").value = ctx.initialComment ?? "";
  el<HTMLInputElement>("rep-field-custom").value = "";
  el<HTMLParagraphElement>("rep-feedback").hidden = true;

  // Show compact context banner in correction mode when item is known
  const banner = el<HTMLElement>("rep-context-banner");
  if (hasFixedTarget) {
    banner.innerHTML = `<span class="pill">${escHtml(ctx.domain)}</span> <strong>${escHtml(ctx.catalog!)}:${escHtml(ctx.article!)}</strong>${ctx.itemName ? ` <span>${escHtml(ctx.itemName)}</span>` : ""}`;
    banner.hidden = false;
  } else {
    banner.hidden = true;
    banner.innerHTML = "";
  }

  el<HTMLElement>("rep-domain-wrap").hidden = hasFixedTarget;
  el<HTMLElement>("rep-catalog-wrap").hidden = hasFixedTarget;
  el<HTMLElement>("rep-article-wrap").hidden = hasFixedTarget;

  el<HTMLElement>("rep-name-wrap").hidden = !isMissing;
  syncMissingDomainFields();
  el<HTMLElement>("rep-field-wrap").hidden = isMissing;
  el<HTMLElement>("rep-current-wrap").hidden = isMissing;
  el<HTMLElement>("rep-field-custom-wrap").hidden = true;
  el<HTMLInputElement>("rep-field-custom").required = false;
  el<HTMLElement>("rep-proposed-label").textContent = t(isMissing ? "repSpecs" : "repProposed");

  currentFields = ctx.fields ?? [];
  const select = el<HTMLSelectElement>("rep-field-select");
  if (!isMissing) {
    const optionsHtml = currentFields
      .map(
        (f) =>
          `<option value="${escHtml(f.path)}">${escHtml(f.label)} (${escHtml(f.path)})</option>`
      )
      .join("");
    select.innerHTML =
      optionsHtml + `<option value="${CUSTOM_FIELD_VALUE}">${escHtml(t("repFieldOtherOption"))}</option>`;

    if (ctx.initialField && currentFields.some((f) => f.path === ctx.initialField)) {
      select.value = ctx.initialField;
    } else if (ctx.initialField) {
      select.value = CUSTOM_FIELD_VALUE;
      el<HTMLInputElement>("rep-field-custom").value = ctx.initialField;
    } else if (currentFields.length > 0) {
      select.value = currentFields[0].path;
    } else {
      select.value = CUSTOM_FIELD_VALUE;
    }
    syncFieldSelection();
  }

  dialogEl.showModal();
}
