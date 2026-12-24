# OpenModelRail Report Worker (Cloudflare Worker)

Ermöglicht **Meldungen ohne GitHub-Account** direkt aus dem Portal: Der Worker nimmt das Formular-JSON (`omrailReport: "0.2"`) entgegen, prüft Herkunft (CORS), Größe (32 KB), Honeypot (`_hp`) sowie optional Turnstile und legt per Fine-Grained PAT ein GitHub-Issue an.

## Einrichtung (ca. 5 Minuten)

1. **Fine-Grained Personal Access Token erstellen** (GitHub → Settings → Developer settings → Fine-grained tokens):
   - Repository access: *Only select repositories* → `Pleff/openmodelrail`
   - Repository permissions: **Issues → Read and write** (alles andere auf *No access*).

2. **Secret setzen & Worker deployen**:
   ```bash
   cd tools/report-worker
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler deploy
   ```
   Cloudflare zeigt anschließend die URL, z. B. `https://omrail-report-worker.<subdomain>.workers.dev`.

3. **Portal verbinden**:
   In `portal/config.js` eintragen:
   ```js
   window.OMRAIL_CONFIG = {
     reportEndpoint: "https://omrail-report-worker.<subdomain>.workers.dev",
   };
   ```
   *(Für lokales Testen `ALLOWED_ORIGINS = "https://pleff.github.io,http://localhost:8080"` in `wrangler.toml` ergänzen.)*

## Optional: Cloudflare Turnstile

```bash
npx wrangler secret put TURNSTILE_SECRET_KEY
```

## Lokale Tests

```bash
node --test tools/report-worker/test/worker.test.mjs
```
