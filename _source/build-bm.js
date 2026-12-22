// Builds the Malay page (laser-hair-removal/bm/index.html) from the English one, so both always share the same layout.
// Edit the Malay wording here, never in bm/index.html. Run from the project root: node _source/build-bm.js
// If the English wording changes, this stops and names the line whose Malay needs updating.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const base = path.join(__dirname, "..", "laser-hair-removal");
let html = fs.readFileSync(path.join(base, "index.html"), "utf8").replace(/\r\n/g, "\n");
const script = fs.readFileSync(path.join(base, "assets/js/lp.js"), "utf8").replace(/\r\n/g, "\n");

/* ---------- 1. Lines that contain links or emphasis: matched as HTML ---------- */
const FRAGMENTS = [
  ["Less shaving, less waxing. Laser hair removal planned around <em>your&nbsp;skin.</em>",
   "Penat asyik shave dan wax? Cuba laser hair removal yang ikut <em>kulit&nbsp;you.</em>"],
  ["Shaving<br>and waxing", "Shave<br>dan wax"],
  ["Laser<br>at Lubov", "Laser<br>di Lubov"],
  ["Tried laser before and the hair <em>came back?</em>", "Pernah buat laser, tapi bulu <em>tumbuh balik?</em>"],
  ["Brazilian laser, with the <em>privacy</em> it deserves", "Laser Brazilian yang betul-betul jaga <em>privasi</em> you"],
  ["Thinking about another area? Lubov also offers laser hair removal for the face and body. <a", "Nak buat bahagian lain? Lubov juga ada laser hair removal untuk muka dan badan. <a"],
  ["A doctor looks at your skin <em>before</em> any laser does", "Doktor tengok kulit you <em>dulu</em>, baru mula laser"],
  ["A doctor who built the place she once needed and couldn't find. <a", "Doktor yang bina tempat yang dia sendiri pernah cari, tapi tak jumpa. <a"],
  ["What results look like, <em>honestly</em>", "Hasilnya macam mana? <em>Kami jujur je.</em>"],
  ["Guests also mention polite staff, a friendly doctor and gentle treatment. <a", "Tetamu lain pun sebut pasal staf yang sopan, doktor yang mesra dan rawatan yang lembut. <a"],
  // The review stays in its original English, word for word: a translation would no longer be the guest's own words.
  ["<blockquote class=\"reviews__quote\">", "<blockquote class=\"reviews__quote\" lang=\"en\">"],
  ["Protocols developed in-house: LubovClearSkin", "Rawatan yang Lubov bangunkan sendiri: LubovClearSkin"],
  ["LubovIntimate</a>, LubovLipLush and LubovSmoothEye.", "LubovIntimate</a>, LubovLipLush dan LubovSmoothEye."],
  ["Established protocols for <span class=\"nowrap\">anti-ageing</span>, stretch mark revision and acne (Twilight), delivered by our team.",
   "Rawatan untuk <span class=\"nowrap\">anti-ageing</span>, stretch mark dan jerawat (Twilight), dibuat oleh team kami."],
  ["Can't find your question? <a", "Soalan you tak ada di sini? <a"],
  ["Start with a <em>conversation</em>", "Jom <em>sembang</em> dulu"],
  ["<li><a href=\"bm/\" lang=\"ms\" hreflang=\"ms\">Bahasa Melayu</a></li>", "<li><a href=\"../\" lang=\"en\" hreflang=\"en\">English</a></li>"]
];

