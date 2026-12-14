/**
 * Bilingual UI strings (English & Bangla) plus smart EN <-> BN dynamic auto-translator
 * for custom user-added habits, tasks, and reflections.
 */
window.PulseI18n = (function () {
  const UI = {
    en: {
      brandTitle: "Pulse Vault OS",
      eyebrow: "Encrypted Personal Consistency & Career Studio",
      heroHeadline: "Daily discipline, clarity, and private career execution in one encrypted sanctuary.",
      heroSub:
        "Twelve modular habit architectures, live non-sales career intelligence, MOI-matched scholarships, daily Hadith grounding, and handwritten personal reflections — locked strictly behind your key.",
      pill1Label: "12+ Planner Styles",
      pill1Title: "Yearly, Mandala, 75-Hard & N-Day Flow",
      pill1Sub: "Real statistical trendlines and custom cadence windows",
      pill2Label: "Live 30s Radar",
      pill2Title: "BD Govt, BD Private & Global Tracks",
      pill2Sub: "Zero-sales filtering with tailored resume synthesis",
      pill3Label: "Zero Public Trace",
      pill3Title: "AES-256-GCM Encrypted Personal Vault",
      pill3Sub: "Unlocked only after credential verification",
      signInTab: "Sign In",
      registerTab: "New Account & Sync",
      emailLabel: "Account Email",
      passLabel: "Vault Passphrase",
      rememberTab: "Keep unlocked for this browser tab session",
      unlockBtn: "Unlock Private Workspace",
      registerNoticeTitle: "Owner-Locked Static Encryption Active",
      registerNoticeBody:
        "To protect private documents on static hosting, public account sign-ups against the primary vault are locked. Connect your own Supabase project below for multi-user email verification, OR generate a separate encrypted local/Gist workspace.",
      supabaseTitle: "Optional: Supabase Multi-User & Email Verification",
      supabaseBtn: "Sign Up & Send Verification Email",
      tabHabits: "Habit Studio",
      tabJobs: "Job Corner",
      tabScholarships: "Higher Studies",
      tabHadith: "Reflection & Hadith",
      tabMotamot: "Amar Motamot",
      tabVault: "Vault & Sync",
      lockBtn: "Lock",
      notifyEnable: "Enable Alerts",
      timerStart: "Start",
      timerPause: "Pause",
      timerReset: "Reset",
      addHabitTitle: "Add Habit / Task (Auto-Translates EN <-> BN)",
      addHabitBtn: "Add Tracked Habit",
      autoTranslateBtn: "Auto-Translate",
      windowLabel: "Analysis Window (Days)",
      criticalWarnPrefix: "Pending critical habits today:",
      streakLabel: "Best Active Streak",
      completionLabel: "Window Completion",
      focusLabel: "Target Daily Focus",
      activeHabitsLabel: "Tracked Habits",
      jobRefreshLive: "Live 30s Sync Active",
      jobPaused: "Auto-Refresh Paused",
      refreshNow: "Refresh Now",
      minSalaryLabel: "Min 20,000 BDT+ Filter (Sales Excluded)",
      tailorResume: "Inspect JD & Tailor Resume",
      hadithCornerTitle: "Daily Verified Hadith & Contextual Reflection",
      hadithCornerSub: "Paired with your active habit momentum using verified Sahih al-Bukhari & Sahih Muslim texts.",
      motamotTitle: "আমার মতামত — Personal Reflections & Advice",
      motamotSub: "Handwritten bilingual reflections that convert real life advice into daily habits.",
      extractHabitBtn: "Convert Reflection -> Habits",
      saveReflectionBtn: "Save Reflection",
    },
    bn: {
      brandTitle: "পালস ভল্ট ওএস",
      eyebrow: "এনক্রিপ্টেড ব্যক্তিগত অভ্যাস ও ক্যারিয়ার স্টুডিও",
      heroHeadline: "প্রতিদিনের শৃঙ্খলা, মনোযোগ ও ব্যক্তিগত ক্যারিয়ার পরিকল্পনা একটি সুরক্ষিত এনক্রিপ্টেড জগতে।",
      heroSub:
        "১২টি ক্যানভা-অনুপ্রাণিত ট্র্যাকার টেমপ্লেট, সেলস-মুক্ত লাইভ জব রাডার, MOI-ভিত্তিক স্কলারশিপ, দৈনিক সহীহ হাদিস ও হাতের লেখার 'আমার মতামত' জার্নাল — সম্পূর্ণ লগইনের আড়ালে সুরক্ষিত।",
      pill1Label: "১২+ ট্র্যাকার ডিজাইন",
      pill1Title: "ইয়ারলি, ম্যান্ডালা, ৭৫-হার্ড ও কাস্টম দিন",
      pill1Sub: "বাস্তব পরিসংখ্যান গ্রাফ এবং সামগ্রিক ফ্লোচার্ট",
      pill2Label: "৩০ সেকেন্ড লাইভ রাডার",
      pill2Title: "সরকারি, বেসরকারি ও আন্তর্জাতিক চাকরি",
      pill2Sub: "সেলস-মুক্ত ফিল্টার ও এক-ক্লিক টেইলর্ড সিভি",
      pill3Label: "সম্পূর্ণ গোপনীয়",
      pill3Title: "AES-256-GCM এনক্রিপ্টেড ভল্ট",
      pill3Sub: "লগইন ছাড়া কোনো তথ্য বা ছবি দৃশ্যমান নয়",
      signInTab: "সাইন ইন",
      registerTab: "নতুন অ্যাকাউন্ট ও সিঙ্ক",
      emailLabel: "অ্যাকাউন্ট ইমেইল",
      passLabel: "ভল্ট পাসওয়ার্ড",
      rememberTab: "এই ব্রাউজার ট্যাব খোলা থাকা পর্যন্ত আনলক রাখুন",
      unlockBtn: "ব্যক্তিগত ওয়ার্কস্পেস আনলক করুন",
      registerNoticeTitle: "ওনার-লকড এনক্রিপশন সক্রিয়",
      registerNoticeBody:
        "আপনার ব্যক্তিগত নথি সুরক্ষিত রাখতে মূল ভল্টে পাবলিক সাইন-আপ বন্ধ রাখা হয়েছে। ইমেইল ভেরিফিকেশনসহ মাল্টি-ইউজার অ্যাকাউন্ট চাইলে নিচে নিজের Supabase কনফিগারেশন যুক্ত করুন অথবা আলাদা এনক্রিপ্টেড ওয়ার্কস্পেস তৈরি করুন।",
      supabaseTitle: "ঐচ্ছিক: Supabase মাল্টি-ইউজার ও ইমেইল ভেরিফিকেশন",
      supabaseBtn: "সাইন আপ ও ভেরিফিকেশন ইমেইল পাঠান",
      tabHabits: "হ্যাবিট স্টুডিও",
      tabJobs: "জব কর্নার",
      tabScholarships: "উচ্চশিক্ষা ও স্কলারশিপ",
      tabHadith: "হাদিস ও অনুপ্রেরণা",
      tabMotamot: "আমার মতামত",
      tabVault: "ভল্ট ও সেটিংস",
      lockBtn: "লক করুন",
      notifyEnable: "অ্যালার্ট চালু",
      timerStart: "শুরু",
      timerPause: "বিরতি",
      timerReset: "রিসেট",
      addHabitTitle: "নতুন অভ্যাস বা টাস্ক যুক্ত করুন (অটো EN <-> BN)",
      addHabitBtn: "ট্র্যাকারে যুক্ত করুন",
      autoTranslateBtn: "অটো-ট্রান্সলেট",
      windowLabel: "বিশ্লেষণ সময়সীমা (দিন)",
      criticalWarnPrefix: "আজকের জরুরি অভ্যাস বাকি আছে:",
      streakLabel: "সর্বোচ্চ স্ট্রিক",
      completionLabel: "নির্বাচিত সময়ের সাফল্য",
      focusLabel: "দৈনিক ফোকাস লক্ষ্য",
      activeHabitsLabel: "সক্রিয় অভ্যাস",
      jobRefreshLive: "৩০ সেকেন্ড লাইভ সিঙ্ক চালু",
      jobPaused: "অটো-রিফ্রেশ বিরতিতে",
      refreshNow: "এখনই রিফ্রেশ",
      minSalaryLabel: "সর্বনিম্ন ২০,০০০+ টাকা (সেলস বাদ)",
      tailorResume: "JD দেখুন ও টেইলর্ড সিভি তৈরি করুন",
      hadithCornerTitle: "দৈনিক সহীহ হাদিস ও প্রাসঙ্গিক অনুপ্রেরণা",
      hadithCornerSub: "আপনার বর্তমান অভ্যাস ও ধারাবাহিকতার সাথে মিলিয়ে যাচাইকৃত সহীহ বুখারী ও মুসলিম থেকে নেওয়া।",
      motamotTitle: "আমার মতামত — দৈনিক চিন্তা ও পরামর্শ",
      motamotSub: "হাতের লেখার অনুভূতিতে বাংলা ও ইংরেজি নোট, যা স্বয়ংক্রিয়ভাবে নতুন অভ্যাসে রূপান্তর করা যায়।",
      extractHabitBtn: "নোট থেকে হ্যাবিট তৈরি করুন",
      saveReflectionBtn: "মতামত সংরক্ষণ করুন",
    },
  };

  // Bidirectional phrase & vocabulary lexicon for reliable instant EN <-> BN auto-translation offline
  const PHRASE_PAIRS = [
    ["morning prayer", "সকালের নামাজ ও দোয়া"],
    ["fajr prayer", "ফজরের নামাজ"],
    ["prayer", "নামাজ"],
    ["quran", "কুরআন তিলাওয়াত"],
    ["hadith", "হাদিস পাঠ"],
    ["deep work", "ডিপ ওয়ার্ক ও মনোযোগ"],
    ["research", "গবেষণা কাজ"],
    ["thesis", "থিসিস কাজ"],
    ["study", "পড়াশোনা"],
    ["statistics", "পরিসংখ্যান"],
    ["python", "পাইথন প্রোগ্রামিং"],
    ["excel", "এক্সেল বিশ্লেষণ"],
    ["data analysis", "ডেটা বিশ্লেষণ"],
    ["coding", "কোডিং অনুশীলন"],
    ["reading", "বই ও আর্টিকেল পড়া"],
    ["read", "পড়া"],
    ["book", "বই"],
    ["exercise", "শারীরিক ব্যায়াম"],
    ["workout", "ব্যায়াম"],
    ["walking", "হাঁটা"],
    ["walk", "হাঁটা"],
    ["running", "দৌড়ানো"],
    ["reading", "পড়া"],
    ["studying", "পড়াশোনা"],
    ["writing", "লেখা"],
    ["meditating", "ধ্যান"],
    ["water", "পানি পান"],
    ["hydration", "পর্যাপ্ত পানি পান"],
    ["sleep early", "তাড়াতাড়ি ঘুমানো"],
    ["sleep", "পর্যাপ্ত ঘুম"],
    ["meditation", "মনোযোগ ও ধ্যান"],
    ["journal", "জার্নাল লেখা"],
    ["reflection", "আত্মপর্যালোচনা ও মতামত"],
    ["marketing", "মার্কেটিং ও ব্র্যান্ডিং"],
    ["video editing", "ভিডিও এডিটিং"],
    ["ai video", "এআই ভিডিও তৈরি"],
    ["job application", "চাকরির আবেদন"],
    ["scholarship", "স্কলারশিপ প্রস্তুতি"],
    ["ielts", "আইইএলটিএস চর্চা"],
    ["budget", "দৈনিক বাজেট ও হিসাব"],
    ["expense", "খরচ হিসাব"],
    ["no social media", "সোশ্যাল মিডিয়া বিরতি"],
    ["no phone", "অপ্রয়োজনীয় ফোন ব্যবহার বর্জন"],
    ["morning", "সকালের"],
    ["evening", "সন্ধ্যার"],
    ["night", "রাতের"],
    ["daily", "দৈনিক"],
    ["weekly", "সাপ্তাহিক"],
    ["minute", "মিনিট"],
    ["minutes", "মিনিট"],
    ["hour", "ঘণ্টা"],
    ["hours", "ঘণ্টা"],
    ["practice", "চর্চা"],
    ["focus", "মনোযোগ"],
    ["review", "রিভিউ ও মূল্যায়ন"],
    ["plan", "পরিকল্পনা"],
    ["clean", "পরিচ্ছন্নতা ও গোছানো"],
    ["family", "পরিবারকে সময় দেওয়া"],
  ];

  function toBanglaDigits(input) {
    const map = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    return String(input).replace(/\d/g, (d) => map[Number(d)]);
  }

  function hasBengali(str) {
    return /[\u0980-\u09FF]/.test(str || "");
  }

  function offlineTranslateEnToBn(text) {
    let out = (text || "").trim();
    if (!out) return "";
    let replaced = out;
    const sorted = [...PHRASE_PAIRS].sort((a, b) => b[0].length - a[0].length);
    for (const [en, bn] of sorted) {
      const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
      replaced = replaced.replace(re, bn);
    }
    replaced = replaced.replace(/\s+(and|&)\s+/gi, " ও ");
    replaced = toBanglaDigits(replaced);
    if (!hasBengali(replaced)) {
      return `দৈনিক চর্চা: ${replaced}`;
    }
    return replaced;
  }

  function offlineTranslateBnToEn(text) {
    let out = (text || "").trim();
    if (!out) return "";
    let replaced = out.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
    const sorted = [...PHRASE_PAIRS].sort((a, b) => b[1].length - a[1].length);
    for (const [en, bn] of sorted) {
      if (replaced.includes(bn)) {
        replaced = replaced.split(bn).join(en.replace(/\b\w/g, (c) => c.toUpperCase()));
      }
    }
    // Clean common Bengali connector particles if surrounded by English words
    replaced = replaced.replace(/\s+(ও|এবং|এর|জন্য)\s+/g, " & ");
    return replaced.trim();
  }

  async function smartTranslate(text, targetLang) {
    const clean = (text || "").trim();
    if (!clean) return "";
    // Try optional GitHub Models / Worker AI if configured in local settings
    try {
      const aiCfg = window.PulseSync && window.PulseSync.getAiConfig();
      if (aiCfg && aiCfg.endpoint && aiCfg.token) {
        const resp = await fetch(aiCfg.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-GitHub-Token": aiCfg.token,
            Authorization: `Bearer ${aiCfg.token}`,
          },
          body: JSON.stringify({
            model: aiCfg.model || "openai/gpt-4o-mini",
            messages: [
              {
                role: "system",
                content:
                  targetLang === "bn"
                    ? "Translate concisely into natural Bangladeshi Bengali for a personal habit tracker. Return ONLY the translated text."
                    : "Translate concisely into natural English for a personal habit tracker. Return ONLY the translated text.",
              },
              { role: "user", content: clean },
            ],
            temperature: 0.2,
            max_tokens: 120,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          const msg = data?.choices?.[0]?.message?.content?.trim();
          if (msg) return msg;
        }
      }
    } catch (_) {
      // Fall through silently to deterministic bilingual dictionary translator
    }
    return targetLang === "bn" ? offlineTranslateEnToBn(clean) : offlineTranslateBnToEn(clean);
  }

  return {
    UI,
    hasBengali,
    toBanglaDigits,
    offlineTranslateEnToBn,
    offlineTranslateBnToEn,
    smartTranslate,
  };
})();
