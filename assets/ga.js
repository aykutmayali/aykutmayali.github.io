/* Google Analytics (G-5C62Y4MFM5) for aykutmayali.com, loaded only after the visitor accepts.
   The choice is kept in localStorage ("ga-consent" = "yes" | "no"). Nothing loads before "yes". */
(function () {
  var ID = "G-5C62Y4MFM5", KEY = "ga-consent";
  if (/^(localhost|127\.)/.test(location.hostname)) return;
  function load() {
    if (window.__gaLoaded) return; window.__gaLoaded = true;
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", ID, { anonymize_ip: true });
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === "yes") { load(); return; }
  if (saved === "no") return;
  var tr = (document.body && document.body.classList.contains("lang-tr")) || /^tr/.test(document.documentElement.lang || "");
  var t = tr
    ? { msg: "Bu site, ziyaretleri saymak için Google Analytics çerezlerini kullanmak istiyor.", yes: "Kabul et", no: "Reddet" }
    : { msg: "This site would like to use Google Analytics cookies to count visits.", yes: "Accept", no: "Decline" };
  function show() {
    var bar = document.createElement("div");
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", tr ? "Çerez tercihi" : "Cookie choice");
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;" +
      "background:#111;color:#fff;border-radius:10px;padding:12px 14px;font:14px/1.4 system-ui,sans-serif;" +
      "display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:0 4px 18px rgba(0,0,0,.25)";
    var p = document.createElement("span"); p.textContent = t.msg; p.style.flex = "1 1 240px";
    function btn(label, primary) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = label;
      b.style.cssText = "border:0;border-radius:6px;padding:7px 12px;cursor:pointer;font:inherit;" +
        (primary ? "background:#fff;color:#111;font-weight:600" : "background:transparent;color:#fff;border:1px solid #666");
      return b;
    }
    var yes = btn(t.yes, true), no = btn(t.no, false);
    function choose(v) { try { localStorage.setItem(KEY, v); } catch (e) {} bar.remove(); if (v === "yes") load(); }
    yes.onclick = function () { choose("yes"); };
    no.onclick = function () { choose("no"); };
    bar.appendChild(p); bar.appendChild(no); bar.appendChild(yes);
    document.body.appendChild(bar);
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
