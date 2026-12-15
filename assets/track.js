/* Cookieless page/click counter for aykutmayali.com.
   Sends only: event name, page path, referrer host, utm_* params, page language, and a short
   data-track-detail label. No cookies, no IDs, no form contents. */
(function () {
  var URL = "https://rwgkxgemugmcswhgqeuf.supabase.co/rest/v1/events";
  var KEY = "sb_publishable_PMvDnHOor-U_kjqQDrBr1Q_Ct1ap8yf";
  if (navigator.doNotTrack === "1" || /^(localhost|127\.)/.test(location.hostname)) return;
  var q = new URLSearchParams(location.search);
  var cut = function (v, n) { return v ? String(v).slice(0, n) : null; };
  var ref = null;
  try { if (document.referrer) { var h = new URL(document.referrer).hostname; if (h !== location.hostname) ref = h; } } catch (e) {}
  var base = {
    path: cut(location.pathname, 200),
    referrer_host: cut(ref, 120),
    utm_source: cut(q.get("utm_source"), 64),
    utm_medium: cut(q.get("utm_medium"), 64),
    utm_campaign: cut(q.get("utm_campaign"), 64),
    lang: document.body && document.body.classList.contains("lang-tr") ? "tr" : (document.documentElement.lang || "").slice(0, 8)
  };
  function send(event, detail) {
    var body = JSON.stringify(Object.assign({ event: cut(event, 64), detail: cut(detail, 64) }, base));
    try {
      fetch(URL, { method: "POST", keepalive: true, mode: "cors",
        headers: { "apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: body }).catch(function () {});
    } catch (e) {}
  }
  send("pageview");
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-track]") : null;
    if (el) send(el.getAttribute("data-track"), el.getAttribute("data-track-detail"));
  }, true);
})();
