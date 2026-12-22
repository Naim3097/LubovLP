# Lubov: Laser Hair Removal landing page

A standalone, static landing page for Meta ads traffic and organic search. It's built to be served at
**https://lubov.com.my/laser-hair-removal/**.

```
laser-hair-removal/          <- deploy this folder as-is
  index.html
  bm/index.html              Malay page, built from index.html (see "Malay page" below)
  assets/css/lp.css          page styles only (nothing global)
  assets/js/lp.js            WhatsApp links, UTM handling, tracking events, fade-ins
  assets/fonts/              Poppins, Inter, Cormorant Garamond (lubov.com.my's own files, trimmed to Latin)
  assets/img/                WebP images at 400–2400px wide, logo, favicons, OG image
_source/dev-server.js        local preview server (node _source/dev-server.js . 5173)
```

The page has no framework and no build step. Its only third-party requests are to Meta, for the Pixel.

---

## 1. Deploying

1. Upload the `laser-hair-removal/` folder to the web root of lubov.com.my, so `index.html` is served at `/laser-hair-removal/`.
   All asset paths are relative, so the page doesn't touch the existing `/assets/` folder or any other route.
2. Add the URL to the site's `sitemap.xml`:
   ```xml
   <url><loc>https://lubov.com.my/laser-hair-removal/</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
   ```
3. Check that `robots.txt` doesn't block `/laser-hair-removal/`. The page itself is set to `index, follow`.
4. Server headers: serve `assets/` with a long cache (`Cache-Control: public, max-age=31536000, immutable`) and `index.html` with `no-cache`.
   Enable gzip or Brotli for HTML, CSS and JS.
5. Add the page to the main site's navigation or footer ("Laser Hair Removal" currently links to `/lubov-signature-hub/#focused-hair-removal`).
   That gives it an internal link for SEO.
6. After going live, test the URL in Google's Rich Results Test and the Meta Sharing Debugger. Then run PageSpeed Insights on the live URL.

The CSS and JS links carry a version tag (`lp.css?v=8`, `lp.js?v=4`). Raise the number whenever either file changes, so browsers never mix a new page with an old cached stylesheet.

---

## 2. Tracking

### Configure

In the `<head>` of `index.html`:

```js
window.LUBOV_LP = { gtmId: "", metaPixelId: "1301175384776807", metaPixelMode: "direct" };
```

| Setting | What it does |
|---|---|
| `gtmId` | Google Tag Manager container ID (`GTM-XXXXXXX`). Nothing loads while it's empty. GA4 lives inside GTM. |
| `metaPixelMode: "direct"` + `metaPixelId` (in use) | The page loads the Pixel itself and fires PageView, ViewContent and Lead (when WhatsApp opens). It stays off on `localhost`, so local testing never reaches the live Pixel. |
| `metaPixelMode: "gtm"` | The Meta Pixel is set up as tags in GTM, listening to the dataLayer events below. **Use one mode only**, or every event is counted twice. |
| `appendCampaignRef: true` | Optional. Adds a campaign reference to the end of WhatsApp messages (see below). Off by default. |

### Events pushed to `dataLayer`

Every event carries `event_id` (unique, for Meta CAPI deduplication) and any stored `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `fbclid` and `gclid`.

| dataLayer event | When | Suggested Meta event | Suggested GA4 event | Conversion? |
|---|---|---|---|---|
| *(page load)* | Page loads | `PageView` (GTM All Pages trigger) | `page_view` (GA4 config tag) | No |
| `lp_view_offer` | Brazilian offer details are 60% visible (once per page view). Includes `value: 480, currency: MYR`. | `ViewContent` | `view_item` or custom `view_offer` | No |
| `lp_whatsapp_click` | Any WhatsApp button or link. Includes `cta_location` (`header`, `hero`, `hero_offer`, `brazilian_offer`, `other_areas`, `tried_before`, `journey`, `journey_question`, `faq_intro`, `final`, `final_question`, `floating`, `footer`), `cta_entry` (the button name Meta receives, below) and `cta_offer` (`general`, `brazilian`, `other_area`, `tried_before`, `question_skin`, `question_rm480`, `question_privacy`, `plain`). | — (the first tap per visitor goes to Meta as the custom event `LPTap`) | custom `whatsapp_click` | No |
| `lp_whatsapp_open` | WhatsApp opened after a tap: the page went into the background within 30 seconds. Same `cta_*` keys, plus `lead_counted` (true for the visitor's first, the one Meta counts). | `Lead` (only when `lead_counted` is true) | custom `whatsapp_open` | **Yes: counted as a Lead** |
| `lp_whatsapp_retry` | "Try again" in the note shown when WhatsApp didn't open. | — | — | No |
| `lp_faq_open` | A FAQ answer is opened. Includes `faq_question`. | — | custom `faq_open` | No |

**A Meta Lead counts when WhatsApp actually opens** after a tap, once per visitor every 7 days, so ads optimise for people who reach WhatsApp, not for every tap. The page knows WhatsApp opened because it goes into the background; it cannot see whether the message is then sent, so expect Meta's number to stay somewhat higher than the chats received. Comparing `LPTap` with `Lead` in Events Manager shows how many taps never reach WhatsApp.
After a tap, a short note says WhatsApp is opening and to tap Continue or Open if the phone asks. If the page is still showing 3 seconds later, it offers to try again, WhatsApp's own page, and the number.
In the Android Facebook, Instagram and Threads browsers, the page opens WhatsApp itself with `whatsapp://send/?phone=…&text=…` (the address WhatsApp's own page uses), which skips the WhatsApp web page those browsers otherwise show first. Everywhere else the link opens `wa.me` as before.
The Lead tells Meta which button was tapped, by position only, in `content_category`, never the question or treatment it was about; that detail stays in the dataLayer. Each counted Lead also sends a custom event `LPLead_<button>`, so Events Manager lists the Leads per button. Button names: `header`, `hero`, `hero_offer`, `offer`, `other_areas`, `tried_before`, `journey`, `journey_q1`–`journey_q3`, `faq`, `final`, `final_q1`–`final_q3`, `footer`, `floating`. The question buttons are numbered in page order: q1 skin, q2 RM480, q3 privacy. Meta's automatic button and page-text capture is turned off.
To report confirmed enquiries too, send a separate event through the **Meta Conversions API** once the team qualifies a chat: for example `Schedule` when the RM50 deposit is paid.

