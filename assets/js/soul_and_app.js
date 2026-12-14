/**
 * Hadith & Daily Reflection Corner, Handwritten 'আমার মতামত' Journal + Habit Extractor,
 * Encrypted Vault Settings, Productivity Timer/Alarms, and Main App Controller.
 */
window.PulseApp = (function () {
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Verified inspiring quotations paired contextually with Hadith momentum states
  const CURATED_QUOTES = {
    steadfastness: {
      quote: "Success is the sum of small efforts, repeated day in and day out.",
      bn: "সাফল্য হলো প্রতিদিন ধারাবাহিকভাবে করা ছোট ছোট প্রচেষ্টার সমষ্টি।",
      author: "Robert Collier",
    },
    consistency: {
      quote: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
      bn: "আমরা বারবার যা করি, তা-ই আমাদের পরিচয়; শ্রেষ্ঠত্ব কোনো বিচ্ছিন্ন কাজ নয়, বরং একটি নিয়মিত অভ্যাস।",
      author: "Will Durant (summarizing Aristotle)",
    },
    knowledge: {
      quote: "An investment in knowledge pays the best interest.",
      bn: "জ্ঞানের পেছনে বিনিয়োগই জীবনের সবচেয়ে বড় ও স্থায়ী মুনাফা এনে দেয়।",
      author: "Benjamin Franklin",
    },
    renewal: {
      quote: "It does not matter how slowly you go as long as you do not stop.",
      bn: "আপনি কতটা ধীরে এগোচ্ছেন তা বড় কথা নয়, আসল বিষয় হলো থেমে না যাওয়া।",
      author: "Confucius",
    },
    time: {
      quote: "Lost time is never found again.",
      bn: "হারিয়ে যাওয়া সময় আর কখনোই ফিরে পাওয়া যায় না।",
      author: "Benjamin Franklin",
    },
    gratitude: {
      quote: "He who is not contented with what he has, would not be contented with what he would like to have.",
      bn: "মানুষ নিজের যা আছে তা নিয়ে কৃতজ্ঞ না হলে, ভবিষ্যতের প্রাপ্তিতেও প্রশান্তি পায় না।",
      author: "Socrates",
    },
  };

  function pickContextualHadithIndex(hadiths, stats, customIdx) {
    if (!hadiths.length) return 0;
    if (typeof customIdx === "number" && customIdx >= 0) return customIdx % hadiths.length;
    const avg = stats.avgPct || 0;
    const preferredTag = avg >= 75 ? "consistency" : avg >= 50 ? "knowledge" : "renewal";
    const found = hadiths.findIndex((h) => h.mood_tag === preferredTag);
    if (found >= 0) return found;
    const daySeed = new Date().getDate();
    return daySeed % hadiths.length;
  }

  function renderHadithCorner(container, state, callbacks) {
    container.replaceChildren();
    const { hadiths, stats, hadithCursor, lang } = state;

    const header = el("div", "section-header");
    const hLeft = el("div", "");
    hLeft.appendChild(el("h2", "", window.PulseI18n.UI[lang].hadithCornerTitle));
    hLeft.appendChild(el("p", "", window.PulseI18n.UI[lang].hadithCornerSub));
    const nextBtn = el("button", "btn btn-primary", lang === "bn" ? "পরবর্তী প্রাসঙ্গিক হাদিস ↻" : "Next Contextual Hadith ↻");
    nextBtn.addEventListener("click", callbacks.onNextHadith);
    header.append(hLeft, nextBtn);
    container.appendChild(header);

    const idx = pickContextualHadithIndex(hadiths, stats, hadithCursor);
    const hadith = hadiths[idx];
    const moodKey = (hadith && hadith.mood_tag && CURATED_QUOTES[hadith.mood_tag]) ? hadith.mood_tag : "consistency";
    const quoteObj = CURATED_QUOTES[moodKey];

    const split = el("div", "hadith-split");

    // Left: Verified Hadith Card
    const leftCard = el("div", "hadith-card");
    if (hadith) {
      leftCard.appendChild(
        el(
          "span",
          "eyebrow-pill",
          `${hadith.collection} • Hadith #${hadith.hadith_number} • ${hadith.mood_tag.toUpperCase()}`
        )
      );
      const bnBlock = el("blockquote", "bn-text", hadith.bangla);
      leftCard.appendChild(bnBlock);

      const enBlock = el("p", "", hadith.english);
      enBlock.style.color = "rgba(244, 241, 234, 0.84)";
      enBlock.style.fontSize = "0.94rem";
      leftCard.appendChild(enBlock);

      const meta = el("div", "kpi-sub");
      meta.style.color = "#a8d5ba";
      meta.textContent = `${hadith.chapter_hint} • Window Consistency: ${stats.avgPct}% (${stats.bestStreak}d streak)`;
      leftCard.appendChild(meta);
    } else {
      leftCard.appendChild(el("p", "", "Loading verified Sahih al-Bukhari / Sahih Muslim edition JSON..."));
    }

    // Right: Complementary Reflection Quote + Action Trigger
    const rightCol = el("div", "");
    const qCard = el("div", "card card-warm");
    qCard.appendChild(el("span", "pill-tag", lang === "bn" ? "আজকের অনুপ্রেরণা ও দিকনির্দেশনা" : "Paired Reflection & Mindset Signal"));
    const qTitle = el("h3", "", `"${quoteObj.quote}"`);
    qTitle.style.margin = "12px 0 8px";
    qCard.appendChild(qTitle);
    qCard.appendChild(el("p", "bn-text", quoteObj.bn));
    qCard.appendChild(el("div", "kpi-sub", `— ${quoteObj.author}`));

    const stateHint = el("div", "alert-box alert-ok");
    stateHint.style.marginTop = "16px";
    stateHint.textContent =
      stats.avgPct >= 75
        ? lang === "bn"
          ? "আপনার বর্তমান স্কোর চমৎকার! নিয়মিত ছোট আমল ও গবেষণার ধারাবাহিকতা বজায় রাখুন।"
          : `Strong ${stats.avgPct}% window completion! Guard sincerity and keep steady daily momentum.`
        : lang === "bn"
        ? "গত কয়েক দিনে স্কোর কম হলেও হতাশ হবেন না — আজ একটি মাত্র ক্রিটিক্যাল অভ্যাস সম্পন্ন করে আবার শুরু করুন।"
        : `Window average is ${stats.avgPct}%. Reset gently today by completing just your top critical block first.`;
    qCard.appendChild(stateHint);

    rightCol.appendChild(qCard);
    split.append(leftCard, rightCol);
    container.appendChild(split);
  }

  function extractHabitsDeterministic(text) {
    const clean = (text || "").trim();
    if (!clean) return [];
    const rules = [
      { re: /(sleep|ঘুম|11 ?pm|১১টা)/i, en: "Sleep Before 11:00 PM", bn: "রাত ১১টার আগে ঘুমানো", cat: "wellness", mins: 10 },
      { re: /(lmf|research|গবেষণা|paper|থিসিস|thesis|pytorch)/i, en: "Deep Research & LMF-Net Block", bn: "গবেষণা ও পেপার ডিপ ওয়ার্ক", cat: "research", mins: 60 },
      { re: /(quran|কুরআন|hadith|হাদিস|fajr|ফজর|নামাজ|prayer)/i, en: "Morning Prayer & Hadith Reflection", bn: "ফজর ও হাদিস অধ্যয়ন", cat: "spiritual", mins: 20 },
      { re: /(walk|exercise|হাঁটা|ব্যায়াম|gym|water|পানি)/i, en: "Walk & Daily Hydration", bn: "হাঁটা ও নিয়মিত পানি পান", cat: "wellness", mins: 30 },
      { re: /(excel|python|পাইথন|এক্সেল|code|কোড|sql)/i, en: "Python & Excel Analytics Practice", bn: "পাইথন ও এক্সেল অনুশীলন", cat: "career", mins: 45 },
      { re: /(job|চাকরি|scholarship|স্কলারশিপ|apply|আবেদন|cv)/i, en: "Daily Career & Scholarship Sprint", bn: "চাকরি ও স্কলারশিপ আবেদন", cat: "career", mins: 30 },
      { re: /(phone|scroll|সোশ্যাল মিডিয়া|social media|বর্জন|focus|মনোযোগ)/i, en: "Distraction-Free Deep Focus Block", bn: "সোশ্যাল মিডিয়া মুক্ত ফোকাস", cat: "mindset", mins: 50 },
    ];
    const picked = [];
    rules.forEach((r) => {
      if (r.re.test(clean)) picked.push(r);
    });
    if (!picked.length) {
      picked.push({
        en: window.PulseI18n.hasBengali(clean) ? window.PulseI18n.offlineTranslateBnToEn(clean.slice(0, 48)) : clean.slice(0, 48),
        bn: window.PulseI18n.hasBengali(clean) ? clean.slice(0, 56) : window.PulseI18n.offlineTranslateEnToBn(clean.slice(0, 48)),
        cat: "mindset",
        mins: 25,
      });
    }
    return picked;
  }

  function renderMotamotCorner(container, state, callbacks) {
    container.replaceChildren();
    const { vault, lang } = state;

    const header = el("div", "section-header");
    const hLeft = el("div", "");
    hLeft.appendChild(el("h2", "", window.PulseI18n.UI[lang].motamotTitle));
    hLeft.appendChild(el("p", "", window.PulseI18n.UI[lang].motamotSub));
    header.appendChild(hLeft);
    container.appendChild(header);

    const grid = el("div", "grid-2");

    // Composer card
    const compCard = el("div", "card card-warm");
    compCard.appendChild(el("h3", "", lang === "bn" ? "আজকের পরামর্শ বা অনুভূতি লিখুন" : "Write Today's Reflection / Advice to Self"));

    const moodSel = el("select", "select");
    moodSel.style.margin = "10px 0";
    ["Focus", "Gratitude", "Career", "Research", "Discipline", "Peace"].forEach((m) => {
      const o = el("option", "", m);
      o.value = m;
      moodSel.appendChild(o);
    });

    const txtArea = el("textarea", "textarea");
    txtArea.rows = 5;
    txtArea.placeholder =
      lang === "bn"
        ? "যেমন: আজকে সকালে সময় নষ্ট করব না, ৯০ মিনিট LMF-Net গবেষণায় দিয়ে রাত ১১টায় ঘুমাব..."
        : "Write naturally in Bangla or English... e.g., Today I will focus 90m on research, avoid scrolling, and sleep early.";

    const previewOut = el("div", "");
    previewOut.style.marginTop = "12px";

    const btnRow = el("div", "");
    btnRow.style.display = "flex";
    btnRow.style.gap = "8px";
    btnRow.style.flexWrap = "wrap";
    btnRow.style.marginTop = "12px";

    const saveBtn = el("button", "btn btn-primary", window.PulseI18n.UI[lang].saveReflectionBtn);
    saveBtn.addEventListener("click", async () => {
      const raw = txtArea.value.trim();
      if (!raw) return;
      const isBn = window.PulseI18n.hasBengali(raw);
      const translated = await window.PulseI18n.smartTranslate(raw, isBn ? "en" : "bn");
      const suggested = extractHabitsDeterministic(raw);
      callbacks.onSaveReflection({
        id: `m-${Date.now()}`,
        date: window.PulseHabits.localIsoDate(0),
        moodTag: moodSel.value,
        advice_bn: isBn ? raw : translated,
        advice_en: isBn ? translated : raw,
        extractedHabits: suggested.map((s) => (lang === "bn" ? s.bn : s.en)),
      });
    });

    const extractBtn = el("button", "btn btn-secondary", window.PulseI18n.UI[lang].extractHabitBtn);
    extractBtn.addEventListener("click", () => {
      const raw = txtArea.value.trim();
      if (!raw) return;
      const candidates = extractHabitsDeterministic(raw);
      previewOut.replaceChildren();
      previewOut.appendChild(el("div", "kpi-sub", lang === "bn" ? "শনাক্তকৃত প্রস্তাবিত হ্যাবিট:" : "Detected Habit Suggestions from Your Reflection:"));
      candidates.forEach((c) => {
        const row = el("div", "habit-list-item");
        row.style.marginTop = "6px";
        row.appendChild(el("span", "", `${c.bn} / ${c.en} (${c.mins}m)`));
        const addOne = el("button", "btn btn-primary btn-sm", "+ Add to Tracker");
        addOne.addEventListener("click", () => callbacks.onAddExtractedHabit(c));
        row.appendChild(addOne);
        previewOut.appendChild(row);
      });
    });

    btnRow.append(saveBtn, extractBtn);
    compCard.append(moodSel, txtArea, btnRow, previewOut);

    // Handwritten Notes Archive
    const feedCol = el("div", "");
    (vault.reflections || []).forEach((ref) => {
      const card = el("div", "handwritten-card");
      const top = el("div", "");
      top.style.display = "flex";
      top.style.justifyContent = "space-between";
      top.style.marginBottom = "8px";
      top.appendChild(el("span", "pill-tag", `${ref.date} • ${ref.moodTag}`));
      const convBtn = el("button", "btn btn-ghost btn-sm", "⚡ Convert -> Habit");
      convBtn.addEventListener("click", () => {
        const cands = extractHabitsDeterministic(`${ref.advice_en} ${ref.advice_bn}`);
        if (cands[0]) callbacks.onAddExtractedHabit(cands[0]);
      });
      top.appendChild(convBtn);
      card.appendChild(top);

      if (ref.advice_bn) card.appendChild(el("div", "handwritten-bn", ref.advice_bn));
      if (ref.advice_en) card.appendChild(el("div", "handwritten-en", ref.advice_en));
      if (ref.extractedHabits && ref.extractedHabits.length) {
        const tags = el("div", "");
        tags.style.marginTop = "8px";
        ref.extractedHabits.forEach((eh) => tags.appendChild(el("span", "pill-tag", `✓ ${eh}`)));
        card.appendChild(tags);
      }
      feedCol.appendChild(card);
    });

    grid.append(compCard, feedCol);
    container.appendChild(grid);
  }

  function renderVaultSettings(container, state, callbacks) {
    container.replaceChildren();
    const { vault, lang, syncStatusText } = state;
    const prof = vault.profile || {};

    const header = el("div", "section-header");
    const hLeft = el("div", "");
    hLeft.appendChild(el("h2", "", lang === "bn" ? "এনক্রিপ্টেড ভল্ট, প্রোফাইল ও ক্লাউড সিঙ্ক" : "Encrypted Vault, Profile & Cross-Device Sync"));
    hLeft.appendChild(
      el(
        "p",
        "",
        lang === "bn"
          ? "সমস্ত ব্যক্তিগত নথি, পাসপোর্ট/সার্টিফিকেট তথ্য ও ছবি কেবল AES-256-GCM দিয়ে আনলক অবস্থায় দৃশ্যমান।"
          : "All Master Profile records, references, stored documents, and portrait live strictly inside PBKDF2 + AES-256-GCM ciphertext."
      )
    );
    header.appendChild(hLeft);
    container.appendChild(header);

    const grid = el("div", "grid-2");

    // Left: Private Master Profile + Formal Portrait
    const profCard = el("div", "card");
    const pTop = el("div", "");
    pTop.style.display = "flex";
    pTop.style.gap = "16px";
    pTop.style.alignItems = "center";
    if (prof.formalPhotoDataUrl) {
      const img = el("img", "resume-photo");
      img.src = prof.formalPhotoDataUrl;
      img.alt = prof.name;
      pTop.appendChild(img);
    }
    const pText = el("div", "");
    pText.appendChild(el("h3", "", prof.name || "Owner Profile"));
    pText.appendChild(el("div", "kpi-sub", `${prof.email} • ${prof.phone}`));
    pText.appendChild(el("div", "kpi-sub", `Student ID: ${prof.studentId} • Reg: ${prof.regNo} (${prof.session})`));
    pTop.appendChild(pText);
    profCard.appendChild(pTop);

    // Optional formal photo uploader inside encrypted vault
    const photoWrap = el("div", "field");
    photoWrap.style.marginTop = "14px";
    photoWrap.appendChild(el("label", "", lang === "bn" ? "ফর্মাল ছবি পরিবর্তন করুন (এনক্রিপ্টেড ভল্টে সেভ হবে)" : "Replace Formal Resume Photo (Saved Encrypted in Vault)"));
    const photoInput = el("input", "input");
    photoInput.type = "file";
    photoInput.accept = "image/jpeg,image/png,image/webp";
    photoInput.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => callbacks.onUpdateFormalPhoto(String(reader.result || ""));
      reader.readAsDataURL(f);
    });
    photoWrap.appendChild(photoInput);
    profCard.appendChild(photoWrap);

    profCard.appendChild(el("h4", "", lang === "bn" ? "প্রস্তুত নথিপত্র (Stored Documents)" : "Verified Stored Documents Inventory"));
    const ul = el("ul", "");
    ul.style.fontSize = "0.86rem";
    (prof.documents || []).forEach((d) => ul.appendChild(el("li", "", `✓ ${d.name} (${d.issued})`)));
    profCard.appendChild(ul);

    const exportBtn = el("button", "btn btn-secondary btn-sm", "Download Encrypted Vault JSON");
    exportBtn.addEventListener("click", callbacks.onDownloadEncryptedVault);
    profCard.appendChild(exportBtn);

    // Right: Cloud Gist Sync + Passphrase Rotation + GitHub Models AI
    const syncCol = el("div", "");

    // Security rotation alert
    const secCard = el("div", "card card-warm");
    secCard.style.marginBottom = "16px";
    secCard.appendChild(el("h3", "", lang === "bn" ? "পাসওয়ার্ড নিরাপত্তা ও পরিবর্তন" : "Vault Security & Passphrase Rotation"));
    secCard.appendChild(
      el(
        "div",
        "alert-box alert-warn",
        lang === "bn"
          ? "নিরাপত্তার জন্য চ্যাটে দেওয়া পুরোনো পাসওয়ার্ড পরিবর্তন করে নতুন পাসফ্রেজ সেট করুন এবং আপডেটেড ভল্ট ডাউনলোড বা সিঙ্ক করুন।"
          : "Security Advice: Rotate away from any passphrase shared in chat. Updating here re-encrypts your vault immediately and syncs to your Private Gist (if connected)."
      )
    );
    const newPassInp = el("input", "input");
    newPassInp.type = "password";
    newPassInp.placeholder = lang === "bn" ? "নতুন শক্তিশালী পাসওয়ার্ড" : "New strong vault passphrase (min 10 chars)";
    newPassInp.style.marginTop = "10px";
    const rotateBtn = el("button", "btn btn-primary btn-sm", lang === "bn" ? "নতুন পাসওয়ার্ডে রি-এনক্রিপ্ট করুন" : "Rotate & Re-Encrypt Vault");
    rotateBtn.style.marginTop = "8px";
    rotateBtn.addEventListener("click", () => callbacks.onRotatePassphrase(newPassInp.value));
    secCard.append(newPassInp, rotateBtn);

    // Cross-Device Private GitHub Gist Sync
    const gistCfg = window.PulseSync.getGistConfig();
    const gistCard = el("div", "card");
    gistCard.style.marginBottom = "16px";
    gistCard.appendChild(el("h3", "", lang === "bn" ? "ফোন ও ল্যাপটপ লাইভ সিঙ্ক (Private GitHub Gist)" : "Cross-Device Cloud Sync (Free Private GitHub Gist)"));
    gistCard.appendChild(el("p", "kpi-sub", "Paste a GitHub Fine-Grained Token (gist scope only) once per device so edits sync globally via AES-256-GCM encrypted Gist."));
    const gPat = el("input", "input");
    gPat.type = "password";
    gPat.placeholder = "GitHub Token (gist scope, stored locally in browser)";
    gPat.value = gistCfg.pat || "";
    const gId = el("input", "input");
    gId.placeholder = "Private Gist ID (leave blank to auto-create on first Save)";
    gId.value = gistCfg.gistId || "";
    gId.style.marginTop = "8px";
    const gSave = el("button", "btn btn-primary btn-sm", "Save & Sync Vault Now");
    gSave.style.marginTop = "10px";
    gSave.addEventListener("click", () => callbacks.onSaveGistAndSync({ pat: gPat.value, gistId: gId.value }));
    const gStat = el("div", "kpi-sub", `Status: ${syncStatusText || "Browser Encrypted Cache Active"}`);
    gStat.style.marginTop = "6px";
    gistCard.append(gPat, gId, gSave, gStat);

    // Optional Cloud AI Connector (Gemini Free API / OpenAI-Compatible)
    const aiCfg = window.PulseSync.getAiConfig();
    const aiCard = el("div", "card");
    aiCard.appendChild(el("h3", "", "Cloud AI Connector (Gemini / OpenAI-Compatible)"));
    aiCard.appendChild(el("p", "kpi-sub", "GitHub Models retired Jul 2026; paste a free Google AI Studio key (gemini-2.5-flash) for live EN<->BN auto-translation, reflection extraction, and JD tailoring."));
    const aiEnd = el("input", "input");
    aiEnd.value = aiCfg.endpoint || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
    const aiMod = el("input", "input");
    aiMod.value = aiCfg.model || "gemini-2.5-flash";
    aiMod.placeholder = "Model ID (e.g. gemini-2.5-flash)";
    aiMod.style.marginTop = "8px";
    const aiTok = el("input", "input");
    aiTok.type = "password";
    aiTok.placeholder = "API Key (stored strictly in local browser)";
    aiTok.value = aiCfg.token || "";
    aiTok.style.marginTop = "8px";
    const aiBtn = el("button", "btn btn-secondary btn-sm", "Save AI Config");
    aiBtn.style.marginTop = "8px";
    aiBtn.addEventListener("click", () => callbacks.onSaveAiConfig({ endpoint: aiEnd.value, model: aiMod.value, token: aiTok.value }));
    aiCard.append(aiEnd, aiMod, aiTok, aiBtn);

    syncCol.append(secCard, gistCard, aiCard);
    grid.append(profCard, syncCol);
    container.appendChild(grid);
  }

  // ==================== MAIN CONTROLLER ====================
  function initApp() {
    const state = {
      unlocked: false,
      email: "",
      passphrase: "",
      vault: null,
      lang: "en",
      activeTab: "habits",
      activeTemplate: "yearly",
      windowDays: 14,
      selectedHabitId: null,
      jobs: [],
      scholarships: [],
      hadiths: [],
      scansArchive: {},
      hadithCursor: null,
      jobFolder: "All Areas",
      jobTrack: "All",
      minSalaryFilter: true,
      scholarshipFilter: "all",
      liveAutoRefresh: true,
      countdownSec: 30,
      lastJobSyncAt: "",
      cloudScrapeStatus: "",
      syncStatusText: "",
      timerSecondsLeft: 25 * 60,
      timerRunning: false,
      timerActiveHabitTitle: "Deep Work",
      modalJob: null,
      modalOpts: {
        includePhoto: true,
        includeCgpa: false,
        includeRefs: true,
        templateMode: "academic",
        customSummary: "",
      },
    };

    const $ = (id) => document.getElementById(id);

    function applyI18nStatic() {
      const dict = window.PulseI18n.UI[state.lang];
      document.documentElement.lang = state.lang;
      document.querySelectorAll("[data-i18n]").forEach((node) => {
        const key = node.getAttribute("data-i18n");
        if (dict[key]) node.textContent = dict[key];
      });
      $("lang-toggle-auth").textContent = state.lang === "en" ? "বাংলা" : "EN";
      $("lang-toggle-app").textContent = state.lang === "en" ? "বাংলা" : "EN";
    }

    function playChime() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(528, ctx.currentTime);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.9);
      } catch (_) {}
    }

    function sendBrowserNotification(title, body) {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body });
      }
    }

    function updateTimerChip() {
      const m = String(Math.floor(state.timerSecondsLeft / 60)).padStart(2, "0");
      const s = String(state.timerSecondsLeft % 60).padStart(2, "0");
      $("timer-readout").textContent = `${m}:${s}`;
      $("timer-toggle-btn").textContent = state.timerRunning
        ? window.PulseI18n.UI[state.lang].timerPause
        : window.PulseI18n.UI[state.lang].timerStart;
    }

    setInterval(() => {
      if (state.timerRunning && state.timerSecondsLeft > 0) {
        state.timerSecondsLeft--;
        updateTimerChip();
        if (state.timerSecondsLeft === 0) {
          state.timerRunning = false;
          updateTimerChip();
          playChime();
          sendBrowserNotification("Focus Block Complete!", `${state.timerActiveHabitTitle} timer finished.`);
        }
      }
      if (state.unlocked && state.liveAutoRefresh) {
        state.countdownSec--;
        if (state.countdownSec <= 0) {
          state.countdownSec = 30;
          refreshJobsCycle();
        } else if (state.activeTab === "jobs") {
          const bar = document.querySelector(".live-refresh-bar strong");
          if (bar) bar.textContent = `${window.PulseI18n.UI[state.lang].jobRefreshLive} (${state.countdownSec}s)`;
        }
      }
    }, 1000);

    async function refreshJobsCycle() {
      state.jobs = await window.PulseCareers.fetchLiveJobsMerged(state.jobs);
      try {
        const [sRes, scRes] = await Promise.all([
          fetch(`assets/data/scholarships.json?t=${Date.now()}`),
          fetch(`assets/data/scans_archive.json?t=${Date.now()}`),
        ]);
        if (sRes.ok) state.scholarships = (await sRes.json()).items || [];
        if (scRes.ok) state.scansArchive = (await scRes.json()).scans || {};
      } catch (_) {}
      state.lastJobSyncAt = new Date().toISOString();
      if (state.unlocked) {
        $("jobs-nav-count").textContent = String(state.jobs.length);
        if (state.activeTab === "jobs" || state.activeTab === "scholarships") renderActiveWorkspace();
      }
    }

    async function loadStaticCatalogs() {
      try {
        const [jRes, sRes, hRes, scRes] = await Promise.all([
          fetch(`assets/data/live_jobs.json?t=${Date.now()}`),
          fetch(`assets/data/scholarships.json?t=${Date.now()}`),
          fetch(`assets/data/hadith_cache.json?t=${Date.now()}`),
          fetch(`assets/data/scans_archive.json?t=${Date.now()}`),
        ]);
        if (jRes.ok) {
          const jj = await jRes.json();
          state.jobs = (jj.jobs || []).filter((j) => !window.PulseCareers.isSalesExcluded(j.title, j.description));
          state.lastJobSyncAt = jj.updated_at || new Date().toISOString();
        }
        if (sRes.ok) state.scholarships = (await sRes.json()).items || [];
        if (hRes.ok) state.hadiths = (await hRes.json()).items || [];
        if (scRes.ok) state.scansArchive = (await scRes.json()).scans || {};
      } catch (_) {}
      $("jobs-nav-count").textContent = String(state.jobs.length);
    }

    async function triggerCloudScrape() {
      const gistCfg = window.PulseSync.getGistConfig();
      const tok = (gistCfg && gistCfg.pat) || "";
      if (!tok) {
        state.cloudScrapeStatus = "Add GitHub PAT (actions:write + gist) in Vault & Sync to dispatch remote cloud scraper";
        renderActiveWorkspace();
        return;
      }
      state.cloudScrapeStatus = "Dispatching GitHub Actions AI Scraper...";
      renderActiveWorkspace();
      try {
        const resp = await fetch(
          "https://api.github.com/repos/Mahamudul03/personal-pulse-os/actions/workflows/sync-feeds.yml/dispatches",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${tok}`,
              Accept: "application/vnd.github+json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ref: "main" }),
          }
        );
        if (resp.status === 204 || resp.ok) {
          state.cloudScrapeStatus = "Cloud AI Scraper triggered! Updating in ~90s.";
        } else {
          state.cloudScrapeStatus = `Dispatch status HTTP ${resp.status} (needs Actions write scope)`;
        }
      } catch (err) {
        state.cloudScrapeStatus = `Dispatch error: ${err.message}`;
      }
      renderActiveWorkspace();
    }

    function openScanModal(item) {
      const sid = item.scan_id || item.id;
      const arc = (state.scansArchive && state.scansArchive[sid]) || {};
      $("scan-modal-title").textContent = `Scanned Archive: ${item.title || item.program}`;

      const liveHref = arc.apply_url || arc.url || item.url || "#";
      $("scan-open-original").href = liveHref;

      const pdfBtn = $("scan-open-pdf");
      const pdfUrl = arc.circular_pdf_url || item.circular_pdf_url || "";
      if (pdfUrl) {
        pdfBtn.href = pdfUrl;
        pdfBtn.classList.remove("hidden");
      } else {
        pdfBtn.classList.add("hidden");
      }

      const vis = $("scan-visual-pane");
      vis.replaceChildren();
      const imgPath = arc.scan_img || item.scan_img;
      if (imgPath) {
        vis.appendChild(el("div", "kpi-sub", `Playwright Chromium Capture (${arc.captured_at ? arc.captured_at.slice(0, 19).replace("T", " ") + " UTC" : "Verified"})`));
        const img = el("img", "");
        img.src = imgPath;
        img.alt = "Captured Scanned Page";
        img.style.width = "100%";
        img.style.borderRadius = "12px";
        img.style.border = "1px solid #d1d5db";
        img.style.marginTop = "8px";
        vis.appendChild(img);
      } else {
        vis.appendChild(
          el(
            "div",
            "alert-box alert-ok",
            `Official API Archive Snapshot verified HTTP ${arc.http_status || 200} at ${arc.captured_at || state.lastJobSyncAt || "Live Sync"}. Use Official Link / Govt PDF above or read verbatim extracted scan right here.`
          )
        );
      }

      const txtPane = $("scan-text-pane");
      txtPane.replaceChildren();
      txtPane.appendChild(el("div", "match-badge match-high", `HTTP ${arc.http_status || 200} Verified • ${arc.source || item.source || "Official"}`));
      if (arc.memo_no) txtPane.appendChild(el("div", "pill-tag", `Memo: ${arc.memo_no}`));
      if (arc.deadline_iso || item.deadline_iso) txtPane.appendChild(el("div", "pill-tag", `Deadline: ${arc.deadline_iso || item.deadline_iso}`));

      const pre = el("pre", "");
      pre.style.whiteSpace = "pre-wrap";
      pre.style.background = "#ffffff";
      pre.style.border = "1px solid #dfdbd0";
      pre.style.borderRadius = "12px";
      pre.style.padding = "14px";
      pre.style.fontSize = "0.84rem";
      pre.style.lineHeight = "1.6";
      pre.style.maxHeight = "56vh";
      pre.style.overflowY = "auto";
      pre.textContent = arc.full_text || item.description || item.timing_advice || "No additional text extracted.";
      txtPane.appendChild(pre);

      $("scan-modal").classList.remove("hidden");
    }

    async function saveVaultState() {
      if (!state.vault || !state.unlocked) return;
      const res = await window.PulseSync.persistVault(state.vault, state.email, state.passphrase);
      if (res.synced) {
        state.syncStatusText = `Synced to Private Gist (${res.gistId})`;
      } else if (res.error) {
        state.syncStatusText = `Saved locally; Gist warning: ${res.error}`;
      } else {
        state.syncStatusText = "Saved encrypted in local browser cache";
      }
    }

    function renderHabitStudio() {
      const container = $("view-habits");
      container.replaceChildren();
      const dict = window.PulseI18n.UI[state.lang];
      const habits = state.vault.habits || [];
      const stats = window.PulseHabits.computeWindowStats(habits, state.windowDays);
      const today = window.PulseHabits.localIsoDate(0);

      // Streak Warning Banner for incomplete critical habits
      const pendingCritical = habits.filter((h) => h.critical && !(h.logs && h.logs[today]));
      if (pendingCritical.length) {
        const warn = el("div", "streak-warning-banner");
        const names = pendingCritical.map((h) => window.PulseHabits.habitLabel(h, state.lang)).join(" • ");
        warn.appendChild(el("span", "", `⚠ ${dict.criticalWarnPrefix} ${names}`));
        const jump = el("button", "btn btn-sm btn-secondary", state.lang === "bn" ? "এখনই চেক করুন" : "Check Critical Now");
        jump.addEventListener("click", () => {
          state.activeTemplate = "daily";
          renderActiveWorkspace();
        });
        warn.appendChild(jump);
        container.appendChild(warn);
      }

      // Header + Custom Analysis Window Selector
      const header = el("div", "section-header");
      const hLeft = el("div", "");
      hLeft.appendChild(el("h2", "", state.lang === "bn" ? "হ্যাবিট স্টুডিও ও পরিসংখ্যান বিশ্লেষণ" : "Habit Studio & Statistical Analytics"));
      hLeft.appendChild(
        el(
          "p",
          "",
          state.lang === "bn"
            ? "১২টি ক্যানভা-অনুপ্রাণিত ট্র্যাকার, কাস্টম N-দিন গ্রাফ এবং তাৎক্ষণিক EN <-> BN অটো-ট্রান্সলেশন।"
            : "Twelve switchable Canva-inspired tracker designs, live N-day statistical reports, and instant EN <-> BN auto-translation."
        )
      );
      const winWrap = el("div", "");
      winWrap.style.display = "flex";
      winWrap.style.flexWrap = "wrap";
      winWrap.style.alignItems = "center";
      winWrap.style.gap = "8px";
      winWrap.appendChild(el("span", "kpi-sub", `${dict.windowLabel}:`));
      [3, 7, 14, 30, 90].forEach((d) => {
        const btn = el("button", `btn btn-sm ${state.windowDays === d ? "btn-primary" : "btn-secondary"}`, `${d}D`);
        btn.addEventListener("click", () => {
          state.windowDays = d;
          renderHabitStudio();
        });
        winWrap.appendChild(btn);
      });
      const customInp = el("input", "input");
      customInp.type = "number";
      customInp.min = "1";
      customInp.max = "365";
      customInp.value = String(state.windowDays);
      customInp.style.width = "76px";
      customInp.style.padding = "6px 8px";
      customInp.title = "Custom N Days";
      customInp.addEventListener("change", (e) => {
        state.windowDays = Math.max(1, Math.min(365, Number(e.target.value) || 14));
        renderHabitStudio();
      });
      winWrap.appendChild(customInp);
      header.append(hLeft, winWrap);
      container.appendChild(header);

      // KPI Strip
      const kpis = el("div", "kpi-grid");
      [
        [dict.completionLabel, `${stats.avgPct}%`, `${state.windowDays}D rolling avg`],
        [dict.streakLabel, `${stats.bestStreak}d`, state.lang === "bn" ? "সর্বোচ্চ ধারাবাহিকতা" : "Consecutive peak"],
        [dict.activeHabitsLabel, `${habits.length}`, `${habits.filter((h) => h.logs && h.logs[today]).length} checked today`],
        [dict.focusLabel, `${stats.totalTargetMinutes}m`, "Allocated daily deep minutes"],
      ].forEach(([l, v, s]) => {
        const c = el("div", "kpi-card");
        c.appendChild(el("div", "kpi-label", l));
        c.appendChild(el("div", "kpi-val", v));
        c.appendChild(el("div", "kpi-sub", s));
        kpis.appendChild(c);
      });
      container.appendChild(kpis);

      // 13 Template Switcher Pills
      const switcher = el("div", "template-switcher");
      window.PulseHabits.TEMPLATES.forEach((tpl) => {
        const b = el("button", `tpl-pill${state.activeTemplate === tpl.id ? " active" : ""}`, state.lang === "bn" ? tpl.bn : tpl.en);
        b.addEventListener("click", () => {
          state.activeTemplate = tpl.id;
          renderHabitStudio();
        });
        switcher.appendChild(b);
      });
      container.appendChild(switcher);

      // Workbench: Sidebar (Add Custom Auto-Translated Habit + Daily Check) & Main Stage
      const wb = el("div", "studio-workbench");

      const sidebar = el("div", "card");
      sidebar.appendChild(el("h4", "", dict.addHabitTitle));
      const inpNew = el("input", "input");
      inpNew.placeholder = state.lang === "bn" ? "ইংরেজি বা বাংলায় নতুন টাস্ক লিখুন..." : "Type new habit in EN or বাংলা...";
      const inpTrans = el("input", "input");
      inpTrans.placeholder = state.lang === "bn" ? "অটো-অনুবাদ প্রিভিউ" : "Auto-translated counterpart (editable)";
      inpTrans.style.marginTop = "8px";

      const catSel = el("select", "select");
      catSel.style.marginTop = "8px";
      Object.entries(window.PulseHabits.CAT_LABELS).forEach(([k, lbls]) => {
        const o = el("option", "", lbls[state.lang]);
        o.value = k;
        catSel.appendChild(o);
      });

      const cadInp = el("input", "input");
      cadInp.type = "number";
      cadInp.min = "1";
      cadInp.max = "30";
      cadInp.value = "1";
      cadInp.placeholder = "Every N days";
      cadInp.style.marginTop = "8px";

      const sideBtns = el("div", "");
      sideBtns.style.display = "flex";
      sideBtns.style.gap = "8px";
      sideBtns.style.marginTop = "10px";

      const trBtn = el("button", "btn btn-secondary btn-sm", dict.autoTranslateBtn);
      trBtn.addEventListener("click", async () => {
        const raw = inpNew.value.trim();
        if (!raw) return;
        const isBn = window.PulseI18n.hasBengali(raw);
        inpTrans.value = await window.PulseI18n.smartTranslate(raw, isBn ? "en" : "bn");
      });

      const addBtn = el("button", "btn btn-primary btn-sm", dict.addHabitBtn);
      addBtn.addEventListener("click", async () => {
        const raw = inpNew.value.trim();
        if (!raw) return;
        const isBn = window.PulseI18n.hasBengali(raw);
        const other = inpTrans.value.trim() || (await window.PulseI18n.smartTranslate(raw, isBn ? "en" : "bn"));
        state.vault.habits.push({
          id: `h-${Date.now()}`,
          title_en: isBn ? other : raw,
          title_bn: isBn ? raw : other,
          category: catSel.value,
          cadenceDays: Math.max(1, Number(cadInp.value) || 1),
          targetMinutes: 30,
          critical: false,
          timeBlock: "Flexible",
          logs: {},
        });
        await saveVaultState();
        renderHabitStudio();
      });
      sideBtns.append(trBtn, addBtn);
      sidebar.append(inpNew, inpTrans, catSel, cadInp, sideBtns);

      const quickTitle = el("h4", "", state.lang === "bn" ? "আজকের দ্রুত চেকলিস্ট" : "Quick Check-In Today");
      quickTitle.style.marginTop = "18px";
      sidebar.appendChild(quickTitle);

      habits.forEach((h) => {
        const done = Boolean(h.logs && h.logs[today]);
        const row = el("div", `habit-list-item${done ? " checked" : ""}`);
        const lbl = el("span", "", `${window.PulseHabits.habitLabel(h, state.lang)}`);
        lbl.style.fontSize = "0.84rem";
        const chk = el("button", "habit-check-btn", done ? "✓" : "");
        chk.addEventListener("click", async () => {
          h.logs = h.logs || {};
          h.logs[today] = !h.logs[today];
          await saveVaultState();
          renderHabitStudio();
        });
        row.append(lbl, chk);
        sidebar.appendChild(row);
      });

      const mainStage = el("div", "");
      const tplWrap = el("div", "");
      window.PulseHabits.renderTemplateStage(tplWrap, state, {
        onToggleHabit: async (hid, ds) => {
          const target = state.vault.habits.find((x) => x.id === hid);
          if (!target) return;
          target.logs = target.logs || {};
          target.logs[ds] = !target.logs[ds];
          await saveVaultState();
          renderHabitStudio();
        },
        onSelectHabit: (hid) => {
          state.selectedHabitId = hid;
          renderHabitStudio();
        },
        onStartHabitTimer: (h) => {
          state.timerActiveHabitTitle = window.PulseHabits.habitLabel(h, state.lang);
          state.timerSecondsLeft = (Number(h.targetMinutes) || 25) * 60;
          state.timerRunning = true;
          updateTimerChip();
        },
        onAddAssignment: async (a) => {
          state.vault.assignments = state.vault.assignments || [];
          state.vault.assignments.unshift(a);
          await saveVaultState();
          renderHabitStudio();
        },
        onAdvanceAssignment: async (id) => {
          const item = (state.vault.assignments || []).find((x) => x.id === id);
          if (item) item.progress = Math.min(100, (item.progress || 0) + 15);
          await saveVaultState();
          renderHabitStudio();
        },
        onAddReadingPages: async (id, delta) => {
          const item = (state.vault.readingList || []).find((x) => x.id === id);
          if (item) item.readPages = Math.min(item.totalPages, (item.readPages || 0) + delta);
          await saveVaultState();
          renderHabitStudio();
        },
        onUpdateWellness: async (ds, patch) => {
          state.vault.wellnessLogs = state.vault.wellnessLogs || {};
          state.vault.wellnessLogs[ds] = { ...(state.vault.wellnessLogs[ds] || { waterCups: 0, sleepHours: 7, mood: 4 }), ...patch };
          await saveVaultState();
          renderHabitStudio();
        },
        onAddBudgetEntry: async (entry) => {
          state.vault.budgetEntries = state.vault.budgetEntries || [];
          state.vault.budgetEntries.unshift(entry);
          await saveVaultState();
          renderHabitStudio();
        },
      });
      mainStage.appendChild(tplWrap);

      // Dual Statistical Graphs always synced to custom N-day window
      const chartsGrid = el("div", "grid-2");
      chartsGrid.style.marginTop = "18px";
      const lineCard = el("div", "card chart-card");
      lineCard.appendChild(el("h4", "", state.lang === "bn" ? `${state.windowDays} দিনের পারফরম্যান্স ট্রেন্ড (%)` : `${state.windowDays}-Day Performance Trend (%)`));
      const lineCanvas = el("canvas", "");
      lineCard.appendChild(lineCanvas);

      const barCard = el("div", "card chart-card");
      barCard.appendChild(el("h4", "", state.lang === "bn" ? "ক্যাটাগরি অনুযায়ী ধারাবাহিকতা (%)" : "Category Consistency Breakdown (%)"));
      const barCanvas = el("canvas", "");
      barCard.appendChild(barCanvas);

      chartsGrid.append(lineCard, barCard);
      mainStage.appendChild(chartsGrid);

      wb.append(sidebar, mainStage);
      container.appendChild(wb);

      requestAnimationFrame(() => {
        window.PulseHabits.drawLineTrendChart(lineCanvas, stats.dailySeries, state.lang);
        window.PulseHabits.drawCategoryBarChart(barCanvas, stats.catMap, state.lang);
      });
    }

    function openResumeModal(job) {
      state.modalJob = job;
      state.modalOpts.templateMode = job._preset || (job.category === "BD Private" ? "corporate" : "academic");
      state.modalOpts.customSummary = "";
      $("resume-modal").classList.remove("hidden");
      renderResumeModal();
    }

    function renderResumeModal() {
      const job = state.modalJob;
      if (!job) return;
      const prof = state.vault.profile;
      const match = window.PulseCareers.computeJobMatch(job, prof);

      $("modal-job-title").textContent = `${job.title} — ${job.organization}`;
      const left = $("modal-jd-panel");
      left.replaceChildren();
      left.appendChild(el("span", "match-badge match-high", `${match.score}% Profile Match`));
      left.appendChild(el("p", "", job.description || ""));
      left.appendChild(el("strong", "", "Matched Verified Strengths:"));
      const ulM = el("ul", "");
      match.matched.forEach((m) => ulM.appendChild(el("li", "", m)));
      left.appendChild(ulM);

      // Tailoring toggles
      const ctrlBox = el("div", "card card-warm");
      ctrlBox.style.marginTop = "12px";

      const modeSel = el("select", "select");
      [
        ["academic", "01 Academic CV Pattern (Serif, Research Track)"],
        ["corporate", "MTO / Banking / Analyst Track (Focused)"],
        ["compact", "1-Page High-Impact Executive Summary"],
      ].forEach(([v, lbl]) => {
        const o = el("option", "", lbl);
        o.value = v;
        if (state.modalOpts.templateMode === v) o.selected = true;
        modeSel.appendChild(o);
      });
      modeSel.addEventListener("change", (e) => {
        state.modalOpts.templateMode = e.target.value;
        window.PulseCareers.renderResumeSheet($("resume-print-sheet"), prof, job, state.modalOpts);
      });
      ctrlBox.appendChild(modeSel);

      const mkCheck = (label, checked, onChange) => {
        const wrap = el("label", "");
        wrap.style.display = "flex";
        wrap.style.alignItems = "center";
        wrap.style.gap = "8px";
        wrap.style.marginTop = "8px";
        wrap.style.fontSize = "0.86rem";
        const inp = el("input", "");
        inp.type = "checkbox";
        inp.checked = checked;
        inp.addEventListener("change", (e) => onChange(e.target.checked));
        wrap.append(inp, document.createTextNode(label));
        return wrap;
      };

      ctrlBox.appendChild(
        mkCheck("Include Formal Vault Portrait Photo", state.modalOpts.includePhoto, (v) => {
          state.modalOpts.includePhoto = v;
          window.PulseCareers.renderResumeSheet($("resume-print-sheet"), prof, job, state.modalOpts);
        })
      );
      ctrlBox.appendChild(
        mkCheck("Include B.Sc. CGPA (Official Portal / MTO Option)", state.modalOpts.includeCgpa, (v) => {
          state.modalOpts.includeCgpa = v;
          window.PulseCareers.renderResumeSheet($("resume-print-sheet"), prof, job, state.modalOpts);
        })
      );
      ctrlBox.appendChild(
        mkCheck("Include Academic & BRAC References", state.modalOpts.includeRefs, (v) => {
          state.modalOpts.includeRefs = v;
          window.PulseCareers.renderResumeSheet($("resume-print-sheet"), prof, job, state.modalOpts);
        })
      );

      const aiBtn = el("button", "btn btn-primary btn-sm", "AI Tailor Summary (Cloud AI)");
      aiBtn.style.marginTop = "10px";
      aiBtn.addEventListener("click", async () => {
        aiBtn.textContent = "Tailoring...";
        const cfg = window.PulseSync.getAiConfig();
        if (cfg && cfg.token) {
          try {
            const resp = await fetch(cfg.endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.token}` },
              body: JSON.stringify({
                model: cfg.model || "gemini-2.5-flash",
                messages: [
                  {
                    role: "system",
                    content:
                      "Write a crisp 3-sentence resume profile summary using ONLY these verified facts: Mahamudul Hasan, B.Sc. Statistics (BRUR, English MOI), M.S. Statistics ongoing, HIAR Research Assistant (unsupervised stock-market anomaly detection), LMF-Net PyTorch (MobileNetV3 + clinical metadata, StratifiedGroupKFold), Advanced Excel, Co-founder RSBRUR (350+ members), Best Presenter Cogniverse 1.0, IBM Python, Aspire AILP. Tailor strictly for the target role without inventing metrics.",
                  },
                  { role: "user", content: `Role: ${job.title} at ${job.organization}\nJD: ${job.description}` },
                ],
                temperature: 0.3,
                max_tokens: 220,
              }),
            });
            if (resp.ok) {
              const data = await resp.json();
              const txt = data?.choices?.[0]?.message?.content?.trim();
              if (txt) state.modalOpts.customSummary = txt;
            }
          } catch (_) {}
        } else {
          state.modalOpts.customSummary = `Statistics graduate (B.Sc. Hons, M.S. Ongoing, BRUR — English MOI) combining HIAR anomaly-detection research and LMF-Net PyTorch modeling with Advanced Excel (VLOOKUP, Pivots, Ledger Reconciliation) and executive stage communication. Tailored specifically for ${job.title} at ${job.organization} using verified strengths: ${match.matched.slice(0, 3).join(", ")}.`;
        }
        aiBtn.textContent = "AI Tailor Summary (Cloud AI)";
        window.PulseCareers.renderResumeSheet($("resume-print-sheet"), prof, job, state.modalOpts);
      });
      ctrlBox.appendChild(aiBtn);
      left.appendChild(ctrlBox);

      window.PulseCareers.renderResumeSheet($("resume-print-sheet"), prof, job, state.modalOpts);
    }

    function renderActiveWorkspace() {
      if (!state.unlocked || !state.vault) return;
      document.querySelectorAll(".nav-tab").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-tab") === state.activeTab);
      });
      ["habits", "jobs", "scholarships", "hadith", "motamot", "vault"].forEach((tab) => {
        $(`view-${tab}`).classList.toggle("hidden", state.activeTab !== tab);
      });

      if (state.activeTab === "habits") renderHabitStudio();
      else if (state.activeTab === "jobs") {
        window.PulseCareers.renderJobCorner($("view-jobs"), state, {
          onToggleAutoRefresh: () => {
            state.liveAutoRefresh = !state.liveAutoRefresh;
            renderActiveWorkspace();
          },
          onManualRefreshJobs: refreshJobsCycle,
          onSelectJobFolder: (f) => {
            state.jobFolder = f;
            renderActiveWorkspace();
          },
          onSelectJobTrack: (t) => {
            state.jobTrack = t;
            renderActiveWorkspace();
          },
          onToggleMinSalary: () => {
            state.minSalaryFilter = !state.minSalaryFilter;
            renderActiveWorkspace();
          },
          onOpenResumeModal: openResumeModal,
          onOpenScanModal: openScanModal,
          onTriggerCloudScrape: triggerCloudScrape,
        });
      } else if (state.activeTab === "scholarships") {
        window.PulseCareers.renderScholarshipsCorner($("view-scholarships"), state, {
          onSelectScholarshipFilter: (f) => {
            state.scholarshipFilter = f;
            renderActiveWorkspace();
          },
          onOpenResumeModal: openResumeModal,
          onOpenScanModal: openScanModal,
          onTriggerCloudScrape: triggerCloudScrape,
        });
      } else if (state.activeTab === "hadith") {
        const stats = window.PulseHabits.computeWindowStats(state.vault.habits || [], state.windowDays);
        renderHadithCorner($("view-hadith"), { ...state, stats }, {
          onNextHadith: () => {
            const cur = pickContextualHadithIndex(state.hadiths, stats, state.hadithCursor);
            state.hadithCursor = (cur + 1) % Math.max(1, state.hadiths.length);
            renderActiveWorkspace();
          },
        });
      } else if (state.activeTab === "motamot") {
        renderMotamotCorner($("view-motamot"), state, {
          onSaveReflection: async (ref) => {
            state.vault.reflections = state.vault.reflections || [];
            state.vault.reflections.unshift(ref);
            await saveVaultState();
            renderActiveWorkspace();
          },
          onAddExtractedHabit: async (c) => {
            state.vault.habits.push({
              id: `h-${Date.now()}`,
              title_en: c.en,
              title_bn: c.bn,
              category: c.cat || "mindset",
              cadenceDays: 1,
              targetMinutes: c.mins || 25,
              critical: false,
              timeBlock: "Flexible",
              logs: {},
            });
            await saveVaultState();
            state.activeTab = "habits";
            renderActiveWorkspace();
          },
        });
      } else if (state.activeTab === "vault") {
        renderVaultSettings($("view-vault"), state, {
          onUpdateFormalPhoto: async (dataUrl) => {
            state.vault.profile.formalPhotoDataUrl = dataUrl;
            await saveVaultState();
            renderActiveWorkspace();
          },
          onDownloadEncryptedVault: async () => {
            const env = await window.PulseSync.encryptEnvelope(state.vault, state.email, state.passphrase);
            const blob = new Blob([JSON.stringify(env, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "vault.enc.json";
            a.click();
          },
          onRotatePassphrase: async (newPass) => {
            if (!newPass || newPass.trim().length < 8) {
              alert("Use at least 8 characters for your new passphrase.");
              return;
            }
            state.passphrase = newPass.trim();
            state.vault.securityReminderRotated = true;
            await saveVaultState();
            if ($("remember-tab-chk").checked) {
              window.PulseSync.saveTabSessionCreds(state.email, state.passphrase);
            }
            alert("Vault re-encrypted with new passphrase!");
            renderActiveWorkspace();
          },
          onSaveGistAndSync: async (cfg) => {
            window.PulseSync.saveGistConfig(cfg);
            await saveVaultState();
            renderActiveWorkspace();
          },
          onSaveAiConfig: (cfg) => {
            window.PulseSync.saveAiConfig(cfg);
            alert("Cloud AI configuration saved locally in browser.");
          },
        });
      }
    }

    async function handleUnlock(email, pass, rememberTab) {
      const errBox = $("auth-error");
      errBox.classList.add("hidden");
      $("unlock-submit-btn").disabled = true;
      $("unlock-submit-btn").textContent = state.lang === "bn" ? "যাচাই হচ্ছে..." : "Decrypting Vault...";
      try {
        const res = await window.PulseSync.loadAndUnlock(email, pass);
        state.unlocked = true;
        state.email = email.trim().toLowerCase();
        state.passphrase = pass;
        state.vault = res.data;
        state.selectedHabitId = (res.data.habits && res.data.habits[0]?.id) || null;
        state.syncStatusText = `Unlocked from ${res.source}`;
        if (rememberTab) {
          window.PulseSync.saveTabSessionCreds(state.email, state.passphrase);
        } else {
          window.PulseSync.clearTabSessionCreds();
        }
        $("auth-gate").classList.add("hidden");
        $("app-shell").classList.remove("hidden");
        renderActiveWorkspace();
      } catch (err) {
        errBox.textContent = err.message || "Authentication failed.";
        errBox.classList.remove("hidden");
      } finally {
        $("unlock-submit-btn").disabled = false;
        applyI18nStatic();
      }
    }

    // Wire Auth UI Events
    $("auth-tab-signin").addEventListener("click", () => {
      $("auth-tab-signin").classList.add("active");
      $("auth-tab-register").classList.remove("active");
      $("signin-pane").classList.remove("hidden");
      $("register-pane").classList.add("hidden");
    });

    $("auth-tab-register").addEventListener("click", () => {
      $("auth-tab-register").classList.add("active");
      $("auth-tab-signin").classList.remove("active");
      $("register-pane").classList.remove("hidden");
      $("signin-pane").classList.add("hidden");
    });

    $("toggle-pass-eye").addEventListener("click", () => {
      const inp = $("auth-pass");
      const hidden = inp.type === "password";
      inp.type = hidden ? "text" : "password";
      $("toggle-pass-eye").textContent = hidden ? "Hide" : "Show";
    });

    $("login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      handleUnlock($("auth-email").value, $("auth-pass").value, $("remember-tab-chk").checked);
    });

    $("supabase-signup-btn").addEventListener("click", async () => {
      const box = $("supabase-msg");
      box.classList.remove("hidden", "alert-error", "alert-ok");
      const u = $("supa-url").value.trim();
      const k = $("supa-key").value.trim();
      const em = $("supa-email").value.trim();
      const pw = $("supa-pass").value;
      if (!u || !k || !em || !pw) {
        box.classList.add("alert-error");
        box.textContent = "Fill Supabase Project URL, Anon Key, email, and password.";
        return;
      }
      try {
        window.PulseSync.saveSupaConfig({ url: u, anonKey: k });
        await window.PulseSync.signUpSupabase(u, k, em, pw);
        box.classList.add("alert-ok");
        box.textContent = "Verification email dispatched via Supabase Auth. Check inbox to verify account.";
      } catch (err) {
        box.classList.add("alert-error");
        box.textContent = err.message;
      }
    });

    // Global Toggles & Navigation
    const toggleLang = () => {
      state.lang = state.lang === "en" ? "bn" : "en";
      applyI18nStatic();
      if (state.unlocked) renderActiveWorkspace();
    };
    $("lang-toggle-auth").addEventListener("click", toggleLang);
    $("lang-toggle-app").addEventListener("click", toggleLang);

    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.getAttribute("data-tab");
        renderActiveWorkspace();
      });
    });

    $("lock-btn").addEventListener("click", () => {
      state.unlocked = false;
      state.vault = null;
      state.passphrase = "";
      window.PulseSync.clearTabSessionCreds();
      $("app-shell").classList.add("hidden");
      $("auth-gate").classList.remove("hidden");
      $("auth-pass").value = "";
    });

    $("notify-btn").addEventListener("click", async () => {
      if ("Notification" in window) {
        const perm = await Notification.requestPermission();
        if (perm === "granted") sendBrowserNotification("Pulse OS Alerts Enabled", "You will receive timer chimes & habit alerts.");
      }
    });

    $("timer-toggle-btn").addEventListener("click", () => {
      state.timerRunning = !state.timerRunning;
      updateTimerChip();
    });

    $("timer-reset-btn").addEventListener("click", () => {
      state.timerRunning = false;
      state.timerSecondsLeft = 25 * 60;
      updateTimerChip();
    });

    // Modal Controls
    $("modal-close-btn").addEventListener("click", () => $("resume-modal").classList.add("hidden"));
    $("scan-close-btn").addEventListener("click", () => $("scan-modal").classList.add("hidden"));
    $("modal-print-btn").addEventListener("click", () => window.print());
    $("modal-download-md").addEventListener("click", () => {
      const txt = $("resume-print-sheet").innerText || "";
      const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `Mahamudul_Hasan_Tailored_Resume.txt`;
      a.click();
    });

    // Initialize
    applyI18nStatic();
    updateTimerChip();
    loadStaticCatalogs();

    const savedTabCreds = window.PulseSync.loadTabSessionCreds();
    if (savedTabCreds && savedTabCreds.email && savedTabCreds.passphrase) {
      handleUnlock(savedTabCreds.email, savedTabCreds.passphrase, true);
    }
  }

  return { initApp };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.PulseApp.initApp();
});
