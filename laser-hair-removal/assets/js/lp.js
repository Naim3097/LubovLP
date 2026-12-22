/* Lubov – Laser Hair Removal landing page
   1. Builds the WhatsApp links (pre-filled message, offer-aware; a campaign reference only if switched on), opens WhatsApp
      directly in the Android Facebook / Instagram / Threads browsers, and counts a Lead only once WhatsApp opens.
   2. Keeps UTM / click IDs for the session and attaches them to every tracking event.
   3. Pushes tracking events to the dataLayer (and to the Meta Pixel only in "direct" mode).
   4. Adds the gentle touches: images fade in once loaded and the header gains a shadow on scroll. (Sections fade in through CSS, tied to scrolling.)
   No dependencies. Every link works without this script, and nothing stays hidden if it fails to run. */
(function () {
  "use strict";


  var cfg = window.LUBOV_LP || {};
  var WA_NUMBER = "60192220833"; // Lubov's WhatsApp for ads (client brief, 14 Dec 2026)

  // Ends every WhatsApp message from this page, so the team can tell these chats apart at a glance.
  // At the end rather than the start, so the guest first reads a normal message.
  // The plain links in index.html carry the same label: change both together (node _source/build-links.js).
  var LABEL = " [LP]";

  var MALAY = /^ms/i.test(document.documentElement.lang); // the Malay page (bm/) shares this file

  // Short questions in the guest's own voice, easy to send as they are.
  var MESSAGES_EN = {
    general: "Hi Lubov, is laser hair removal suitable for me? When's the earliest slot?",
    brazilian: "Hi Lubov, is the RM480 Brazilian laser (6 sessions) still available? When's the earliest slot?",
    other_area: "Hi Lubov, I'd like to ask about laser hair removal for another area.",
    tried_before: "Hi Lubov, I've tried laser before and the hair came back. What would suit me?",
    question_skin: "Hi Lubov, is laser hair removal suitable for my skin?",
    question_rm480: "Hi Lubov, what does the RM480 Brazilian laser include?",
    question_privacy: "Hi Lubov, how private is the Brazilian laser treatment?"
  };

  var MESSAGES_BM = {
    general: "Hi Lubov, nak tanya, laser hair removal sesuai tak untuk saya? Bila slot paling awal?",
    brazilian: "Hi Lubov, nak tanya, laser Brazilian RM480 (6 sesi) tu ada lagi tak? Bila slot paling awal?",
    other_area: "Hi Lubov, nak tanya pasal laser hair removal untuk bahagian lain.",
    tried_before: "Hi Lubov, saya pernah buat laser tapi bulu tumbuh balik. Apa yang sesuai untuk saya?",
    question_skin: "Hi Lubov, laser hair removal sesuai tak untuk kulit saya?",
    question_rm480: "Hi Lubov, laser Brazilian RM480 tu termasuk apa ya?",
    question_privacy: "Hi Lubov, rawatan laser Brazilian tu private tak?"
  };

  // The note shown while WhatsApp opens, and the way back if it does not.
  var SHEET_EN = {
    title: "Opening WhatsApp…",
    hint: "If your phone asks, tap <strong>Continue</strong> or <strong>Open</strong>.",
    stuck: "WhatsApp didn't open?",
    retry: "Try again",
    page: "Open it through WhatsApp's page instead",
    number: "Or message us on WhatsApp at 019-222 0833.",
    close: "Close"
  };
  var SHEET_BM = {
    title: "Membuka WhatsApp…",
    hint: "Kalau ada popup, tekan <strong>Continue</strong> atau <strong>Open</strong>.",
    stuck: "WhatsApp tak terbuka?",
    retry: "Cuba lagi",
    page: "Buka melalui page WhatsApp",
    number: "Atau WhatsApp kami di 019-222 0833.",
    close: "Tutup"
  };

  var MESSAGES = MALAY ? MESSAGES_BM : MESSAGES_EN;
  var SHEET = MALAY ? SHEET_BM : SHEET_EN;

  // Facebook, Instagram and Threads on Android open wa.me links as WhatsApp's own web page first, which then asks to leave the app.
  // There the page opens WhatsApp itself, with the same whatsapp:// address WhatsApp's page uses, so the question comes straight away.
  var UA = navigator.userAgent || "";
  var ANDROID_IN_APP = /Android/i.test(UA) && /FB_IAB|FBAN|FBAV|Instagram|Barcelona/i.test(UA);

  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];
  var STORE_KEY = "lubov_lp_attribution";

  /* ---------- Attribution ---------- */
  function readAttribution() {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = {};
    var found = false;
    ATTR_KEYS.forEach(function (key) {
      var value = params.get(key);
      if (value) { fromUrl[key] = value.slice(0, 200); found = true; }
    });
    if (found) {
      try { sessionStorage.setItem(STORE_KEY, JSON.stringify(fromUrl)); } catch (e) { /* storage blocked */ }
      return fromUrl;
    }
    try { return JSON.parse(sessionStorage.getItem(STORE_KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  var attribution = readAttribution();
  var query = new URLSearchParams(window.location.search);

  // Ads for the Brazilian offer can link with ?offer=brazilian, or carry "rm480" (or "brazilian") in utm_campaign / utm_content.
  // Visitors from those ads get the Brazilian message on every general CTA, matching the ad they tapped.
  var offerHint = [query.get("offer"), attribution.utm_campaign, attribution.utm_content].join(" ");
  var brazilianTraffic = /brazilian|rm480/i.test(offerHint);

  /* ---------- Tracking ---------- */
  function newEventId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function track(eventName, data) {
    var payload = { event: eventName, event_id: newEventId() };
    var key;
    for (key in attribution) if (Object.prototype.hasOwnProperty.call(attribution, key)) payload[key] = attribution[key];
    for (key in data) if (Object.prototype.hasOwnProperty.call(data, key)) payload[key] = data[key];
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    return payload;
  }

  // Off on localhost, so testing the page on a computer never sends events to the live Pixel.
  var pixelDirect = cfg.metaPixelMode === "direct" && !!cfg.metaPixelId && !/^(localhost|127\.0\.0\.1|)$/.test(window.location.hostname);

  if (pixelDirect && !window.fbq) {
    /* Meta Pixel base code (only in "direct" mode; in "gtm" mode GTM loads it). */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("set", "autoConfig", false, cfg.metaPixelId); // only the events below are sent: no automatic button or page-text capture
    window.fbq("init", cfg.metaPixelId);
    window.fbq("track", "PageView");
  }

  function pixel(eventName, params, eventId) {
    if (pixelDirect && typeof window.fbq === "function") window.fbq("track", eventName, params, { eventID: eventId });
  }

  function pixelCustom(eventName, eventId, params) {
    if (pixelDirect && typeof window.fbq === "function") window.fbq("trackCustom", eventName, params || {}, { eventID: eventId });
  }

  // Short name for each WhatsApp button, by where it sits on the page. Question buttons are numbered in page order
  // (q1 skin, q2 RM480, q3 privacy) so Meta never receives the topic of the question.
  var ENTRY_NAMES = { brazilian_offer: "offer", faq_intro: "faq" };
  var QUESTION_NUMBERS = { question_skin: "q1", question_rm480: "q2", question_privacy: "q3" };
  function entryFor(link, type) {
    var location = link.getAttribute("data-cta-location") || "unknown";
    if (/_question$/.test(location)) return location.replace(/_question$/, "_" + (QUESTION_NUMBERS[type] || "q"));
    return ENTRY_NAMES[location] || location;
  }

  /* ---------- WhatsApp links ---------- */
  function messageFor(type) {
    if (type === "general" && brazilianTraffic) type = "brazilian";
    var message = MESSAGES[type] || MESSAGES.general;
    // Off unless appendCampaignRef is true: a reference code at the end made the message look automated. Meta already reports which ad led to each tap.
    if (cfg.appendCampaignRef === true && attribution.utm_campaign) {
      var ref = [attribution.utm_source, attribution.utm_campaign].filter(Boolean).join(" / ");
      message += "\n\n(Ref: " + ref + ")";
    }
    return message + LABEL;
  }

  function whatsappUrl(type) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(messageFor(type));
  }

  // The address WhatsApp's own page opens on Android (checked 22 Dec 2026), used directly in the Android app browsers.
  function whatsappAppUrl(type) {
    return "whatsapp://send/?phone=" + WA_NUMBER + "&text=" + encodeURIComponent(messageFor(type)) + "&type=phone_number&app_absent=0";
  }

  function offerFor(type) {
    return type === "general" && brazilianTraffic ? "brazilian" : type;
  }

  // Meta gets one Lead per visitor every 7 days, not one per tap, so the count stays close to the number of people enquiring.
  // Shared by the English and Malay pages (same site), so switching language does not count the same person twice.
  var LEAD_KEY = "lubov_lp_lead";
  var LEAD_DAYS = 7;
  var leadCountedHere = false;
  function leadAlreadyCounted() {
    if (leadCountedHere) return true;
    try {
      var at = Number(localStorage.getItem(LEAD_KEY) || 0);
      return at > 0 && Date.now() - at < LEAD_DAYS * 864e5;
    } catch (e) { return false; }
  }
  function rememberLead() {
    leadCountedHere = true;
    try { localStorage.setItem(LEAD_KEY, String(Date.now())); } catch (e) { /* storage blocked: still counted once on this page */ }
  }

  /* ---------- WhatsApp taps: a Lead counts only once WhatsApp opens ---------- */
  // When WhatsApp opens it covers the page, and the browser marks the page hidden. The Lead is counted then, if it happens
  // within 30 seconds of the tap (time enough to answer the phone's "leave this app?" question), so Meta learns from people
  // who reached WhatsApp, not from every tap. Whether the guest then sends the message can't be seen from the page.
  var OPEN_WINDOW = 30000;
  var STUCK_AFTER = 3000; // the "didn't open?" help appears if the page is still showing after this
  var opening = null;     // the tap waiting for WhatsApp to open
  var stuckTimer = 0;
  var tapSentHere = false;

  function goToWhatsApp(type, event) {
    if (!ANDROID_IN_APP) return; // everywhere else the link itself opens wa.me as before
    if (event) event.preventDefault();
    window.location.href = whatsappAppUrl(type);
  }

  function startOpening(type, entry, location) {
    opening = { type: type, entry: entry, location: location, at: Date.now() };
    showSheet(type);
    clearTimeout(stuckTimer);
    stuckTimer = setTimeout(function () { if (sheet && !sheet.hidden) sheetStuck.hidden = false; }, STUCK_AFTER);
  }

  function whatsappOpened() {
    if (!opening) return;
    var tap = opening;
    opening = null;
    clearTimeout(stuckTimer);
    if (Date.now() - tap.at > OPEN_WINDOW) return;
    var countLead = !leadAlreadyCounted();
    var sent = track("lp_whatsapp_open", {
      cta_location: tap.location,
      cta_entry: tap.entry,
      cta_offer: offerFor(tap.type),
      lead_counted: countLead // false when this visitor was already counted: a GTM Lead tag should fire only when this is true
    });
    // Meta is told which button started the enquiry (by position), not which question or treatment it was about.
    // The extra LPLead_<button> event fires with each counted Lead, so Events Manager lists the Leads per button.
    if (countLead) {
      pixel("Lead", { content_name: "WhatsApp enquiry", content_category: tap.entry }, sent.event_id);
      pixelCustom("LPLead_" + tap.entry, sent.event_id + "-entry");
      rememberLead();
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") whatsappOpened();
    else if (!opening) hideSheet(); // back from WhatsApp: the note has done its job
  });
  window.addEventListener("pagehide", whatsappOpened);
  window.addEventListener("pageshow", function (event) { if (event.persisted && !opening) hideSheet(); });

  /* The note shown while WhatsApp opens. If the page is still showing after a few seconds (the guest tapped "Go back",
     or the phone could not open WhatsApp), it offers another try, WhatsApp's own page, and the number. */
  var sheet = null, sheetStuck = null, sheetRetry = null, sheetPage = null;
  function buildSheet() {
    sheet = document.createElement("div");
    sheet.className = "wa-sheet";
    sheet.hidden = true;
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "WhatsApp");
    sheet.innerHTML =
      '<div class="wa-sheet__box">' +
        '<button class="wa-sheet__close" type="button" aria-label="' + SHEET.close + '">&times;</button>' +
        '<p class="wa-sheet__title" role="status">' + SHEET.title + "</p>" +
        '<p class="wa-sheet__hint">' + SHEET.hint + "</p>" +
        '<div class="wa-sheet__stuck" hidden>' +
          '<p class="wa-sheet__stuck-title">' + SHEET.stuck + "</p>" +
          '<a class="btn btn--gold wa-sheet__retry" target="_blank" rel="noopener">' +
            '<svg class="btn__icon" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg><span>' + SHEET.retry + "</span></a>" +
          (ANDROID_IN_APP ? '<a class="wa-sheet__page" target="_blank" rel="noopener">' + SHEET.page + "</a>" : "") +
          '<p class="wa-sheet__number">' + SHEET.number + "</p>" +
        "</div>" +
      "</div>";
    document.body.appendChild(sheet);
    sheetStuck = sheet.querySelector(".wa-sheet__stuck");
    sheetRetry = sheet.querySelector(".wa-sheet__retry");
    sheetPage = sheet.querySelector(".wa-sheet__page");
    sheet.querySelector(".wa-sheet__close").addEventListener("click", hideSheet);
    sheet.addEventListener("click", function (event) { if (event.target === sheet) hideSheet(); });
    document.addEventListener("keydown", function (event) { if (event.key === "Escape") hideSheet(); });
    sheetRetry.addEventListener("click", function (event) {
      var tap = opening || sheet.lastTap;
      track("lp_whatsapp_retry", { cta_location: tap.location, cta_entry: tap.entry });
      startOpening(tap.type, tap.entry, tap.location);
      goToWhatsApp(tap.type, event);
    });
  }
  function showSheet(type) {
    if (!sheet) buildSheet();
    sheet.lastTap = opening;
    sheetRetry.href = whatsappUrl(type);
    if (sheetPage) sheetPage.href = whatsappUrl(type);
    sheetStuck.hidden = true;
    sheet.hidden = false;
  }
  function hideSheet() {
    clearTimeout(stuckTimer);
    if (sheet) sheet.hidden = true;
  }

  var waLinks = document.querySelectorAll("[data-wa]");
  Array.prototype.forEach.call(waLinks, function (link) {
    var type = link.getAttribute("data-wa");
    link.href = whatsappUrl(type);
    link.addEventListener("click", function (event) {
      var entry = entryFor(link, type);
      var location = link.getAttribute("data-cta-location") || "unknown";
      var sent = track("lp_whatsapp_click", {
        cta_location: location,
        cta_entry: entry,
        cta_offer: offerFor(type),
        link_url: link.href
      });
      // A visitor's first tap is also sent to Meta as LPTap (not a conversion), so taps can be compared with Leads.
      if (!tapSentHere && !leadAlreadyCounted()) {
        tapSentHere = true;
        pixelCustom("LPTap", sent.event_id + "-tap", { content_category: entry });
      }
      startOpening(type, entry, location);
      goToWhatsApp(type, event);
    });
  });

  /* ---------- Floating button: shows its label on phones whenever no full WhatsApp button is on screen ---------- */
  var floating = document.querySelector(".wa-float");
  if (floating && "IntersectionObserver" in window) {
    var onScreen = [];
    var buttonObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var at = onScreen.indexOf(entry.target);
        if (entry.isIntersecting && at < 0) onScreen.push(entry.target);
        if (!entry.isIntersecting && at >= 0) onScreen.splice(at, 1);
      });
      floating.classList.toggle("is-labelled", onScreen.length === 0);
    });
    Array.prototype.forEach.call(document.querySelectorAll("main .btn[data-wa]"), function (button) { buttonObserver.observe(button); });
  }

  /* ---------- ViewContent: the Brazilian offer details were seen ---------- */
  var offerBlock = document.querySelector("[data-track-view]");
  if (offerBlock && "IntersectionObserver" in window) {
    var offerObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        offerObserver.disconnect();
        var sent = track("lp_view_offer", { content_name: "Brazilian laser hair removal", value: 480, currency: "MYR" });
        pixel("ViewContent", { content_name: "RM480 offer", value: 480, currency: "MYR" }, sent.event_id);
      });
    }, { threshold: 0.6 });
    offerObserver.observe(offerBlock);
  }

  /* ---------- FAQ engagement (insight only, not a conversion) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".faq__item"), function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      var summary = item.querySelector("summary");
      track("lp_faq_open", { faq_question: summary ? summary.textContent.trim() : "" });
    });
  });

  /* ---------- Before/after slider ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".ba"), function (slider) {
    var stage = slider.querySelector(".ba__stage");
    var range = slider.querySelector(".ba__range");
    var dragging = false, startX = 0;
    var set = function (value) {
      value = Math.max(0, Math.min(100, value));
      slider.style.setProperty("--pos", value + "%");
      range.value = Math.round(value);
      range.setAttribute("aria-valuetext", Math.round(value) + (MALAY ? "% sebelum, " : "% before, ") + Math.round(100 - value) + (MALAY ? "% selepas" : "% after"));
    };
    var follow = function (event) {
      var box = stage.getBoundingClientRect();
      set((event.clientX - box.left) / box.width * 100);
    };
    range.addEventListener("input", function () { set(Number(range.value)); });
    stage.addEventListener("pointerdown", function (event) {
      if (event.button) return;
      startX = event.clientX;
      dragging = event.pointerType !== "touch"; // on touch, wait for a sideways move so scrolling past never shifts it
      stage.setPointerCapture(event.pointerId);
      if (dragging) follow(event);
    });
    stage.addEventListener("pointermove", function (event) {
      if (!stage.hasPointerCapture(event.pointerId)) return;
      if (!dragging && Math.abs(event.clientX - startX) > 4) dragging = true;
      if (dragging) follow(event);
    });
    stage.addEventListener("pointerup", function (event) { follow(event); dragging = false; }); // a tap moves it too
    stage.addEventListener("pointercancel", function () { dragging = false; });
  });

  /* ---------- Images: fade in once loaded (the blurred preview shows until then) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".media img"), function (img) {
    var show = function () { img.classList.add("is-loaded"); };
    if (img.complete) show();
    else {
      img.addEventListener("load", show, { once: true });
      img.addEventListener("error", show, { once: true });
    }
  });

  window.__lubovLpReady = true; // the failsafe in <head> keeps the photo fade-ins only once this point is reached

  /* ---------- Header shadow once the page scrolls (desktop, where the header is sticky) ---------- */
  // Watches a small marker at the top of the page instead of reading the scroll position, so it never forces a layout.
  var header = document.querySelector(".site-header");
  if (header && "IntersectionObserver" in window) {
    var marker = document.createElement("div");
    marker.setAttribute("aria-hidden", "true");
    marker.style.cssText = "position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none;";
    document.body.insertBefore(marker, document.body.firstChild);
    new IntersectionObserver(function (entries) {
      header.classList.toggle("is-scrolled", !entries[0].isIntersecting);
    }).observe(marker);
  }
})();