**GTM recipe:** create Custom Event triggers for `lp_view_offer`, `lp_whatsapp_click` and `lp_whatsapp_open` (Lead tag only when `lead_counted` is true).
Create Data Layer Variables for `event_id`, `cta_location`, `cta_entry`, `cta_offer` and the `utm_*` keys.
Map them to Meta tags (`ViewContent`, `Lead`, with `eventID = {{event_id}}`) and GA4 event tags.
Mark `whatsapp_click` as a GA4 key event only if you want enquiry intent reported. Label it that way, not as a sale.

### Malay page

`laser-hair-removal/bm/` is the Malay version. It shares the CSS, script, images and layout of the English page.
Don't edit `bm/index.html` by hand. After any change to `index.html`, or to change the Malay wording, edit `_source/build-bm.js` and run:

```
node _source/build-bm.js
```

Malay ads can keep linking to the English address: `vercel.json` sends any visit whose `utm_campaign` looks like `rm480-set1-bm…` to the Malay page, with its tags. On another host, set up the same redirect or link the ads to `/bm/` directly.

The build stops if any English text has no Malay version. The Malay WhatsApp messages are in `MESSAGES_BM` in `lp.js`.

### UTMs and the WhatsApp message

- UTMs and click IDs from the landing URL are kept in `sessionStorage` for the visit, and attached to every event.
- Every WhatsApp message from the page ends with `[LP]`, so the team can tell these chats apart (search the chat list for `[LP]`). It is set in `LABEL` in `lp.js`. After changing `LABEL` or the English messages, run `node _source/build-links.js && node _source/build-bm.js` to update the plain links in both pages.
- With `appendCampaignRef: true` and a `utm_campaign`, WhatsApp messages end with a short reference, e.g. `(Ref: meta / rm480-set1-bm)`. It is off by default because it makes the message look automated; Meta already reports which ad led to each tap.
- Meta gets one `Lead` per visitor every 7 days (the first time WhatsApp opens), not one per tap. Every tap still goes to the dataLayer as `lp_whatsapp_click`.
- **Offer-aware messages:** if the URL has `?offer=brazilian`, or `utm_campaign` / `utm_content` contains `rm480` or `brazilian`, every general CTA opens WhatsApp with the Brazilian RM480 message.
  This matches the ad the visitor tapped. Otherwise the general laser hair removal message is used.
  The Brazilian section's own button always uses the Brazilian message.

- **Shorter page for ad visitors:** if the URL (or the stored visit) has `utm_campaign`, `fbclid` or `gclid`, the "Also at Lubov" section is hidden. The footer keeps both links.
  `fbclid` is also added to unpaid Facebook and Instagram links, so those visitors get the shorter page too. Direct and unpaid search visitors see the full page.

Pre-filled messages are in `assets/js/lp.js` (`MESSAGES`). The WhatsApp number used is **+60 19-222 0833** (the ads number from the client brief).
The plain `wa.me` links in the HTML also work if JavaScript fails.

---

## 3. Design and behaviour

The page is styled to read as part of lubov.com.my rather than a separate template.

- **Type:** the main site's own fonts. Poppins 500 for headings, Inter for text, and Cormorant Garamond italic for one accent word in a few headings ("your skin", "privacy", "before", "honestly", "conversation"), as the main site does.
  Scale: H1 36–56px, H2 28–42px, H3 17–19px, lead 17–19px, body 16px, supporting text 14px. Buttons are uppercase Inter Bold with 8px corners, matching the site's buttons.
