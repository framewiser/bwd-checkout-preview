/* Bubble Waffle Delicias checkout preview. Static copy: no request is sent to the shop, no card data, no real order.
   State is kept in localStorage so cart -> checkout -> confirmation share it. */
(function () {
  "use strict";
  var KEY = "bwdPreview.v1";
  var CART_STICKY = false;
  var UNIT = 2980; // 29,80 € TTC per pack
  var REF = new Date(2026, 11, 4); // delivery estimates are counted from this date
  var COUNTRIES = {
    BE: { name: "Belgique", ship: 912, min: 2, max: 5, carrier: "DPD (BE)" },
    FR: { name: "France", ship: 1622, min: 3, max: 6, carrier: "DPD (FR)" },
    NL: { name: "Pays-Bas", ship: 1187, min: 3, max: 6, carrier: "DPD (NL)" }
  };
  var ADDR = {
    BE: "Rue de la Gare 12, 1000 Bruxelles, Belgique",
    FR: "8 rue Nationale, 59000 Lille, France",
    NL: "Kerkstraat 14, 4811 Breda, Pays-Bas"
  };
  var PAY_LABEL = {
    "visa-4242": "Visa se terminant par 4242", "mc-5555": "Mastercard se terminant par 5555",
    "new-card": "Nouvelle carte bancaire (Saferpay)", gpay: "Google Pay", paypal: "PayPal", applepay: "Apple Pay"
  };
  var EU = "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" ");

  var defaults = { qty: 1, mode: "existing", addr: "BE", ship: "home", pay: "", removed: [], vat: null,
    guest: { email: "", first: "", last: "", company: "", address: "", zip: "", city: "", country: "BE", phone: "", news: false } };
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s) return merge(defaults, s); } catch (e) {}
    return JSON.parse(JSON.stringify(defaults));
  }
  function merge(a, b) { var o = JSON.parse(JSON.stringify(a)); for (var k in b) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && o[k]) { for (var j in b[k]) o[k][j] = b[k][j]; } else o[k] = b[k]; } return o; }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- helpers ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function eur(c) { return (c < 0 ? "\u2212" : "") + (Math.abs(c) / 100).toFixed(2).replace(".", ",") + "\u00a0\u20ac"; }
  function ht(ttc) { return Math.round(ttc / 1.06); }
  function bind(name, val) { $$('[data-bind="' + name + '"]').forEach(function (el) { el.textContent = val; }); }
  function addBiz(d, n) { var x = new Date(d.getTime()), k = 0; while (k < n) { x.setDate(x.getDate() + 1); var w = x.getDay(); if (w && w !== 6) k++; } return x; }
  function fmtD(d) { return d.toLocaleDateString("fr-BE", { weekday: "short", day: "numeric", month: "short" }); }
  function country() { return S.mode === "existing" ? S.addr : S.guest.country; }
  function onActivate(el, fn) {
    el.addEventListener("click", fn);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(e); } });
  }

  // ---------- VIES simulation ----------
  function formatOk(p, b) {
    if (EU.indexOf(p) < 0) return false;
    if (p === "BE") { if (!/^[01]\d{9}$/.test(b)) return false; return 97 - (parseInt(b.slice(0, 8), 10) % 97) === parseInt(b.slice(8), 10); }
    if (p === "FR") {
      if (!/^[0-9A-Z]{2}\d{9}$/.test(b)) return false;
      if (/^\d{2}$/.test(b.slice(0, 2))) return (12 + 3 * (parseInt(b.slice(2), 10) % 97)) % 97 === parseInt(b.slice(0, 2), 10);
      return true;
    }
    if (p === "NL") return /^\d{9}B\d{2}$/.test(b) && !/^0+$/.test(b.slice(0, 9));
    if (p === "DE") return /^\d{9}$/.test(b) && !/^0+$/.test(b);
    return /^[0-9A-Z]{8,12}$/.test(b) && /\d/.test(b) && !/^0+$/.test(b.replace(/[A-Z]/g, ""));
  }
  function checkVat(raw, cc) {
    var c = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), p = c.slice(0, 2), b = c.slice(2);
    if (!/^[A-Z]{2}$/.test(p) || !formatOk(p, b)) return { kind: "invalid", clean: c, msg: "Numéro de TVA invalide.", sub: "La TVA est conservée. Vérifiez le numéro et le code pays." };
    if (cc === "BE") return { kind: "keep", clean: c, msg: "Numéro de TVA valide. La TVA belge reste appliquée.", sub: "Livraison en Belgique : pas d'exonération." };
    if (p !== cc) return { kind: "mismatch", clean: c, msg: "Le numéro (" + p + ") ne correspond pas au pays de livraison (" + COUNTRIES[cc].name + ").", sub: "La TVA est conservée." };
    return { kind: "exempt", clean: c, msg: "Numéro de TVA valide \u00b7 autoliquidation", sub: "TVA 0 % appliquée. Compte Professionnel, numéro imprimé sur la facture." };
  }

  // ---------- totals ----------
  function totals() {
    var cc = country(), co = COUNTRIES[cc];
    var prodTtc = UNIT * S.qty, shipTtc = S.ship === "pickup" ? 0 : co.ship;
    var r = S.vat ? checkVat(S.vat, cc) : null, ex = !!(r && r.kind === "exempt");
    var prodHt = ht(prodTtc), shipHt = ht(shipTtc), base = prodTtc + shipTtc;
    var sub = ex ? prodHt : prodTtc, shp = ex ? shipHt : shipTtc, total = sub + shp;
    return { cc: cc, co: co, prodTtc: prodTtc, shipTtc: shipTtc, sub: sub, shp: shp, total: total, vat: ex ? 0 : base - (prodHt + shipHt), saved: base - total, exempt: ex, vatResult: r };
  }

  // ---------- header cart widget (real theme markup) ----------
  function header() {
    var empty = S.qty === 0, t = totals();
    $$(".elementor-cart__toggle .elementor-button-icon").forEach(function (el) { el.setAttribute("data-counter", String(S.qty)); });
    $$(".elementor-cart__toggle .elementor-button-text").forEach(function (el) { el.textContent = empty ? eur(0) : eur(UNIT * S.qty + COUNTRIES.BE.ship); });
  }

  // ---------- cart page ----------
  function cartPage() {
    function render() {
      var empty = S.qty === 0, prod = UNIT * Math.max(S.qty, 0), total = empty ? 0 : prod + COUNTRIES.BE.ship;
      $$('[data-when="has-items"]').forEach(function (el) { el.hidden = empty; });
      $$('[data-when="empty"]').forEach(function (el) { el.hidden = !empty; });
      var q = $("[data-qty]"); if (q) q.value = S.qty || 1;
      bind("lineTtc", eur(prod)); bind("prodTtc", eur(prod)); bind("cartTotal", eur(total));
      bind("cartVat", eur(empty ? 0 : total - (ht(prod) + ht(COUNTRIES.BE.ship))));
      // the real cart has no sticky bar on mobile, so the copy keeps it off (set CART_STICKY to true to try it)
      var st = $('[data-sticky="cart"]'); if (st) st.hidden = empty || !CART_STICKY;
      document.body.classList.toggle("bwp-has-sticky", !st.hidden);
      header(); save();
    }
    $$("[data-qty-step]").forEach(function (b) { b.addEventListener("click", function () { S.qty = Math.min(20, Math.max(1, S.qty + parseInt(b.getAttribute("data-qty-step"), 10))); render(); }); });
    var q = $("[data-qty]"); if (q) q.addEventListener("change", function () { var v = parseInt(q.value, 10); S.qty = isNaN(v) ? 1 : Math.min(20, Math.max(1, v)); render(); });
    var rm = $("[data-remove]"); if (rm) rm.addEventListener("click", function (e) { e.preventDefault(); S.qty = 0; render(); });
    var rs = $("[data-restore]"); if (rs) rs.addEventListener("click", function (e) { e.preventDefault(); S.qty = 1; render(); });
    var pr = $("[data-promo]"); if (pr) pr.addEventListener("click", function (e) { e.preventDefault(); pr.textContent = "Aperçu : les codes promo ne sont pas actifs ici."; });
    $$('a[href^="commande.html"]').forEach(function (a) { a.addEventListener("click", function () { if (a.href.indexOf("pay=paypal") > -1) { S.pay = "paypal"; save(); } }); });
    if (S.qty === 0) S.qty = 1;
    render();
  }

  // ---------- checkout page ----------
  function checkoutPage() {
    if (S.qty === 0) S.qty = 1;
    var tried = false, busy = false, timer = null;
    var guestFields = ["email", "first", "last", "company", "address", "zip", "city", "country", "phone"];

    // delivery rows are rendered into both slots (only one is visible per mode)
    function deliveryHtml(t) {
      var from = fmtD(addBiz(REF, t.co.min)), to = fmtD(addBiz(REF, t.co.max)), pick = fmtD(addBiz(REF, 1));
      function row(id, title, note, price) {
        var sel = S.ship === id;
        return '<div class="bwp-row is-tall' + (sel ? " is-selected" : "") + '" role="radio" tabindex="0" aria-checked="' + sel + '" data-ship="' + id + '">' +
          '<span class="bwp-rd"></span><span class="bwp-rb"><span class="bwp-rt">' + title + '</span><span class="bwp-muted bwp-small">' + note + '</span></span>' +
          '<span class="bwp-rr bwp-price">' + price + '</span></div>';
      }
      return '<div class="bwp-list" role="radiogroup" aria-label="Mode de livraison">' +
        row("home", t.co.carrier + ", livraison à domicile", "Livraison estimée du " + from + " au " + to, "<strong>" + eur(t.co.ship) + "</strong><small>TTC</small>") +
        row("pickup", "Click and collect", "Retrait gratuit, dès le " + pick, "<strong>Gratuit</strong>") + "</div>";
    }
    function payAvailable() {
      return $$(".bwp-pay [data-pay]").filter(function (r) {
        if (r.classList.contains("is-disabled")) return false;
        if (r.hasAttribute("data-saved") && (S.mode !== "existing" || S.removed.indexOf(r.getAttribute("data-pay")) > -1)) return false;
        return true;
      }).map(function (r) { return r.getAttribute("data-pay"); });
    }
    function currentPay() { var a = payAvailable(); return a.indexOf(S.pay) > -1 ? S.pay : a[0]; }

    function render() {
      var t = totals();
      // mode toggle
      $$("[data-set-mode]").forEach(function (b) { if (b.closest(".bwp-modebar")) b.setAttribute("aria-pressed", String(b.getAttribute("data-set-mode") === S.mode)); });
      $$(".bwp-main [data-mode]").forEach(function (el) {
        if (el.hasAttribute("data-saved")) el.hidden = S.mode !== "existing" || S.removed.indexOf(el.getAttribute("data-pay")) > -1;
        else el.hidden = el.getAttribute("data-mode") !== S.mode;
      });
      // existing client address
      bind("addrLine", ADDR[S.addr]);
      $$("[data-addr]").forEach(function (r) { var sel = r.getAttribute("data-addr") === S.addr; r.classList.toggle("is-selected", sel); r.setAttribute("aria-checked", String(sel)); });
      // delivery
      $$('[data-slot="delivery"]').forEach(function (slot) { slot.innerHTML = deliveryHtml(t); });
      $$("[data-ship]").forEach(function (r) { onActivate(r, function () { S.ship = r.getAttribute("data-ship"); render(); }); });
      // payment
      var pay = currentPay();
      $$(".bwp-pay [data-pay]").forEach(function (r) { var sel = r.getAttribute("data-pay") === pay; r.classList.toggle("is-selected", sel); r.setAttribute("aria-checked", String(sel)); });
      // VAT message
      var msg = $("[data-vat-msg]");
      if (busy) { msg.hidden = false; msg.className = "bwp-vmsg is-info"; msg.innerHTML = "Vérification VIES en cours\u2026"; }
      else if (t.vatResult) {
        var r = t.vatResult, cls = r.kind === "exempt" ? "is-ok" : r.kind === "keep" ? "is-info" : "is-bad";
        msg.hidden = false; msg.className = "bwp-vmsg " + cls;
        msg.innerHTML = "<b></b><span></span><br><button type=\"button\" class=\"bwp-link\" data-vat-clear>Retirer le numéro</button>";
        msg.querySelector("b").textContent = r.msg; msg.querySelector("span").textContent = r.sub;
        msg.querySelector("[data-vat-clear]").addEventListener("click", function () { S.vat = null; $("#vat-in").value = ""; render(); });
      } else if (msg.getAttribute("data-empty") === "1") { msg.hidden = false; msg.className = "bwp-vmsg is-bad"; msg.innerHTML = "<b>Saisissez un numéro de TVA.</b>"; }
      else msg.hidden = true;
      var vb = $("[data-vat-apply]"); vb.disabled = busy; vb.textContent = busy ? "Vérification" : "Appliquer";
      // totals
      bind("qtyLabel", "x" + S.qty); bind("prodLine", eur(t.exempt ? ht(t.prodTtc) : t.prodTtc));
      bind("itemsLabel", S.qty + " article" + (S.qty > 1 ? "s" : ""));
      bind("subLabel", t.exempt ? "Sous-total (HT)" : "Sous-total (TTC)"); bind("sub", eur(t.sub));
      bind("shipLabel", t.exempt ? "Livraison (HT)" : "Livraison (TTC)"); bind("ship", t.shp === 0 ? "Gratuit" : eur(t.shp));
      bind("totalLabel", t.exempt ? "Total HT" : "Total TTC"); bind("total", eur(t.total));
      bind("vat", eur(t.vat)); bind("saved", "\u2212" + eur(t.saved));
      $$('[data-when="exempt"]').forEach(function (el) { el.hidden = !t.exempt; });
      $$('[data-when="not-exempt"]').forEach(function (el) { el.hidden = t.exempt; });
      // guest validation display
      $$("[data-field]").forEach(function (f) {
        var k = f.getAttribute("data-field"), err = tried && S.mode === "guest" ? errors()[k] : "";
        f.classList.toggle("has-error", !!err); var e = f.querySelector(".bwp-er"); if (e) e.textContent = err || "";
      });
      header(); save();
    }
    function errors() {
      var g = S.guest, e = {};
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.email.trim())) e.email = "Saisissez une adresse e-mail valide.";
      if (!g.first.trim()) e.first = "Prénom requis.";
      if (!g.last.trim()) e.last = "Nom requis.";
      if (!g.address.trim()) e.address = "Adresse requise.";
      if (!g.zip.trim()) e.zip = "Code postal requis.";
      if (!g.city.trim()) e.city = "Ville requise.";
      return e;
    }
    function applyVat(v) {
      var m = $("[data-vat-msg]");
      if (!String(v).trim()) { S.vat = null; m.setAttribute("data-empty", "1"); render(); return; }
      m.removeAttribute("data-empty"); busy = true; render();
      clearTimeout(timer); timer = setTimeout(function () { busy = false; S.vat = v; render(); }, 650);
    }
    function placeOrder() {
      if (S.mode === "guest" && Object.keys(errors()).length) {
        tried = true; render();
        var f = $(".bwp-fld.has-error"); if (f) { f.scrollIntoView({ block: "center", behavior: "smooth" }); var i = f.querySelector("input"); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 300); }
        return;
      }
      S.pay = currentPay(); save();
      location.href = "confirmation.html";
    }

    // wire events
    $$("[data-set-mode]").forEach(function (b) { b.addEventListener("click", function () { S.mode = b.getAttribute("data-set-mode"); tried = false; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }); });
    var ta = $("[data-toggle-addr]"), list = $("[data-addr-list]");
    ta.addEventListener("click", function () { list.hidden = !list.hidden; ta.textContent = list.hidden ? "Modifier" : "Fermer"; });
    $$("[data-addr]").forEach(function (r) { onActivate(r, function () { S.addr = r.getAttribute("data-addr"); list.hidden = true; ta.textContent = "Modifier"; render(); }); });
    $$(".bwp-pay [data-pay]").forEach(function (r) { onActivate(r, function (e) { if (e.target.closest("[data-remove-card]") || r.classList.contains("is-disabled")) return; S.pay = r.getAttribute("data-pay"); render(); }); });
    $$("[data-remove-card]").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); S.removed.push(b.closest("[data-pay]").getAttribute("data-pay")); render(); }); });
    guestFields.forEach(function (k) {
      var el = $("#g-" + k); if (!el) return; el.value = S.guest[k] || (k === "country" ? "BE" : "");
      el.addEventListener(k === "country" ? "change" : "input", function () { S.guest[k] = el.value; if (k === "country") render(); else { save(); if (tried) render(); } });
    });
    var nw = $("#g-news"); nw.checked = !!S.guest.news; nw.addEventListener("change", function () { S.guest.news = nw.checked; save(); });
    $("[data-fill-example]").addEventListener("click", function () {
      var ex = { email: "lea.martin@exemple.be", first: "Léa", last: "Martin", address: "Avenue Louise 54", zip: "1050", city: "Ixelles" };
      for (var k in ex) { S.guest[k] = ex[k]; $("#g-" + k).value = ex[k]; } render();
    });
    var vin = $("#vat-in"); if (S.vat) vin.value = S.vat;
    $("[data-vat-apply]").addEventListener("click", function () { applyVat(vin.value); });
    vin.addEventListener("keydown", function (e) { if (e.key === "Enter") applyVat(vin.value); });
    $$("[data-vat-try]").forEach(function (b) { b.addEventListener("click", function () { vin.value = b.getAttribute("data-vat-try"); applyVat(vin.value); }); });
    $$("[data-place-order]").forEach(function (b) { b.addEventListener("click", placeOrder); });
    var tg = $("[data-sum-toggle]"), det = $("[data-sum-details]");
    tg.addEventListener("click", function () { var o = !det.classList.contains("is-open"); det.classList.toggle("is-open", o); tg.setAttribute("aria-expanded", String(o)); });
    // VAT box: in the summary on desktop, its own card above Paiement on mobile
    var vat = $("#bwp-vat"), home = $("[data-vat-home]"), slot = $('[data-slot="vat-mobile"]'), mq = window.matchMedia("(max-width: 991px)");
    function placeVat() {
      if (mq.matches) { if (!slot.firstChild) { var c = document.createElement("section"); c.className = "bwp-card"; slot.appendChild(c); } slot.firstChild.appendChild(vat); slot.hidden = false; }
      else { home.appendChild(vat); slot.hidden = true; }
    }
    (mq.addEventListener ? mq.addEventListener("change", placeVat) : mq.addListener(placeVat)); placeVat();
    document.body.classList.add("bwp-has-sticky");
    var q = new URLSearchParams(location.search).get("pay"); if (q) S.pay = q;
    render();
  }

  // ---------- confirmation page ----------
  function confirmPage() {
    var t = totals(), g = S.guest;
    var who = S.mode === "existing" ? "Marie Dupont, " + ADDR[S.addr] : (g.first + " " + g.last).trim() + ", " + g.address + ", " + g.zip + " " + g.city + ", " + COUNTRIES[g.country].name;
    var from = fmtD(addBiz(REF, t.co.min)), to = fmtD(addBiz(REF, t.co.max));
    bind("cMail", S.mode === "existing" ? "marie@exemple.be" : g.email);
    bind("cWho", who);
    bind("cShip", S.ship === "pickup" ? "Click and collect, retrait gratuit dès le " + fmtD(addBiz(REF, 1)) : t.co.carrier + ", livraison estimée du " + from + " au " + to + " (" + eur(t.co.ship) + " TTC)");
    bind("cPay", PAY_LABEL[S.pay] || "Nouvelle carte bancaire (Saferpay)");
    bind("cVat", t.exempt ? "0 % (autoliquidation), numéro " + t.vatResult.clean : "6 %, dont " + eur(t.vat));
    bind("cTotal", eur(t.total) + (t.exempt ? " HT" : " TTC"));
    $$("[data-mode]").forEach(function (el) { el.hidden = el.getAttribute("data-mode") !== S.mode; });
    var ca = $("[data-create-account]"); if (ca) ca.addEventListener("click", function () { ca.hidden = true; $("[data-account-note]").hidden = false; });
    var rs = $("[data-reset]"); if (rs) rs.addEventListener("click", function () { var mode = S.mode; S = JSON.parse(JSON.stringify(defaults)); S.mode = mode; save(); });
    header();
  }

  document.addEventListener("DOMContentLoaded", function () {
    // keep every cart link inside the preview
    $$('a[href*="bubblewaffle-delicias.be"][href*="panier"], a[href*="bubblewaffle-delicias.be"][href*="/commande"]').forEach(function (a) { a.setAttribute("href", "panier.html"); });
    if ($(".cart-grid")) cartPage();
    else if ($(".bwp-grid")) checkoutPage();
    else if ($(".bwp-confirm")) confirmPage();
    else header();
  });
})();