/* ---------- 2. Everything else: whole pieces of text, and alt / aria text ---------- */
const TEXT = {
  // Header and hero
  "Skip to content": "Terus ke kandungan",
  "Lubov Laser &amp; Aesthetic home": "Laman utama Lubov Laser &amp; Aesthetic",
  "Chat with us on WhatsApp": "Tanya kami di WhatsApp",
  "At Lubov in Mont Kiara, a female doctor checks your skin and hair first, then chooses the laser that suits you.":
    "Di Lubov, Mont Kiara, doktor perempuan akan tengok kulit dan bulu you dulu, baru pilih laser yang sesuai.",
  "Ask anything first. There's no commitment to book.": "Tanya je dulu. Tak wajib book.",
  "4.8 on Google, from 316 reviews": "4.8 di Google, daripada 316 review",
  "Why guests choose Lubov": "Kenapa pilih Lubov",
  "Doctor-led, every visit": "Rawatan diketuai doktor",
  "Female doctor and therapists": "Doktor dan terapis perempuan",
  "Private treatment rooms": "Bilik rawatan private",
  "Diode 808nm and Fotona HGL": "Diode 808nm dan Fotona HGL",
  "A Lubov practitioner performing laser hair removal on a guest's lower leg in a private treatment room":
    "Petugas Lubov membuat laser hair removal pada betis tetamu di bilik rawatan private",
  "Brazilian laser hair removal offer": "Offer laser hair removal Brazilian",
  "Brazilian laser hair removal": "Laser hair removal Brazilian",
  "6 sessions": "6 sesi",
  "Doctor consultation first": "Jumpa doktor dulu",
  "for 6 sessions": "untuk 6 sesi",
  "RM80 a session": "RM80 satu sesi",
  "Usual price RM2,700": "Harga biasa RM2,700",
  "Ask about this offer": "Tanya pasal offer ni",

  // Shave, regrow, shave again
  "Shave, regrow, shave again.": "Shave, tumbuh, shave lagi.",
  "Shaving and waxing only last until the hair grows back. If you're tired of the routine, you're not alone.":
    "Shave ke, wax ke, akhirnya bulu tumbuh balik juga. Kalau you dah penat dengan rutin ni, ramai lagi yang rasa macam tu.",
  "The same leg, smooth and free of visible hair": "Kaki yang sama, licin tanpa bulu yang nampak",
  "After": "Selepas",
  "A bent leg with visible dark hair": "Kaki yang dibengkokkan, dengan bulu gelap yang jelas nampak",
  "Before": "Sebelum",
  "Compare before and after": "Bandingkan sebelum dan selepas",
  "50% before, 50% after": "50% sebelum, 50% selepas",
  "Drag to compare. For illustration only; results vary from person to person.":
    "Leret untuk bandingkan. Gambar ilustrasi sahaja; hasil berbeza untuk setiap orang.",
  "The razor routine": "Asyik kena shave",
  "Smooth for a day or two, then stubble again.": "Licin sehari dua, lepas tu kasar balik.",
  "Wax after wax": "Wax, tunggu, wax lagi",
  "Waiting for regrowth, then the discomfort each time.": "Kena tunggu bulu panjang dulu, lepas tu tahan pedih setiap kali.",
  "Ingrowns and irritation": "Ingrown dan kulit meragam",
  "Red, bumpy or itchy skin after shaving or waxing.": "Kulit merah, berbintik atau gatal lepas shave atau wax.",
  "Laser that didn't last": "Dah buat laser, tumbuh balik",
  "Time and money spent, and the hair came back.": "Masa dan duit dah habis, tapi bulu datang balik.",
  "A wedding, a holiday, or just one less thing to think about. Whatever your reason, we'll talk it through with no pressure.":
    "Nak kahwin, nak bercuti, atau cuma malas nak fikir pasal bulu lagi. Apa pun sebabnya, kita bincang dulu. Tak ada paksaan.",

  // How it works
  "How laser hair removal works": "Macam mana laser hair removal berfungsi",
  "Shaving and waxing remove the hair you can see. Laser works on the follicle that grows it, so results build over a course of sessions.":
    "Shave dan wax cuma buang bulu yang nampak. Laser pula bertindak pada folikel, tempat bulu tu tumbuh. Sebab tu kena buat beberapa sesi, bukan sekali je.",
  "Light becomes heat": "Cahaya jadi haba",
  "Pigment in the hair absorbs the laser's light as heat, which reduces the follicle's ability to grow new hair.":
    "Pigmen dalam bulu serap cahaya laser dan tukar jadi haba. Haba ni kurangkan keupayaan folikel untuk tumbuhkan bulu baru.",
  "Sessions follow your hair": "Sesi ikut kitaran bulu",
  "Laser works on hair that's actively growing. Not all of it is at once, so your doctor spaces your sessions out.":
    "Laser bertindak pada bulu yang tengah aktif tumbuh. Bukan semua bulu tumbuh serentak, jadi doktor akan jarakkan sesi you.",
  "Hair grows back less": "Bulu makin kurang tumbuh",
  "Over a course, hair tends to return less, slower and finer. Your doctor checks your skin tone and hair colour first.":
    "Lepas beberapa sesi, bulu biasanya tumbuh makin kurang, makin lambat dan makin halus. Doktor akan tengok tona kulit dan warna bulu you dulu.",

  // Comparison (phone cards and table)
  "Shaving, waxing and laser compared": "Beza shave, wax dan laser",
  "What it does": "Caranya",
  "Cuts hair or pulls it out": "Potong atau cabut bulu",
  "Works on the follicle that grows the hair": "Bertindak pada folikel, tempat bulu tumbuh",
  "Regrowth": "Tumbuh balik",
  "Within days or weeks": "Dalam beberapa hari atau minggu",
  "Less, slower and finer over a course": "Makin kurang, makin lambat, makin halus lepas beberapa sesi",
  "Your routine": "Rutin you",
  "Repeat each time it grows back": "Ulang setiap kali bulu tumbuh",
  "A planned course, then less to manage": "Ikut pelan sesi, lepas tu makin senang nak jaga",
  "Your skin": "Kulit you",
  "Can cause bumps or ingrowns": "Boleh naik bintik atau ingrown",
  "Checked by a doctor first": "Doktor periksa dulu",
  "Shaving": "Shave",
  "Waxing": "Wax",
  "Laser": "Laser",
  "Cuts hair at the surface": "Potong bulu di permukaan",
  "Pulls hair from the root": "Cabut bulu dari akar",
  "Within days": "Dalam beberapa hari",
  "Within weeks": "Dalam beberapa minggu",
  "Every few days": "Setiap beberapa hari",
  "Regrow, then wax again": "Tunggu tumbuh, wax lagi",
  "Can cause bumps and ingrowns": "Boleh naik bintik dan ingrown",
  "Can cause redness and ingrowns": "Boleh jadi merah dan ingrown",

  // Tried laser before
  "Results depend on your skin, your hair and how treatment is planned. Here, a doctor assesses you first, then chooses the laser, settings and timing for you.":
    "Hasil laser bergantung pada kulit, bulu dan macam mana rawatan tu dirancang. Di sini, doktor periksa you dulu, baru pilih laser, setting dan jarak sesi yang sesuai.",
  "Tell us what you've tried, and we'll start from there.": "Cerita je apa yang you pernah cuba. Kita mula dari situ.",

  // Brazilian offer
  "Our approach to the intimate area is made for it, not treated as just another body area. You're always in a private room.":
    "Bahagian intim tak sama macam bahagian badan lain, jadi cara rawatannya pun khas. Semuanya dibuat dalam bilik private.",
  "Starts with a doctor consultation": "Mula dengan konsultasi doktor",
  "For women, by a female doctor and therapists": "Khas untuk wanita. Doktor dan terapis pun perempuan",
  "No need to shave before your first visit": "Tak payah shave sebelum datang kali pertama",
  "RM50 deposit to book, taken off the RM480": "Deposit RM50 untuk book, ditolak daripada RM480",
  "Slots are limited, so ask early for the day you want": "Slot terhad, jadi tanya awal untuk dapat hari yang you nak",
  "A Lubov therapist performing laser hair removal near the bikini line in a private treatment room":
    "Terapis Lubov membuat laser hair removal berhampiran garis bikini di bilik rawatan private",
  "Ask us about other areas": "Tanya pasal bahagian lain",

  // Why Lubov
  "Lubov is a doctor-led centre in Mont Kiara. Here's what that means for you.":
    "Lubov ialah pusat laser di Mont Kiara yang diketuai doktor. Apa maksudnya untuk you?",
  "Dr. Shi, founder of Lubov": "Dr. Shi, pengasas Lubov",
  "Dr. Shi": "Dr. Shi",
  "Founder of Lubov": "Pengasas Lubov",
  "Read the Lubov story": "Baca kisah Lubov",
  "A doctor first": "Jumpa doktor dulu",
  "Your doctor checks your skin, hair and history, then plans around you.":
    "Doktor periksa kulit, bulu dan sejarah rawatan you, baru rancang apa yang sesuai.",
  "Two lasers, many skin tones": "Dua laser, pelbagai tona kulit",
  "Diode 808nm or Fotona HGL, chosen for your skin, including Fitzpatrick types V and VI.":
    "Diode 808nm atau Fotona HGL, dipilih ikut kulit you, termasuk kulit gelap (Fitzpatrick V dan VI).",
  "Female team, private rooms": "Team perempuan, bilik private",
  "Women look after you throughout, discreetly and without rush.":
    "Dari mula sampai habis, perempuan yang jaga you. Privasi terjaga, tak kelam-kabut.",
  "Honest advice": "Nasihat yang jujur",
  "We measure progress by what changes for you, not by how many sessions you book.":
    "Yang penting perubahan pada you, bukan berapa banyak sesi you ambil.",
  "The reception at Lubov Laser &amp; Aesthetic in Solaris Mont Kiara": "Ruang penyambut tetamu Lubov Laser &amp; Aesthetic di Solaris Mont Kiara",
  "Our centre at Solaris Mont Kiara, where you're offered a drink before your consultation.":
    "Lubov di Solaris Mont Kiara. Duduk dulu, minum dulu, baru jumpa doktor.",

  // After you message us
  "What happens after you message us": "Apa jadi lepas you WhatsApp kami?",
  "Four simple steps, at your own pace.": "Empat langkah mudah, ikut rentak you.",
  "Send us a message": "Hantar mesej",
  "Ask anything on WhatsApp. There's no commitment to book.": "Tanya apa-apa je di WhatsApp. Tak wajib book.",
  "Choose a time": "Pilih masa",
  "When you're ready, we'll find a consultation slot that suits you.": "Bila dah ready, kami carikan slot konsultasi yang kena dengan masa you.",
  "Meet your doctor": "Jumpa doktor",
  "She listens first, then assesses your skin and hair. Allow 60 to 90 minutes.":
    "Doktor dengar cerita you dulu, lepas tu periksa kulit dan bulu. Ambil masa dalam 60 hingga 90 minit.",
  "Start your plan": "Mula rawatan",
  "Your doctor recommends what suits you, and we follow up after treatment.":
    "Doktor cadangkan apa yang sesuai, dan kami follow up lepas rawatan.",
  "Our team replies during opening hours.": "Kami balas pada waktu operasi.",
  "Not sure what to ask? Tap a question to start the chat.": "Tak tahu nak tanya apa? Tekan je salah satu soalan ni.",
  "Is laser suitable for my skin?": "Laser sesuai tak untuk kulit saya?",
  "What does the RM480 offer include?": "Offer RM480 tu termasuk apa?",
  "How private is the Brazilian treatment?": "Rawatan Brazilian tu private tak?",

  // Results and reviews
  "Less hair": "Bulu makin kurang",
  "Slower regrowth": "Tumbuh makin lambat",
  "Finer hair": "Bulu makin halus",
  "Smoother skin": "Kulit lebih licin",
  "Less time shaving": "Makin jarang shave",
  "Laser works gradually, and results vary from person to person. Your doctor reviews how your hair is responding as you go.":
    "Kesan laser nampak sikit demi sikit, dan hasil berbeza untuk setiap orang. Doktor akan tengok perubahan bulu you sepanjang rawatan.",
  "We don't show before-and-after photos of intimate treatments. Your privacy comes first.":
    "Kami tak tunjuk gambar sebelum dan selepas untuk rawatan intim. Privasi you yang utama.",
  "Guests on Google": "Kata tetamu di Google",
  "4.8 out of 5 stars": "4.8 daripada 5 bintang",
  "from 316 reviews, December 2026": "daripada 316 review, Disember 2026",
  "5-star Google review, laser hair removal guest": "Review 5 bintang di Google, daripada tetamu laser hair removal",
  "Read the reviews on Google": "Baca review di Google",

  // Also at Lubov
  "Also at Lubov": "Rawatan lain di Lubov",
  "Lubov is a laser and aesthetic centre for women. Something else on your mind? Ask about it in the same chat.":
    "Lubov ialah pusat laser dan estetik untuk wanita. Ada benda lain nak tanya? Tanya je dalam chat yang sama.",
  "Lubov Signature": "Lubov Signature",
  "Specialised treatments": "Rawatan khusus",

  // FAQ
  "Questions about laser hair removal": "Soalan pasal laser hair removal",
  "Ask us on WhatsApp": "Tanya kami di WhatsApp",
  "Does laser hair removal hurt?": "Sakit tak buat laser hair removal?",
  "Comfort varies with the area being treated and from person to person. Before starting, our team explains what you can expect. If you're worried about discomfort, just mention it during your consultation.":
    "Lain orang, lain rasanya. Bergantung juga pada bahagian yang dirawat. Sebelum mula, team kami akan terangkan apa yang you mungkin rasa. Kalau risau sakit, cakap je masa konsultasi.",
  "How much does it cost?": "Berapa harganya?",
  "Brazilian laser hair removal is RM480 for 6 sessions, which is RM80 a session (usual price RM2,700). It starts with a doctor consultation. For other areas, the price depends on the plan your doctor recommends, and our team explains it clearly before you decide.":
    "Laser Brazilian RM480 untuk 6 sesi, jatuh RM80 satu sesi (harga biasa RM2,700). Mula dengan konsultasi doktor. Untuk bahagian lain, harga ikut pelan yang doktor cadangkan, dan team kami akan terangkan dengan jelas sebelum you buat keputusan.",
  "When you book, a RM50 deposit holds your appointment and is deducted from your treatment. The deposit is non-refundable. We accept cash, card and bank transfer, and our team walks you through the booking details on WhatsApp.":
    "Masa book, ada deposit RM50 untuk simpan slot you. Deposit ni ditolak daripada harga rawatan, tapi tak boleh refund. Boleh bayar tunai, kad atau bank transfer. Team kami akan bantu urusan booking di WhatsApp.",
  "How many sessions will I need?": "Kena buat berapa sesi?",
  "It depends on your hair, your skin, the area and how you respond to treatment, so your doctor discusses a plan with you after your assessment. Our Brazilian offer covers a course of 6 sessions.":
    "Bergantung pada bulu, kulit, bahagian yang dirawat dan kesan rawatan pada you. Lepas periksa, doktor akan bincang pelan yang sesuai. Offer Brazilian kami untuk 6 sesi.",
  "Is it suitable for darker skin tones?": "Kulit gelap boleh buat laser tak?",
  "Lubov treats a wide range of skin types, including darker skin (Fitzpatrick types V and VI). We have a Diode 808nm laser and the Fotona HGL (high grade laser), and your doctor chooses the laser and settings for your skin after assessment.":
    "Lubov rawat pelbagai jenis kulit, termasuk kulit yang lebih gelap (Fitzpatrick jenis V dan VI). Kami ada laser Diode 808nm dan Fotona HGL (high grade laser). Lepas periksa, doktor akan pilih laser dan setting yang sesuai untuk kulit you.",
  "I have sensitive skin. Can I still have laser?": "Kulit saya sensitif. Boleh buat laser?",
  "We regularly see guests with sensitive skin and concerns such as irritation, ingrown hairs or folliculitis. Your doctor looks at your skin first and recommends the approach that suits it.":
    "Kami selalu jumpa tetamu yang kulitnya sensitif, atau ada masalah macam iritasi, ingrown hair dan folikulitis. Doktor akan tengok kulit you dulu, lepas tu cadangkan cara yang sesuai.",
  "Do I need to shave before my visit?": "Kena shave dulu ke sebelum datang?",
  "Not before your first visit. Our team will explain how to prepare for later sessions and how to look after the area in between.":
    "Untuk kali pertama, tak payah. Nanti team kami akan beritahu apa nak buat sebelum sesi seterusnya, dan macam mana nak jaga kulit antara sesi.",
  "How long does a visit take?": "Sekali datang ambil masa berapa lama?",
  "Your first visit, including the doctor consultation, usually takes 60 to 90 minutes. Our team can tell you how long later sessions take for your treatment area.":
    "Kali pertama, termasuk konsultasi doktor, biasanya ambil masa 60 hingga 90 minit. Untuk sesi seterusnya, masanya ikut bahagian yang dirawat. Team kami boleh beritahu.",
  "Is there any downtime?": "Ada downtime tak?",
  "It depends on your skin and how you respond. Before you go ahead, our team explains what you may notice afterwards and the aftercare to follow.":
    "Bergantung pada kulit you dan kesan rawatan. Sebelum mula, team kami akan terangkan apa yang you mungkin perasan lepas rawatan, dan macam mana nak jaga kulit.",
  "Will the hair be gone for good?": "Bulu akan hilang terus ke?",
  "Laser hair removal reduces hair rather than removing every hair for good, and results vary from person to person. Over a course, you may see less hair, slower regrowth and finer hair.":
    "Laser kurangkan bulu, bukan hilangkan semuanya buat selama-lamanya. Hasil pun berbeza untuk setiap orang. Lepas beberapa sesi, bulu mungkin makin kurang, makin lambat tumbuh dan makin halus.",
  "How do I know if laser is right for me?": "Macam mana nak tahu laser sesuai untuk saya?",
  "You don't need to know before you message us. Every first visit starts with a doctor consultation, where your doctor looks at your skin, hair and history and recommends what suits you.":
    "Tak perlu tahu pun sebelum WhatsApp kami. Kali pertama datang, you akan jumpa doktor dulu. Doktor tengok kulit, bulu dan sejarah rawatan you, lepas tu cadangkan apa yang sesuai.",

  // Final section
  "You don't need to know exactly what you want. Ask your questions, and we'll take it from there.":
    "Tak pasti nak buat apa pun tak apa. Tanya je dulu, yang lain nanti kami bantu.",
  "Free to ask. Our team replies during opening hours.": "Tanya je, percuma. Kami balas pada waktu operasi.",
  "Visit": "Alamat",
  "Get directions": "Buka Google Maps",
  "Opening hours": "Waktu operasi",
  "10:30am to 7pm, last appointment at 6pm. Closed on Tuesdays.": "10.30 pagi hingga 7 malam. Slot terakhir pukul 6 petang. Tutup hari Selasa.",
  "Call": "Telefon",
  "A Lubov doctor going through a skin analysis with a guest during a consultation": "Doktor Lubov menerangkan analisis kulit kepada tetamu semasa konsultasi",

  // Footer and floating button
  "A doctor-led laser and aesthetic centre for women in Mont Kiara, Kuala Lumpur.": "Pusat laser dan estetik untuk wanita di Mont Kiara, Kuala Lumpur. Diketuai doktor.",
  "Contact": "Hubungi kami",
  "Call:": "Telefon:",
  "Email:": "E-mel:",
  "More from Lubov": "Lagi tentang Lubov",
  "Home": "Laman utama",
  "Our story": "Kisah kami",
  "The centre": "Pusat kami",
  "Begin your journey": "Mula di sini",
  "Follow": "Ikuti kami",
  "The information on this page is general and isn't medical advice. Suitability for laser hair removal is assessed individually during a doctor consultation, and results vary from person to person.":
    "Maklumat di halaman ini adalah untuk panduan umum sahaja dan bukan nasihat perubatan. Kesesuaian laser hair removal dinilai untuk setiap individu semasa konsultasi doktor, dan hasil berbeza untuk setiap orang.",
  "&copy; 2026 Lubov Laser &amp; Aesthetic. All rights reserved.": "&copy; 2026 Lubov Laser &amp; Aesthetic. Hak cipta terpelihara.",
  "WhatsApp us": "WhatsApp kami"
};