- **Layout rule:** text beside a photo is left-aligned; text standing on its own is centred. Below 900px everything is one column and centred. The exceptions are the FAQ, the Dr. Shi card and the short icon lists, which stay left-aligned because they're easier to read that way.
- **Icons:** one set, drawn for this page as `<symbol>`s at the top of `index.html` (24px grid, 1.5px line). They sit in a 56px circle (48px in the phone cards): cream with a navy line on light sections, gold on navy. Reuse a symbol with `<svg><use href="#i-…"/></svg>` rather than adding a different icon style.
- **Cards:** short points use the same `.tiles` component everywhere (icon, title, one or two lines). Corners are 24–28px on panels, 16px on cards and 8px on buttons.
- **Surfaces:** rounded photography (24px), white or cream panels on the ivory background, and translucent cards on the navy sections. There are no border accents, dash markers or hairline dividers.
- **Before/after slider** ("Shave, regrow, shave again."): drag, tap, or use the arrow keys. The two photos (`leg-before-*`, `leg-after-*`) are cropped to the same outline, so replace them as a pair. The caption says they're for illustration and that results vary.
- **Comparison:** a three-column table from 720px up, and two matching cards (`.versus`) on phones. The wording lives in both places, so change them together.
- **RM480 panel:** navy with a gold button, so it's the strongest block on the page. On phones, RM480 and the treatment photo both appear on the first screen (checked at 375 x 812).
- **Dr. Shi** is introduced by name and portrait in "A doctor looks at your skin before any laser does". The consultation photo moved to the final section.
- **Flow between sections:** the offer card sits across the bottom edge of the hero, and the centre photo overlaps the end of the navy section, the way the main site layers its panels.
- **Motion (subtle, and off for visitors who ask for reduced motion):** content fades up gently as it scrolls in from the bottom edge of the screen. The fade is tied to the scroll position rather than a timer, so nothing is ever hidden: whatever a visitor lands on is already fully shown (Chrome, Edge and Safari 26+; other browsers simply show everything).
  Photos show a blurred preview, then fade in when loaded; FAQ answers open smoothly (in browsers that support it; others open instantly); buttons lift slightly on hover.
  If the script fails to run within 4 seconds, the photos are shown without the fade.
- **Previewing:** open the page through the local server (`http://localhost:5173/laser-hair-removal/`), not by opening `index.html` as a file. A file preview may reuse an old stylesheet and doesn't run the page's script.
- **Floating WhatsApp button:** bottom right on every screen size, visible on every section. It reads "WhatsApp us" on phones and tablets whenever no full WhatsApp button is on screen, and shrinks to the icon when one is. On desktop the label appears on hover.
- **CTAs:** one main wording everywhere, "Chat with us on WhatsApp", plus "Ask about this offer" on the two Brazilian offer buttons. Each main CTA has a short reassurance line under it ("Ask anything first. There's no commitment to book.").
  CTAs sit in the header (desktop), hero, offer card, Brazilian offer, the "Tried laser before" panel, after the three steps, the FAQ intro, the final section and the floating button.
- **Ready-made questions:** three tappable questions sit under the three steps and in the final section. Each opens WhatsApp with that question already written, and is tracked separately.

If a photo is replaced, regenerate its blurred preview (a 20px-wide WebP as a data URL in the `--lqip` style on its `figure`), or delete that style to show a plain cream placeholder instead.

---

## 4. QA results (local, 15 Dec 2026, fifth version)

- **Lighthouse 13.8 (mobile):** Performance 100, Accessibility 100, Best Practices 100, SEO 100. FCP 0.8 s, LCP 1.5 s, TBT 20 ms, CLS 0.
- **Lighthouse 13.8 (desktop):** 100 / 100 / 100 / 100. FCP 0.2 s, LCP 0.3 s, TBT 0 ms, CLS 0.
- These are lab results on a local server. Re-test on the live URL; real-world Core Web Vitals depend on hosting and caching.
- **Viewports checked:** twelve widths from 320 to 1920 px. No horizontal overflow.
  Every main button label stays on one line from 320 px up, and the comparison table restacks on phones.
- **Checked:** all 17 WhatsApp links, their messages and their tracking events; the Brazilian switch and campaign reference from a campaign URL; "Also at Lubov" hidden for ad visitors (and after a reload) and shown to others; the floating button's label switching on a phone-size screen; all five FAQ answers opening by tap; visible focus rings on 48 keyboard stops; and nothing hidden for visitors who ask for reduced motion.
  There are no console errors, and the JSON-LD parses. **Not tested:** Safari, or a real phone.

### Images

Converted from the photos on lubov.com.my with sharp: WebP quality 72 (80 for the transparent portrait), at 640/768/960/1280/1600 px wide (reception photo up to 2100, with its perspective straightened).
The page serves them through `srcset`/`sizes`. The hero photo is preloaded on screens 900 px and wider, and has `fetchpriority="high"` so phones fetch it early too.
The two fonts the first screen needs most are preloaded, so they arrive before the first paint instead of swapping in afterwards.
