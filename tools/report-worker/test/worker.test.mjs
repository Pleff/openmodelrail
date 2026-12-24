import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/worker.mjs";

const ENV = {
  GITHUB_OWNER: "Pleff",
  GITHUB_REPO: "openmodelrail",
  GITHUB_TOKEN: "ghp_test_token",
  ALLOWED_ORIGINS: "https://pleff.github.io",
};

function makeRequest(body, opts = {}) {
  return new Request("https://omrail-report-worker.example.workers.dev/", {
    method: opts.method ?? "POST",
    headers: {
      Origin: opts.origin ?? "https://pleff.github.io",
      "Content-Type": "application/json",
      ...(opts.headers ?? {}),
    },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("OPTIONS preflight returns 204 with CORS headers", async () => {
  const res = await worker.fetch(makeRequest(undefined, { method: "OPTIONS" }), ENV);
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "https://pleff.github.io");
  assert.match(res.headers.get("Access-Control-Allow-Methods") ?? "", /POST/);
});

test("rejects disallowed origin with 403", async () => {
  const res = await worker.fetch(
    makeRequest({ omrailReport: "0.2", mode: "missing", domain: "track", data: { name: "X" } }, { origin: "https://evil.example" }),
    ENV
  );
  assert.equal(res.status, 403);
});

test("honeypot submission silently returns 200 without calling GitHub", async () => {
  const origFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    throw new Error("should not call fetch");
  };
  try {
    const res = await worker.fetch(
      makeRequest({
        omrailReport: "0.2",
        mode: "correction",
        domain: "track",
        _hp: "http://spam.invalid",
        comment: "buy things",
      }),
      ENV
    );
    assert.equal(res.status, 200);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("rejects empty correction payload with 400", async () => {
  const res = await worker.fetch(
    makeRequest({
      omrailReport: "0.2",
      mode: "correction",
      domain: "track",
      target: { catalog: "n-minitrix", article: "14904" },
      changes: [],
      comment: "   ",
    }),
    ENV
  );
  assert.equal(res.status, 400);
});

test("creates GitHub issue for correction with diff and function keys (201)", async () => {
  const origFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedBody = null;
  globalThis.fetch = async (url, init) => {
    capturedUrl = String(url);
    capturedBody = JSON.parse(String(init.body));
    return new Response(
      JSON.stringify({ number: 42, html_url: "https://github.com/Pleff/openmodelrail/issues/42" }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  };
  try {
    const res = await worker.fetch(
      makeRequest({
        omrailReport: "0.2",
        mode: "correction",
        domain: "vehicle",
        target: { catalog: "n-minitrix", article: "16233", itemId: "n-minitrix:16233", itemName: "BR 218" },
        changes: [{ field: "lengthMm", label: "LüP (mm)", before: "102", after: "102.5" }],
        functions: [{ key: 0, label: "Spitzenlicht", role: "HEADLIGHT" }],
        functionsChanged: true,
        comment: "Aus Anleitung ergänzt",
        source: { type: "MANUFACTURER", title: "Anleitung S. 3", url: "https://example.org/manual.pdf" },
        created: "2026-12-24T08:00:00Z",
      }),
      ENV
    );
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.issueNumber, 42);
    assert.equal(capturedUrl, "https://api.github.com/repos/Pleff/openmodelrail/issues");
    assert.match(capturedBody.title, /\[Data:vehicle\]/);
    assert.deepEqual(capturedBody.labels, ["data-correction", "domain:vehicle", "via-portal"]);
    assert.match(capturedBody.body, /\| LüP \(mm\) \(`lengthMm`\) \| 102 \| \*\*102\.5\*\* \|/);
    assert.match(capturedBody.body, /\| \*\*F0\*\* \| Spitzenlicht \| `HEADLIGHT` \|/);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("creates GitHub issue for missing article (201)", async () => {
  const origFetch = globalThis.fetch;
  let capturedBody = null;
  globalThis.fetch = async (_url, init) => {
    capturedBody = JSON.parse(String(init.body));
    return new Response(
      JSON.stringify({ number: 43, html_url: "https://github.com/Pleff/openmodelrail/issues/43" }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  };
  try {
    const res = await worker.fetch(
      makeRequest({
        omrailReport: "0.2",
        mode: "missing",
        domain: "signal",
        data: { maker: "Viessmann", scale: "H0", article: "4509", name: "Form-Vorsignal" },
        created: "2026-12-24T08:00:00Z",
      }),
      ENV
    );
    assert.equal(res.status, 201);
    assert.match(capturedBody.title, /\[New:signal\]/);
    assert.deepEqual(capturedBody.labels, ["missing-article", "domain:signal", "via-portal"]);
    assert.match(capturedBody.body, /Form-Vorsignal/);
  } finally {
    globalThis.fetch = origFetch;
  }
});
