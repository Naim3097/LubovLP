/* Lubov – Laser Hair Removal landing page
   1. Builds the WhatsApp links (pre-filled message, offer-aware; a campaign reference only if switched on).
   2. Keeps UTM / click IDs for the session and attaches them to every tracking event.
   3. Pushes tracking events to the dataLayer (and to the Meta Pixel only in "direct" mode).
   4. Adds the gentle touches: images fade in once loaded and the header gains a shadow on scroll. (Sections fade in through CSS, tied to scrolling.)
   No dependencies. Every link works without this script, and nothing stays hidden if it fails to run. */
(function () {
  "use strict";


  var cfg = window.LUBOV_LP || {};
  var WA_NUMBER = "60192220833"; // Lubov's WhatsApp for ads (client brief, 14 Dec 2026)

  // Starts every WhatsApp message from this page, so the team can tell these chats apart at a glance.
  // The plain links in index.html carry the same label: change both together.
  var LABEL = "[LP] ";

  var MALAY = /^ms/i.test(document.documentElement.lang); // the Malay page (bm/) shares this file

  var MESSAGES_EN = {
    general: "Hi Lubov, I'm interested in laser hair removal. I'd like to know more about the treatment and whether it's suitable for me.",
    brazilian: "Hi Lubov, I'm interested in Brazilian laser hair removal (RM480 for 6 sessions). I'd like to know more and check whether it's suitable for me.",
    other_area: "Hi Lubov, I'd like to ask about laser hair removal for another area.",
    tried_before: "Hi Lubov, I've tried laser hair removal before and the hair came back. I'd like to ask what might suit me.",
    question_skin: "Hi Lubov, is laser hair removal suitable for my skin? I'd like to know how you check.",
    question_rm480: "Hi Lubov, what does the RM480 Brazilian laser offer include?",
    question_privacy: "Hi Lubov, how private is the Brazilian laser treatment? I'd like to know what to expect."
  };

  var MESSAGES_BM = {
    general: "Hi Lubov, saya berminat nak buat laser hair removal. Boleh saya tahu lebih lanjut, dan sesuai tak untuk saya?",
    brazilian: "Hi Lubov, saya berminat dengan laser Brazilian (RM480 untuk 6 sesi). Boleh saya tahu lebih lanjut, dan sesuai tak untuk saya?",
    other_area: "Hi Lubov, saya nak tanya pasal laser hair removal untuk bahagian lain.",
    tried_before: "Hi Lubov, saya pernah buat laser hair removal, tapi bulu tumbuh balik. Nak tanya apa yang sesuai untuk saya.",
    question_skin: "Hi Lubov, laser hair removal sesuai tak untuk kulit saya? Nak tahu macam mana doktor periksa.",
    question_rm480: "Hi Lubov, offer laser Brazilian RM480 tu termasuk apa ya?",
    question_privacy: "Hi Lubov, rawatan laser Brazilian tu private tak? Nak tahu macam mana prosesnya."
  };

  var MESSAGES = MALAY ? MESSAGES_BM : MESSAGES_EN;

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

  function pixelCustom(eventName, eventId) {
    if (pixelDirect && typeof window.fbq === "function") window.fbq("trackCustom", eventName, {}, { eventID: eventId });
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
    var message = LABEL + (MESSAGES[type] || MESSAGES.general);
    // Off unless appendCampaignRef is true: a reference code at the end made the message look automated. Meta already reports which ad led to each tap.
    if (cfg.appendCampaignRef === true && attribution.utm_campaign) {
      var ref = [attribution.utm_source, attribution.utm_campaign].filter(Boolean).join(" / ");
      message += "\n\n(Ref: " + ref + ")";
    }
    return message;
  }

  function whatsappUrl(type) {
    return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(messageFor(type));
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

  var waLinks = document.querySelectorAll("[data-wa]");
  Array.prototype.forEach.call(waLinks, function (link) {
    var type = link.getAttribute("data-wa");
    link.href = whatsappUrl(type);
    link.addEventListener("click", function () {
      // The first WhatsApp tap counts as a Meta "Lead", so ads can optimise for enquiries. It counts the tap, not a confirmed chat.
      var countLead = !leadAlreadyCounted();
      var entry = entryFor(link, type);
      var sent = track("lp_whatsapp_click", {
        cta_location: link.getAttribute("data-cta-location") || "unknown",
        cta_entry: entry,
        cta_offer: offerFor(type),
        link_url: link.href,
        lead_counted: countLead // false for repeat taps: a GTM Lead tag should fire only when this is true
      });
      // Meta is told which button started the enquiry (by position), not which question or treatment it was about.
      // The extra LPLead_<button> event fires with each counted Lead, so Events Manager lists the Leads per button.
      if (countLead) {
        pixel("Lead", { content_name: "WhatsApp enquiry", content_category: entry }, sent.event_id);
        pixelCustom("LPLead_" + entry, sent.event_id + "-entry");
        rememberLead();
      }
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
