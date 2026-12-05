// Signals app.js when Cloudflare Turnstile has loaded (kept out of inline script for the CSP).
window.onTurnstileLoad = function () { window.dispatchEvent(new Event('turnstile-ready')); };
