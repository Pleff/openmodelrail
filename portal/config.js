// Optional runtime configuration for the OpenModelRail web portal.
// Set reportEndpoint to your deployed Cloudflare Worker URL (see tools/report-worker/README.md)
// to enable direct, account-free report submission to GitHub Issues.
window.OMRAIL_CONFIG = {
  reportEndpoint: "https://omrail-report-worker.openmodelrail.workers.dev",
};
