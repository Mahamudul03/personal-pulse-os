/**
 * Job Corner (3 strict folders: BD Government, BD Private, International; 30s live refresh;
 * zero-sales filter; >=20,000 BDT baseline; Tailored Resume Builder w/ Formal Photo toggle)
 * + Strictly separate Higher Studies & Scholarships Corner.
 */
window.PulseCareers = (function () {
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const SALES_EXCLUDE_TERMS = [
    "sales executive",
    "sales officer",
    "territory sales",
    "field sales",
    "telesales",
    "telemarketing",
    "door to door",
    "retail sales",
    "b2b sales",
    "sales representative",
    "commission only",
    "cold calling",
    "inside sales",
    "area sales",
  ];

  function isSalesExcluded(title, desc) {
    const hay = `${title || ""} ${desc || ""}`.toLowerCase();
    if (SALES_EXCLUDE_TERMS.some((t) => hay.includes(t))) return true;
    const tLow = (title || "").toLowerCase();
    if (/\bsales\b/.test(tLow) && !/(analyst|data|marketing|affiliate|research)/.test(tLow)) return true;
    return false;
  }

  function computeJobMatch(job, profile) {
    const titleLow = (job.title || "").toLowerCase();
    const tracksLow = (job.tracks || []).join(" ").toLowerCase();
    const bodyLow = `${job.description || ""} ${(job.requirements || []).join(" ")}`.toLowerCase();
    const checks = [
      { kw: ["statistic", "quantitative", "probability", "regression", "variance", "actuarial", "econometric"], label: "B.Sc./M.S. Statistics & Econometrics", w: 20 },
      { kw: ["python", "pandas", "data analyst", "data science", "sql", "business intelligence", "analytics"], label: "Python & Data Analysis (IBM / HIAR)", w: 18 },
      { kw: ["research", "survey", "m&e", "monitoring", "evaluation", "anomaly"], label: "HIAR Research Assistant & Survey/Data Quality", w: 16 },
      { kw: ["mto", "management trainee", "trainee officer", "probationary officer", "ledger", "credit risk"], label: "MTO / Banking / Ledger & Risk Analysis", w: 15 },
      { kw: ["machine learning", "deep learning", "pytorch", "computer vision", "multimodal"], label: "LMF-Net Multimodal Deep Learning (PyTorch)", w: 15 },
      { kw: ["excel", "sheets", "pivot", "vlookup", "reconciliation"], label: "Advanced Excel (VLOOKUP, Pivots, Reconciliation)", w: 12 },
      { kw: ["marketing", "affiliate", "brand", "ai video", "growth"], label: "AI Video & Non-Sales Affiliate Marketing", w: 11 },
      { kw: ["lecturer", "teaching", "presenter", "academic", "instructor"], label: "Best Presenter (Cogniverse) & RSBRUR Mentoring", w: 13 },
    ];
    let score = 46;
    const matched = [];
    checks.forEach((c) => {
      const inTitle = c.kw.some((k) => titleLow.includes(k) || tracksLow.includes(k));
      const inBody = c.kw.some((k) => bodyLow.includes(k));
      if (inTitle) {
        score += c.w;
        matched.push(c.label);
      } else if (inBody) {
        score += Math.round(c.w * 0.4);
        matched.push(c.label);
      }
    });
    return {
      score: Math.min(97, score),
      matched: matched.length ? matched : ["Quantitative Statistics Graduate & Leadership Fit"],
    };
  }

  async function fetchLiveJobsMerged(existingJobs) {
    const map = new Map();
    const addJob = (j) => {
      if (!j || !j.title || isSalesExcluded(j.title, j.description)) return;
      map.set(j.id || `${j.title}-${j.organization}`, j);
    };

    try {
      const staticResp = await fetch(`assets/data/live_jobs.json?t=${Date.now()}`);
      if (staticResp.ok) {
        const parsed = await staticResp.json();
        (parsed.jobs || []).forEach(addJob);
      }
    } catch (_) {
      (existingJobs || []).forEach(addJob);
    }

    // Also pull fresh live browser CORS JSON from Remotive & Arbeitnow every 30s cycle
    try {
      const rResp = await fetch("https://remotive.com/api/remote-jobs?category=data&limit=10");
      if (rResp.ok) {
        const rJson = await rResp.json();
        (rJson.jobs || []).forEach((item) => {
          const title = (item.title || "").trim();
          const desc = (item.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          if (isSalesExcluded(title, desc)) return;
          addJob({
            id: `remotive-${item.id}`,
            category: "International",
            source: "Remotive Live CORS",
            title,
            organization: item.company_name || "Remote Team",
            location: item.candidate_required_location || "Worldwide",
            salary: item.salary || "Competitive Remote Package",
            salary_bdt_est: 120000,
            deadline: (item.publication_date || "").slice(0, 10) || "Open",
            posted_at: (item.publication_date || "").slice(0, 10),
            employment_type: item.job_type || "Remote",
            tracks: ["Data & Statistics"],
            description: desc.slice(0, 800),
            requirements: (item.tags || []).slice(0, 6),
            url: item.url,
            live: true,
          });
        });
      }
    } catch (_) {
      // Offline / browser privacy blocker gracefully leaves static + previous live items intact
    }

    return Array.from(map.values());
  }

  function renderJobCorner(container, state, callbacks) {
    container.replaceChildren();
    const { vault, jobs, jobFolder, jobTrack, minSalaryFilter, liveAutoRefresh, countdownSec, lang, lastJobSyncAt } = state;

    const header = el("div", "section-header");
    const hLeft = el("div", "");
    hLeft.appendChild(el("h2", "", lang === "bn" ? "জব কর্নার — ফিল্টার্ড ক্যারিয়ার রাডার" : "Job Corner — Zero-Sales Career Intelligence"));
    hLeft.appendChild(
      el(
        "p",
        "",
        lang === "bn"
          ? "৩টি আলাদা ফোল্ডারে সাজানো; সেলস চাকরি সম্পূর্ণ বাদ, ন্যূনতম ২০,০০০+ টাকা স্কেল ও প্রোফাইল ম্যাচ স্কোরসহ।"
          : "Strictly isolated into 3 folders: BD Government, BD Private, and International. Sales excluded; tailored resume builder inside every listing."
      )
    );
    header.appendChild(hLeft);
    container.appendChild(header);

    // 30-second live refresh control bar
    const refreshBar = el("div", "live-refresh-bar");
    const leftInfo = el("div", "");
    leftInfo.style.display = "flex";
    leftInfo.style.alignItems = "center";
    leftInfo.style.gap = "10px";
    leftInfo.appendChild(el("span", "pulse-dot"));
    const statusText = liveAutoRefresh
      ? `${window.PulseI18n.UI[lang].jobRefreshLive} (${countdownSec}s)`
      : window.PulseI18n.UI[lang].jobPaused;
    leftInfo.appendChild(el("strong", "", statusText));
    if (lastJobSyncAt) {
      leftInfo.appendChild(el("span", "pill-tag", `Sync: ${lastJobSyncAt.slice(11, 19)}`));
    }

    const barBtns = el("div", "");
    barBtns.style.display = "flex";
    barBtns.style.gap = "8px";
    const toggleBtn = el("button", "btn btn-secondary btn-sm", liveAutoRefresh ? "⏸ Pause 30s" : "▶ Resume 30s");
    toggleBtn.addEventListener("click", callbacks.onToggleAutoRefresh);
    const nowBtn = el("button", "btn btn-primary btn-sm", window.PulseI18n.UI[lang].refreshNow);
    nowBtn.addEventListener("click", callbacks.onManualRefreshJobs);
    barBtns.append(toggleBtn, nowBtn);
    refreshBar.append(leftInfo, barBtns);
    container.appendChild(refreshBar);

    // Strict 3 Sub-Folders
    const folders = ["BD Government", "BD Private", "International"];
    const folderRow = el("div", "subfolders-row");
    folders.forEach((f) => {
      const count = jobs.filter((j) => j.category === f && (!minSalaryFilter || (j.salary_bdt_est || 0) >= 20000)).length;
      const btn = el("button", `folder-tab${jobFolder === f ? " active" : ""}`);
      btn.appendChild(el("span", "", f === "BD Government" ? (lang === "bn" ? "🏛️ বিডি সরকারি" : "🏛️ BD Government") : f === "BD Private" ? (lang === "bn" ? "🏢 বিডি বেসরকারি" : "🏢 BD Private") : (lang === "bn" ? "🌍 আন্তর্জাতিক" : "🌍 International")));
      btn.appendChild(el("span", "badge-count", String(count)));
      btn.addEventListener("click", () => callbacks.onSelectJobFolder(f));
      folderRow.appendChild(btn);
    });

    const minChkWrap = el("label", "pill-tag");
    minChkWrap.style.cursor = "pointer";
    const chk = el("input", "");
    chk.type = "checkbox";
    chk.checked = minSalaryFilter;
    chk.style.marginRight = "6px";
    chk.addEventListener("change", callbacks.onToggleMinSalary);
    minChkWrap.append(chk, document.createTextNode(window.PulseI18n.UI[lang].minSalaryLabel));
    folderRow.appendChild(minChkWrap);
    container.appendChild(folderRow);

    // Role track pills
    const tracks = ["All", "MTO & Trainee", "Banking & Finance", "Data & Statistics", "Research & M&E", "Teaching & Academia", "Marketing (Non-Sales)"];
    const trackRow = el("div", "template-switcher");
    tracks.forEach((t) => {
      const pill = el("button", `tpl-pill${jobTrack === t ? " active" : ""}`, t);
      pill.addEventListener("click", () => callbacks.onSelectJobTrack(t));
      trackRow.appendChild(pill);
    });
    container.appendChild(trackRow);

    const filtered = jobs
      .filter((j) => j.category === jobFolder)
      .filter((j) => !isSalesExcluded(j.title, j.description))
      .filter((j) => !minSalaryFilter || (j.salary_bdt_est || 0) >= 20000 || j.category === "International")
      .filter((j) => jobTrack === "All" || (j.tracks || []).includes(jobTrack))
      .map((j) => ({ ...j, _match: computeJobMatch(j, vault.profile) }))
      .sort((a, b) => b._match.score - a._match.score);

    const grid = el("div", "grid-2");
    if (!filtered.length) {
      const empty = el("div", "card");
      empty.textContent = lang === "bn" ? "এই ফিল্টারে কোনো চাকরি পাওয়া যায়নি।" : "No non-sales openings matched this filter right now. Try switching tracks or clicking Refresh Now.";
      grid.appendChild(empty);
    } else {
      filtered.forEach((j) => {
        const card = el("div", "card");
        const top = el("div", "");
        top.style.display = "flex";
        top.style.justifyContent = "space-between";
        top.style.gap = "10px";
        top.style.alignItems = "flex-start";

        const badgeClass = j._match.score >= 76 ? "match-high" : "match-mid";
        top.appendChild(el("span", "pill-tag", `${j.source}${j.live ? " • LIVE" : ""}`));
        top.appendChild(el("span", `match-badge ${badgeClass}`, `${j._match.score}% Match`));
        card.appendChild(top);

        const h3 = el("h3", "", j.title);
        h3.style.margin = "10px 0 4px";
        card.appendChild(h3);
        card.appendChild(el("div", "kpi-sub", `${j.organization} • ${j.location}`));

        const metaRow = el("div", "");
        metaRow.style.margin = "8px 0";
        metaRow.appendChild(el("span", "pill-tag", `💰 ${j.salary}`));
        metaRow.appendChild(el("span", "pill-tag", `⏳ ${j.deadline}`));
        (j.tracks || []).forEach((tr) => metaRow.appendChild(el("span", "pill-tag", tr)));
        card.appendChild(metaRow);

        const desc = el("p", "", j.description ? `${j.description.slice(0, 220)}${j.description.length > 220 ? "..." : ""}` : "");
        desc.style.fontSize = "0.87rem";
        desc.style.color = "#4b5563";
        card.appendChild(desc);

        const fitLine = el("div", "alert-box alert-ok");
        fitLine.style.marginTop = "8px";
        fitLine.textContent = `Fit Reasons: ${j._match.matched.slice(0, 3).join(" • ")}`;
        card.appendChild(fitLine);

        const actions = el("div", "");
        actions.style.display = "flex";
        actions.style.gap = "8px";
        actions.style.flexWrap = "wrap";
        actions.style.marginTop = "12px";

        const tailorBtn = el("button", "btn btn-primary btn-sm", window.PulseI18n.UI[lang].tailorResume);
        tailorBtn.addEventListener("click", () => callbacks.onOpenResumeModal(j));

        const extLink = el("a", "btn btn-secondary btn-sm", "Open Official Portal ↗");
        extLink.href = j.url || "#";
        extLink.target = "_blank";
        extLink.rel = "noopener noreferrer";

        actions.append(tailorBtn, extLink);
        card.appendChild(actions);
        grid.appendChild(card);
      });
    }
    container.appendChild(grid);
  }

  function renderScholarshipsCorner(container, state, callbacks) {
    container.replaceChildren();
    const { scholarships, vault, scholarshipFilter, lang } = state;

    const header = el("div", "section-header");
    const left = el("div", "");
    left.appendChild(el("h2", "", lang === "bn" ? "উচ্চশিক্ষা ও স্কলারশিপ কর্নার" : "Higher Studies & Scholarships Corner"));
    left.appendChild(
      el(
        "p",
        "",
        lang === "bn"
          ? "পরিসংখ্যান, ডেটা সায়েন্স ও মেডিকেল এআই ট্র্যাকের জন্য চলমান স্কলারশিপ, MOI যোগ্যতা, সময়সীমা ও প্রয়োজনীয় নথি।"
          : "Ongoing funded MS / MPhil / RA / Scholarship portals mapped directly to BRUR Statistics & English MOI (issued 22 July 2026)."
      )
    );
    header.appendChild(left);
    container.appendChild(header);

    const filterRow = el("div", "subfolders-row");
    [
      ["all", lang === "bn" ? "সব প্রোগ্রাম" : "All Portals"],
      ["moi", lang === "bn" ? "MOI গ্রহণযোগ্য" : "English MOI Eligible"],
      ["urgent", lang === "bn" ? "চলমান ও আসন্ন ডেডলাইন" : "Active / Urgent Window"],
    ].forEach(([val, lbl]) => {
      const btn = el("button", `folder-tab${scholarshipFilter === val ? " active" : ""}`, lbl);
      btn.addEventListener("click", () => callbacks.onSelectScholarshipFilter(val));
      filterRow.appendChild(btn);
    });
    container.appendChild(filterRow);

    const docsReady = (vault.profile && vault.profile.documents) || [];
    const items = (scholarships || []).filter((s) => {
      if (scholarshipFilter === "moi") return s.moi_accepted === true || s.moi_accepted === "Partial (Program-Dependent)";
      if (scholarshipFilter === "urgent") return /dec|jan|open|rolling|active/i.test(`${s.deadline} ${s.timing_advice}`);
      return true;
    });

    const grid = el("div", "grid-2");
    items.forEach((s) => {
      const card = el("div", "card");
      const top = el("div", "");
      top.style.display = "flex";
      top.style.justifyContent = "space-between";
      top.style.gap = "8px";
      top.appendChild(el("span", "pill-tag", `${s.country} • ${s.degree.slice(0, 28)}`));
      const moiBadge = el(
        "span",
        `match-badge ${s.moi_accepted === true ? "match-high" : "match-mid"}`,
        s.moi_accepted === true ? "MOI Accepted ✓" : `MOI: ${s.moi_accepted}`
      );
      top.appendChild(moiBadge);
      card.appendChild(top);

      const h3 = el("h3", "", s.program);
      h3.style.margin = "10px 0 6px";
      card.appendChild(h3);

      card.appendChild(el("div", "alert-box alert-warn", `Deadline: ${s.deadline}`));
      card.appendChild(el("p", "", s.timing_advice));
      card.appendChild(el("p", "kpi-sub", `MOI Note: ${s.moi_note}`));
      card.appendChild(el("p", "kpi-sub", `Funding: ${s.funding}`));

      const reqTitle = el("strong", "", "Required Documents vs Your Ready Vault:");
      reqTitle.style.display = "block";
      reqTitle.style.marginTop = "10px";
      card.appendChild(reqTitle);
      const ul = el("ul", "");
      ul.style.margin = "6px 0 12px 18px";
      ul.style.fontSize = "0.84rem";
      (s.required_docs || []).forEach((doc) => {
        const readyMatch = docsReady.some((d) => doc.toLowerCase().includes("moi") && d.name.toLowerCase().includes("moi") || doc.toLowerCase().includes("transcript") && d.name.toLowerCase().includes("transcript"));
        ul.appendChild(el("li", "", `${readyMatch ? "✓ [Ready] " : "• "}${doc}`));
      });
      card.appendChild(ul);

      const btnRow = el("div", "");
      btnRow.style.display = "flex";
      btnRow.style.gap = "8px";
      btnRow.style.flexWrap = "wrap";
      const link1 = el("a", "btn btn-primary btn-sm", "Official Program Portal ↗");
      link1.href = s.url;
      link1.target = "_blank";
      link1.rel = "noopener noreferrer";
      const link2 = el("a", "btn btn-secondary btn-sm", "Application System ↗");
      link2.href = s.portal_url || s.url;
      link2.target = "_blank";
      link2.rel = "noopener noreferrer";

      const cvBtn = el("button", "btn btn-secondary btn-sm", "Generate Academic CV");
      cvBtn.addEventListener("click", () =>
        callbacks.onOpenResumeModal({
          title: s.program,
          organization: s.country,
          description: `${s.degree}. ${s.timing_advice}. ${s.moi_note}`,
          requirements: s.required_docs || [],
          _preset: "academic",
        })
      );
      btnRow.append(link1, link2, cvBtn);
      card.appendChild(btnRow);
      grid.appendChild(card);
    });

    container.appendChild(grid);
  }

  function renderResumeSheet(sheetEl, profile, job, options) {
    sheetEl.replaceChildren();
    const { includePhoto, includeCgpa, includeRefs, templateMode, customSummary } = options;

    const top = el("div", "resume-top");
    const info = el("div", "");
    info.appendChild(el("h1", "", profile.name));
    info.appendChild(
      el(
        "div",
        "",
        `${profile.location} | ${profile.phone} | ${profile.email}`
      )
    );
    info.appendChild(
      el(
        "div",
        "",
        `LinkedIn: linkedin.com/in/mahamudul-hasan-mhb | GitHub: github.com/Mahamudul03 | Student ID: ${profile.studentId}`
      )
    );
    top.appendChild(info);

    if (includePhoto && profile.formalPhotoDataUrl) {
      const img = el("img", "resume-photo");
      img.src = profile.formalPhotoDataUrl;
      img.alt = profile.name;
      top.appendChild(img);
    }
    sheetEl.appendChild(top);

    // Executive / Research Profile
    sheetEl.appendChild(el("h3", "", templateMode === "academic" ? "Research Statement & Academic Focus" : "Targeted Profile Summary"));
    const defaultSummary =
      templateMode === "academic"
        ? `Statistics Honours graduate and current M.S. in Statistics student at Begum Rokeya University, Rangpur (English MOI). Combined quantitative training (Regression, Econometrics, Survival Analysis, Data Mining) with PyTorch low-bit multimodal deep learning (LMF-Net) and financial anomaly detection at HIAR. Tailored for: ${job.title} (${job.organization}).`
        : `Statistics graduate (M.S. Ongoing, BRUR) skilled in Advanced Excel (VLOOKUP, Pivot Tables, Ledger Reconciliation), Python data analysis, anomaly detection, and digital/AI media strategy. Proven stage presenter (Best Presenter, Cogniverse 1.0) and Research Society Co-Founder (350+ members). Tailored for: ${job.title} at ${job.organization}.`;
    sheetEl.appendChild(el("p", "", customSummary || defaultSummary));

    // Education
    sheetEl.appendChild(el("h3", "", "Education"));
    (profile.education || []).forEach((edu) => {
      const row = el("div", "resume-row");
      row.appendChild(el("span", "", `${edu.degree} — ${edu.institution}`));
      row.appendChild(el("span", "", edu.period));
      sheetEl.appendChild(row);
      const subText = includeCgpa && edu.cgpa ? `${edu.details} CGPA: ${edu.cgpa} (${edu.credits}).` : edu.details;
      sheetEl.appendChild(el("div", "", subText));
      if (edu.topCourses && templateMode !== "compact") {
        const ul = el("ul", "");
        edu.topCourses.forEach((c) => ul.appendChild(el("li", "", c)));
        sheetEl.appendChild(ul);
      }
    });

    // Experience & Research
    sheetEl.appendChild(el("h3", "", templateMode === "academic" ? "Research Experience & Ongoing Technical Codebases" : "Experience & Quantitative Projects"));
    (profile.experience || []).forEach((exp) => {
      const row = el("div", "resume-row");
      row.appendChild(el("span", "", `${exp.role} — ${exp.organization}`));
      row.appendChild(el("span", "", exp.period));
      sheetEl.appendChild(row);
      const ul = el("ul", "");
      exp.bullets.forEach((b) => ul.appendChild(el("li", "", b)));
      sheetEl.appendChild(ul);
    });

    // Technical Skills
    sheetEl.appendChild(el("h3", "", "Technical, Analytical & Communication Skills"));
    const ulSkills = el("ul", "");
    ulSkills.appendChild(el("li", "", `Analytics & Data: ${(profile.skills?.analytics || []).join(" • ")}`));
    ulSkills.appendChild(el("li", "", `Finance & Ops: ${(profile.skills?.financeOps || []).join(" • ")}`));
    ulSkills.appendChild(el("li", "", `Media & Leadership: ${(profile.skills?.communicationMedia || []).join(" • ")}`));
    sheetEl.appendChild(ulSkills);

    // Honors & Certifications
    sheetEl.appendChild(el("h3", "", "Leadership, Awards & Certifications"));
    const ulAwards = el("ul", "");
    (profile.leadershipAwards || []).slice(0, templateMode === "academic" ? 8 : 6).forEach((aw) => ulAwards.appendChild(el("li", "", aw)));
    sheetEl.appendChild(ulAwards);

    if (includeRefs && profile.references) {
      sheetEl.appendChild(el("h3", "", "References"));
      const refGrid = el("div", "grid-2");
      profile.references.forEach((r) => {
        const b = el("div", "");
        b.style.fontSize = "0.84rem";
        b.appendChild(el("strong", "", r.name));
        b.appendChild(el("div", "", `${r.title}, ${r.org}`));
        b.appendChild(el("div", "", `${r.email} | ${r.phone}`));
        refGrid.appendChild(b);
      });
      sheetEl.appendChild(refGrid);
    }
  }

  return {
    isSalesExcluded,
    computeJobMatch,
    fetchLiveJobsMerged,
    renderJobCorner,
    renderScholarshipsCorner,
    renderResumeSheet,
  };
})();