/* ---------- 3. Page title, description and structured data ---------- */
const TITLE = "Laser Hair Removal di Mont Kiara, Kuala Lumpur | Lubov";
const DESCRIPTION = "Laser hair removal untuk wanita di Lubov, Mont Kiara. Doktor tengok kulit dan bulu you dulu, baru pilih laser yang sesuai.";
const HEAD = [
  ['<html lang="en-MY">', '<html lang="ms-MY">'],
  ["<title>Laser Hair Removal in Mont Kiara, Kuala Lumpur | Lubov</title>", `<title>${TITLE}</title>`],
  ['content="Doctor-led laser hair removal for women at Lubov, Mont Kiara. Your skin and hair are assessed first, then the doctor picks the laser that suits you. Chat with us on WhatsApp."', `content="${DESCRIPTION} Tanya kami di WhatsApp."`],
  ['property="og:title" content="Laser Hair Removal in Mont Kiara, Kuala Lumpur | Lubov"', `property="og:title" content="${TITLE}"`],
  ['property="og:description" content="Doctor-led laser hair removal for women. Your skin and hair are assessed first, then the doctor picks the laser that suits you."', `property="og:description" content="${DESCRIPTION}"`],
  ['content="A Lubov practitioner performing laser hair removal in a private treatment room"', 'content="Petugas Lubov membuat laser hair removal di bilik rawatan private"'],
  ['property="og:locale" content="en_MY"', 'property="og:locale" content="ms_MY"'],
  ['property="og:url" content="https://lubov.com.my/laser-hair-removal/"', 'property="og:url" content="https://lubov.com.my/laser-hair-removal/bm/"'],
  ['rel="canonical" href="https://lubov.com.my/laser-hair-removal/"', 'rel="canonical" href="https://lubov.com.my/laser-hair-removal/bm/"'],
  ['"name": "Laser Hair Removal in Mont Kiara, Kuala Lumpur | Lubov"', `"name": "${TITLE}"`],
  ['"description": "Doctor-led laser hair removal for women at Lubov, Mont Kiara. Your skin and hair are assessed first, then the doctor picks the laser that suits you."', `"description": "${DESCRIPTION}"`],
  ['"inLanguage": "en-MY"', '"inLanguage": "ms-MY"'],
  ['"description": "A doctor-led laser and aesthetic centre for women in Mont Kiara, Kuala Lumpur."', '"description": "Pusat laser dan estetik untuk wanita di Mont Kiara, Kuala Lumpur. Diketuai doktor."'],
  [`"description": "Doctor-led laser hair removal. Every course starts with a doctor consultation; the doctor chooses between a Diode 808nm laser and the Fotona HGL for each guest's skin and hair."`, '"description": "Laser hair removal yang diketuai doktor. Semuanya bermula dengan konsultasi; doktor memilih antara laser Diode 808nm dan Fotona HGL ikut kulit dan bulu setiap tetamu."'],
  ['"name": "Brazilian laser hair removal, 6 sessions"', '"name": "Laser hair removal Brazilian, 6 sesi"'],
  ['"position": 1, "name": "Home"', '"position": 1, "name": "Laman utama"']
];

/* ---------- Build ---------- */
const problems = [];
const pieces = (page) => {
  const body = page.slice(page.indexOf("<body>")).replace(/<!--[\s\S]*?-->/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
  const found = new Set();
  for (const m of body.matchAll(/>([^<]+)</g)) if (/[A-Za-z]/.test(m[1])) found.add(m[1].trim());
  for (const m of body.matchAll(/\s(?:alt|aria-label|aria-valuetext|title)="([^"]+)"/g)) found.add(m[1].trim());
  return found;
};
const englishPieces = pieces(html);

const swap = (from, to) => {
  if (!html.includes(from)) return problems.push("Not found in the English page: " + from.slice(0, 110));
  html = html.split(from).join(to);
};
HEAD.forEach(([from, to]) => swap(from, to));
FRAGMENTS.forEach(([from, to]) => swap(from, to));

const used = new Set();
const translate = (text) => {
  const key = text.trim();
  if (!Object.prototype.hasOwnProperty.call(TEXT, key)) return text;
  used.add(key);
  return text.replace(key, () => TEXT[key]);
};
const bodyAt = html.indexOf("<body>");
html = html.slice(0, bodyAt) + html.slice(bodyAt)
  .replace(/>([^<]+)</g, (m, text) => ">" + translate(text) + "<")
  .replace(/(\s(?:alt|aria-label|aria-valuetext)=")([^"]+)"/g, (m, start, text) => start + translate(text) + '"');
Object.keys(TEXT).filter((key) => !used.has(key)).forEach((key) => problems.push("Not found in the English page: " + key.slice(0, 110)));

// WhatsApp links: the Malay messages live in lp.js, next to the English ones.
const messages = vm.runInNewContext("(" + script.match(/var MESSAGES_BM = (\{[\s\S]*?\n  \});/)[1] + ")");
const label = script.match(/var LABEL = "([^"]*)"/)[1];
const encode = (text) => encodeURIComponent(text).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29");
html = html.replace(/<a\b[^>]*data-wa="([a-z_0-9]+)"[^>]*>/g, (tag, type) => {
  if (!messages[type]) problems.push("No Malay message for data-wa=" + type);
  return tag.replace(/(https:\/\/wa\.me\/\d+\?text=)[^"]+/, (m, start) => start + encode(messages[type] + label));
});

// The page sits one folder deeper, and its own structured data uses its own address.
html = html.replace(/(["\s,])assets\//g, "$1../assets/");
html = html.replace(/("(?:@id|url|item)": ")https:\/\/lubov\.com\.my\/laser-hair-removal\//g, "$1https://lubov.com.my/laser-hair-removal/bm/");
html = html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n<!-- Built by _source/build-bm.js from ../index.html. Change the wording there, not here. -->\n");

// Anything that reads the same in both pages must be a name, a number or an address.
const SAME = /^(Lubov( Signature)?|Lubov Laser &amp; Aesthetic|LubovClearSkin.*|LubovIntimate|Laser|Dr\. Shi|RM480|Instagram|Facebook|TikTok|WhatsApp:|anti-ageing|socmed\.lubov@gmail\.com|2-1, First Floor, Jalan Solaris 3,|Solaris Mont Kiara, 50480 Kuala Lumpur|“…they made sure I was comfortable and|well-informed|at every step\.”|[,\d\s%+().-]+)$/;
for (const piece of pieces(html)) if (englishPieces.has(piece) && !SAME.test(piece)) problems.push("Still in English: " + piece.slice(0, 110));

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
fs.mkdirSync(path.join(base, "bm"), { recursive: true });
fs.writeFileSync(path.join(base, "bm", "index.html"), html);
console.log("Built laser-hair-removal/bm/index.html");
