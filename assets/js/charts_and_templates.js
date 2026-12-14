/**
 * 12 Canva-Inspired Habit Tracker Templates + Overall Flowchart + HTML5 Canvas Charts
 * Renders strictly through safe DOM nodes (`textContent`), full English & Bangla support,
 * and dynamic Custom N-Day window statistical reports.
 */
window.PulseHabits = (function () {
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function localIsoDate(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getLastNDates(n) {
    const count = Math.max(1, Math.min(365, Number(n) || 14));
    const arr = [];
    for (let i = count - 1; i >= 0; i--) {
      arr.push(localIsoDate(-i));
    }
    return arr;
  }

  function habitLabel(h, lang) {
    if (lang === "bn") return h.title_bn || h.title_en || "অভ্যাস";
    return h.title_en || h.title_bn || "Habit";
  }

  function computeHabitStreak(habit) {
    let streak = 0;
    const today = localIsoDate(0);
    let startOffset = habit.logs && habit.logs[today] ? 0 : -1;
    for (let i = startOffset; i >= -365; i--) {
      const ds = localIsoDate(i);
      if (habit.logs && habit.logs[ds]) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  }

  function computeWindowStats(habits, windowDays) {
    const dates = getLastNDates(windowDays);
    const totalHabits = Math.max(1, habits.length);
    const dailySeries = dates.map((ds) => {
      let done = 0;
      for (const h of habits) {
        if (h.logs && h.logs[ds]) done++;
      }
      return {
        date: ds,
        done,
        pct: Math.round((done / totalHabits) * 100),
      };
    });
    const avgPct = dailySeries.length
      ? Math.round(dailySeries.reduce((s, d) => s + d.pct, 0) / dailySeries.length)
      : 0;
    const bestStreak = habits.reduce((mx, h) => Math.max(mx, computeHabitStreak(h)), 0);
    const totalTargetMinutes = habits.reduce((s, h) => s + (Number(h.targetMinutes) || 0), 0);

    const catMap = {};
    for (const h of habits) {
      const cat = h.category || "general";
      if (!catMap[cat]) catMap[cat] = { done: 0, possible: 0 };
      catMap[cat].possible += dates.length;
      for (const ds of dates) {
        if (h.logs && h.logs[ds]) catMap[cat].done++;
      }
    }
    return { dates, dailySeries, avgPct, bestStreak, totalTargetMinutes, catMap };
  }

  const TEMPLATES = [
    { id: "yearly", en: "1. Yearly Pixel Grid", bn: "১. ইয়ারলি পিক্সেল গ্রিড" },
    { id: "mandala", en: "2. Circular Mandala", bn: "২. সার্কুলার ম্যান্ডালা" },
    { id: "monthly", en: "3. Beige Monthly Calendar", bn: "৩. মাসিক ক্যালেন্ডার" },
    { id: "weekly", en: "4. Monochrome Weekly", bn: "৪. সাপ্তাহিক ম্যাট্রিক্স" },
    { id: "daily", en: "5. Daily Routine & Focus", bn: "৫. দৈনিক রুটিন ও টাইমার" },
    { id: "sprint30", en: "6. 30-Day Sprint", bn: "৬. ৩০-দিনের স্প্রিন্ট" },
    { id: "hard75", en: "7. 75-Hard Discipline", bn: "৭. ৭৫-হার্ড চ্যালেঞ্জ" },
    { id: "customN", en: "8. Custom N-Day Report", bn: "৮. কাস্টম N-দিন রিপোর্ট" },
    { id: "assignments", en: "9. Assignment Pipeline", bn: "৯. অ্যাসাইনমেন্ট ও থিসিস" },
    { id: "reading", en: "10. Book & Paper Log", bn: "১০. বই ও পেপার পাঠ" },
    { id: "wellness", en: "11. Wellness, Sleep & Water", bn: "১১. ঘুম, মুড ও পানি" },
    { id: "budget", en: "12. Sage Budget Ledger", bn: "১২. সেজ বাজেট ও খরচ" },
    { id: "flowchart", en: "13. System Flowchart & Graphs", bn: "১৩. সামগ্রিক ফ্লোচার্ট ও গ্রাফ" },
  ];

  const CAT_LABELS = {
    spiritual: { en: "Spiritual", bn: "আধ্যাত্মিক" },
    research: { en: "Research", bn: "গবেষণা" },
    academic: { en: "Academic", bn: "পড়াশোনা" },
    career: { en: "Career", bn: "ক্যারিয়ার" },
    creative: { en: "Media", bn: "মিডিয়া" },
    wellness: { en: "Wellness", bn: "স্বাস্থ্য" },
    mindset: { en: "Mindset", bn: "মনন" },
    general: { en: "General", bn: "সাধারণ" },
  };

  function drawLineTrendChart(canvas, series, lang) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(300, canvas.clientWidth || 560);
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const padL = 40;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const cw = width - padL - padR;
    const ch = height - padT - padB;

    // Grid lines
    ctx.font = '11px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
    ctx.strokeStyle = "#e6e3da";
    ctx.fillStyle = "#6c736e";
    for (let p = 0; p <= 100; p += 25) {
      const y = padT + ch - (p / 100) * ch;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(width - padR, y);
      ctx.stroke();
      ctx.fillText(`${p}%`, 4, y + 4);
    }

    if (!series.length) return;
    const stepX = series.length > 1 ? cw / (series.length - 1) : 0;

    // Area fill
    const grad = ctx.createLinearGradient(0, padT, 0, padT + ch);
    grad.addColorStop(0, "rgba(47, 87, 69, 0.28)");
    grad.addColorStop(1, "rgba(47, 87, 69, 0.01)");
    ctx.beginPath();
    series.forEach((pt, i) => {
      const x = series.length === 1 ? padL + cw / 2 : padL + i * stepX;
      const y = padT + ch - (pt.pct / 100) * ch;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    const lastX = series.length === 1 ? padL + cw / 2 : padL + (series.length - 1) * stepX;
    ctx.lineTo(lastX, padT + ch);
    ctx.lineTo(series.length === 1 ? padL + cw / 2 : padL, padT + ch);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Main line
    ctx.beginPath();
    series.forEach((pt, i) => {
      const x = series.length === 1 ? padL + cw / 2 : padL + i * stepX;
      const y = padT + ch - (pt.pct / 100) * ch;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#2f5745";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Points & X axis labels
    const labelEvery = Math.max(1, Math.ceil(series.length / 7));
    series.forEach((pt, i) => {
      const x = series.length === 1 ? padL + cw / 2 : padL + i * stepX;
      const y = padT + ch - (pt.pct / 100) * ch;
      if (series.length <= 45 || i % labelEvery === 0 || i === series.length - 1) {
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#16231c";
        ctx.fill();
      }
      if (i % labelEvery === 0 || i === series.length - 1) {
        ctx.fillStyle = "#5b635e";
        const lbl = pt.date.slice(5);
        ctx.fillText(lang === "bn" ? window.PulseI18n.toBanglaDigits(lbl) : lbl, Math.max(2, x - 14), height - 10);
      }
    });
  }

  function drawCategoryBarChart(canvas, catMap, lang) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(280, canvas.clientWidth || 460);
    const height = 220;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const entries = Object.entries(catMap);
    if (!entries.length) return;
    const padT = 16;
    const padB = 34;
    const padL = 16;
    const padR = 16;
    const barGap = 12;
    const barW = Math.max(18, (width - padL - padR - barGap * (entries.length - 1)) / entries.length);
    const ch = height - padT - padB;

    ctx.font = width < 420 ? '10px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif' : '11px "Noto Sans Bengali", "Plus Jakarta Sans", sans-serif';
    entries.forEach(([cat, val], idx) => {
      const pct = val.possible ? Math.round((val.done / val.possible) * 100) : 0;
      const x = padL + idx * (barW + barGap);
      const bh = (pct / 100) * ch;
      const y = padT + ch - bh;

      ctx.fillStyle = "#e8ede9";
      ctx.fillRect(x, padT, barW, ch);
      ctx.fillStyle = pct >= 70 ? "#2f5745" : pct >= 40 ? "#4a966d" : "#b45309";
      ctx.fillRect(x, y, barW, bh);

      ctx.fillStyle = "#191d1b";
      ctx.textAlign = "center";
      ctx.fillText(`${pct}%`, x + barW / 2, Math.max(12, y - 5));
      const catName = (CAT_LABELS[cat] && CAT_LABELS[cat][lang]) || cat;
      ctx.fillStyle = "#5b635e";
      const maxLen = width < 420 ? 6 : 9;
      ctx.fillText(catName.slice(0, maxLen), x + barW / 2, height - 10);
    });
    ctx.textAlign = "left";
  }

  function renderMatrixTable(habits, dates, lang, onToggle) {
    const wrap = el("div", "matrix-scroll");
    const table = el("table", "tracker-table");
    const thead = el("thead");
    const hr = el("tr");
    hr.appendChild(el("th", "", lang === "bn" ? "অভ্যাস / টাস্ক" : "Habit / Task"));
    dates.forEach((ds) => {
      const short = ds.slice(8);
      hr.appendChild(el("th", "", lang === "bn" ? window.PulseI18n.toBanglaDigits(short) : short));
    });
    hr.appendChild(el("th", "", lang === "bn" ? "স্ট্রিক" : "Streak"));
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = el("tbody");
    habits.forEach((h) => {
      const tr = el("tr");
      tr.appendChild(el("td", "habit-name-cell", habitLabel(h, lang)));
      dates.forEach((ds) => {
        const td = el("td");
        const done = Boolean(h.logs && h.logs[ds]);
        const btn = el("button", `cell-box${done ? " done" : ""}`, done ? "✓" : "");
        btn.type = "button";
        btn.title = `${habitLabel(h, lang)} — ${ds}`;
        btn.addEventListener("click", () => onToggle(h.id, ds));
        td.appendChild(btn);
        tr.appendChild(td);
      });
      tr.appendChild(el("td", "", `${computeHabitStreak(h)}d`));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function renderCircularMandalaSvg(habit, onToggle, lang) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 360 360");
    svg.setAttribute("style", "width:100%;max-width:390px;display:block;margin:8px auto;");

    const cx = 180;
    const cy = 180;
    const outerR = 158;
    const innerR = 76;

    for (let day = 1; day <= daysInMonth; day++) {
      const a0 = ((day - 1) / daysInMonth) * Math.PI * 2 - Math.PI / 2;
      const a1 = (day / daysInMonth) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + outerR * Math.cos(a0);
      const y1 = cy + outerR * Math.sin(a0);
      const x2 = cx + outerR * Math.cos(a1);
      const y2 = cy + outerR * Math.sin(a1);
      const x3 = cx + innerR * Math.cos(a1);
      const y3 = cy + innerR * Math.sin(a1);
      const x4 = cx + innerR * Math.cos(a0);
      const y4 = cy + innerR * Math.sin(a0);

      const ds = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const done = Boolean(habit.logs && habit.logs[ds]);

      const path = document.createElementNS(svgNS, "path");
      path.setAttribute(
        "d",
        `M ${x1} ${y1} A ${outerR} ${outerR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 0 0 ${x4} ${y4} Z`
      );
      path.setAttribute("fill", done ? "#2f5745" : "#efeae0");
      path.setAttribute("stroke", "#ffffff");
      path.setAttribute("stroke-width", "1.6");
      path.setAttribute("style", "cursor:pointer;transition:fill .15s ease;");
      path.addEventListener("click", () => onToggle(habit.id, ds));
      svg.appendChild(path);

      const am = (a0 + a1) / 2;
      const tx = cx + ((outerR + innerR) / 2) * Math.cos(am);
      const ty = cy + ((outerR + innerR) / 2) * Math.sin(am);
      const txt = document.createElementNS(svgNS, "text");
      txt.setAttribute("x", tx);
      txt.setAttribute("y", ty + 4);
      txt.setAttribute("text-anchor", "middle");
      txt.setAttribute("font-size", "9.5");
      txt.setAttribute("font-weight", "700");
      txt.setAttribute("fill", done ? "#ffffff" : "#44403c");
      txt.setAttribute("pointer-events", "none");
      txt.textContent = lang === "bn" ? window.PulseI18n.toBanglaDigits(day) : String(day);
      svg.appendChild(txt);
    }

    const centerCircle = document.createElementNS(svgNS, "circle");
    centerCircle.setAttribute("cx", cx);
    centerCircle.setAttribute("cy", cy);
    centerCircle.setAttribute("r", innerR - 8);
    centerCircle.setAttribute("fill", "#faf8f3");
    centerCircle.setAttribute("stroke", "#d6d0c2");
    svg.appendChild(centerCircle);

    const cTitle = document.createElementNS(svgNS, "text");
    cTitle.setAttribute("x", cx);
    cTitle.setAttribute("y", cy - 4);
    cTitle.setAttribute("text-anchor", "middle");
    cTitle.setAttribute("font-size", "11");
    cTitle.setAttribute("font-weight", "800");
    cTitle.setAttribute("fill", "#191d1b");
    cTitle.textContent = habitLabel(habit, lang).slice(0, 18);
    svg.appendChild(cTitle);

    const cSub = document.createElementNS(svgNS, "text");
    cSub.setAttribute("x", cx);
    cSub.setAttribute("y", cy + 16);
    cSub.setAttribute("text-anchor", "middle");
    cSub.setAttribute("font-size", "10");
    cSub.setAttribute("fill", "#2f5745");
    cSub.textContent = `${computeHabitStreak(habit)}d streak`;
    svg.appendChild(cSub);

    return svg;
  }

  function renderFlowchartSvg(habits, reflections, stats, lang) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 920 260");
    svg.setAttribute("style", "width:100%;min-width:680px;height:auto;display:block;");

    const nodes = [
      {
        x: 20,
        y: 80,
        w: 155,
        h: 92,
        fill: "#e2ede7",
        stroke: "#2f5745",
        title: lang === "bn" ? "১. সকালের শুরু" : "1. Dawn Cue",
        sub: `${habits.filter((h) => (h.timeBlock || "").startsWith("05")).length || 1} core block`,
      },
      {
        x: 210,
        y: 34,
        w: 170,
        h: 84,
        fill: "#eef3f8",
        stroke: "#1d4ed8",
        title: lang === "bn" ? "২. গবেষণা ও পাঠ" : "2. Research & Study",
        sub: `${habits.filter((h) => ["research", "academic"].includes(h.category)).length} tracks`,
      },
      {
        x: 210,
        y: 144,
        w: 170,
        h: 84,
        fill: "#fef3c7",
        stroke: "#b45309",
        title: lang === "bn" ? "৩. ক্যারিয়ার ও মিডিয়া" : "3. Career & Media",
        sub: `${habits.filter((h) => ["career", "creative"].includes(h.category)).length} tracks`,
      },
      {
        x: 425,
        y: 80,
        w: 165,
        h: 92,
        fill: "#16231c",
        stroke: "#16231c",
        ink: "#ffffff",
        title: lang === "bn" ? "৪. দৈনিক স্কোর" : "4. Execution Score",
        sub: `${stats.avgPct}% avg rate`,
      },
      {
        x: 635,
        y: 80,
        w: 255,
        h: 92,
        fill: "#fffdf7",
        stroke: "#b45309",
        title: lang === "bn" ? "৫. আমার মতামত ও হাদিস" : "5. Reflections & Habit Loop",
        sub: `${(reflections || []).length} notes • ${stats.bestStreak}d max streak`,
      },
    ];

    const arrows = [
      "M 175 118 L 210 76",
      "M 175 134 L 210 186",
      "M 380 76 L 425 118",
      "M 380 186 L 425 134",
      "M 590 126 L 635 126",
    ];
    arrows.forEach((d) => {
      const p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", d);
      p.setAttribute("stroke", "#64748b");
      p.setAttribute("stroke-width", "2.2");
      p.setAttribute("fill", "none");
      svg.appendChild(p);
    });

    nodes.forEach((n) => {
      const rect = document.createElementNS(svgNS, "rect");
      rect.setAttribute("x", n.x);
      rect.setAttribute("y", n.y);
      rect.setAttribute("width", n.w);
      rect.setAttribute("height", n.h);
      rect.setAttribute("rx", "14");
      rect.setAttribute("fill", n.fill);
      rect.setAttribute("stroke", n.stroke);
      rect.setAttribute("stroke-width", "1.6");
      svg.appendChild(rect);

      const t1 = document.createElementNS(svgNS, "text");
      t1.setAttribute("x", n.x + 14);
      t1.setAttribute("y", n.y + 38);
      t1.setAttribute("font-size", "13");
      t1.setAttribute("font-weight", "800");
      t1.setAttribute("fill", n.ink || "#181c1a");
      t1.textContent = n.title;
      svg.appendChild(t1);

      const t2 = document.createElementNS(svgNS, "text");
      t2.setAttribute("x", n.x + 14);
      t2.setAttribute("y", n.y + 62);
      t2.setAttribute("font-size", "11.5");
      t2.setAttribute("fill", n.ink ? "#cbd5e1" : "#5b635e");
      t2.textContent = n.sub;
      svg.appendChild(t2);
    });

    return svg;
  }

  function renderTemplateStage(container, state, callbacks) {
    container.replaceChildren();
    const { vault, lang, activeTemplate, windowDays, selectedHabitId } = state;
    const habits = vault.habits || [];
    const today = localIsoDate(0);
    const activeHabit = habits.find((h) => h.id === selectedHabitId) || habits[0];

    const panel = el("div", "card");
    if (activeTemplate === "monthly") panel.classList.add("tpl-theme-beige");
    else if (activeTemplate === "daily") panel.classList.add("tpl-theme-blue");
    else if (activeTemplate === "budget" || activeTemplate === "wellness") panel.classList.add("tpl-theme-sage");
    else if (activeTemplate === "weekly") panel.classList.add("tpl-theme-mono");

    if (activeTemplate === "yearly") {
      panel.appendChild(el("h3", "", lang === "bn" ? "১. ইয়ারলি ৩৬৫-দিন কনসিস্টেন্সি গ্রিড" : "1. Yearly 365-Day Consistency Grid"));
      panel.appendChild(
        el("p", "kpi-sub", lang === "bn" ? "প্রতিটি বর্গক্ষেত্র একটি দিন নির্দেশ করে; ক্লিক করে সেই দিনের হ্যাবিট আপডেট করুন।" : "Every tile represents one day across the past year — darker green indicates higher daily completion.")
      );
      const gridWrap = el("div", "yearly-heatmap-wrap");
      gridWrap.style.marginTop = "14px";
      const grid = el("div", "yearly-heatmap");
      grid.style.minWidth = "560px";
      const totalHabits = Math.max(1, habits.length);
      for (let offset = -364; offset <= 0; offset++) {
        const ds = localIsoDate(offset);
        let done = 0;
        habits.forEach((h) => {
          if (h.logs && h.logs[ds]) done++;
        });
        const ratio = done / totalHabits;
        const lvl = ratio === 0 ? "" : ratio < 0.3 ? "l1" : ratio < 0.6 ? "l2" : ratio < 0.85 ? "l3" : "l4";
        const btn = el("button", `heat-cell ${lvl}`);
        btn.type = "button";
        btn.title = `${ds}: ${done}/${habits.length}`;
        btn.addEventListener("click", () => {
          if (activeHabit) callbacks.onToggleHabit(activeHabit.id, ds);
        });
        grid.appendChild(btn);
      }
      gridWrap.appendChild(grid);
      panel.appendChild(gridWrap);
    } else if (activeTemplate === "mandala") {
      panel.appendChild(el("h3", "", lang === "bn" ? "২. সার্কুলার ম্যান্ডালা মাসিক হুইল" : "2. Circular Mandala Monthly Habit Wheel"));
      if (habits.length) {
        const pickerRow = el("div", "");
        pickerRow.style.marginBottom = "10px";
        const sel = el("select", "select");
        habits.forEach((h) => {
          const opt = el("option", "", habitLabel(h, lang));
          opt.value = h.id;
          if (activeHabit && h.id === activeHabit.id) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", (e) => callbacks.onSelectHabit(e.target.value));
        pickerRow.appendChild(sel);
        panel.appendChild(pickerRow);
        panel.appendChild(renderCircularMandalaSvg(activeHabit, callbacks.onToggleHabit, lang));
      }
    } else if (activeTemplate === "monthly") {
      const now = new Date();
      const y = now.getFullYear();
      const m = now.getMonth();
      const daysCount = new Date(y, m + 1, 0).getDate();
      panel.appendChild(
        el("h3", "", `${lang === "bn" ? "৩. বেইজ এডিটোরিয়াল মাসিক ক্যালেন্ডার" : "3. Beige Editorial Monthly Calendar"} (${now.toLocaleString("en-US", { month: "long", year: "numeric" })})`)
      );
      const grid = el("div", "calendar-grid-7");
      grid.style.marginTop = "12px";
      for (let d = 1; d <= daysCount; d++) {
        const ds = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
        const done = habits.filter((h) => h.logs && h.logs[ds]).length;
        const pct = habits.length ? Math.round((done / habits.length) * 100) : 0;
        const box = el("div", `cal-day-box${ds === today ? " today" : ""}`);
        box.appendChild(el("strong", "", lang === "bn" ? window.PulseI18n.toBanglaDigits(d) : String(d)));
        const stat = el("span", "kpi-sub", `${pct}% (${done}/${habits.length})`);
        stat.style.color = pct >= 70 ? "#166534" : "#78350f";
        box.appendChild(stat);
        box.addEventListener("click", () => {
          if (activeHabit) callbacks.onToggleHabit(activeHabit.id, ds);
        });
        box.style.cursor = "pointer";
        grid.appendChild(box);
      }
      panel.appendChild(grid);
    } else if (activeTemplate === "weekly") {
      panel.appendChild(el("h3", "", lang === "bn" ? "৪. মনোক্রোম ৭-দিনের সাপ্তাহিক প্ল্যানার" : "4. Monochrome Weekly Planner"));
      panel.appendChild(renderMatrixTable(habits, getLastNDates(7), lang, callbacks.onToggleHabit));
    } else if (activeTemplate === "daily") {
      panel.appendChild(el("h3", "", lang === "bn" ? "৫. ব্লু-হোয়াইট ডেইলি রুটিন ও টাইমব্লক" : "5. Editorial Daily Routine & Timeblock Planner"));
      const grid = el("div", "grid-2");
      grid.style.marginTop = "12px";
      habits.forEach((h) => {
        const done = Boolean(h.logs && h.logs[today]);
        const row = el("div", `habit-list-item${done ? " checked" : ""}`);
        const left = el("div", "");
        left.appendChild(el("div", "", `${h.timeBlock || "Anytime"} — ${habitLabel(h, lang)}`));
        left.appendChild(el("div", "kpi-sub", `${h.targetMinutes || 20} min • ${h.critical ? (lang === "bn" ? "জরুরি" : "Critical") : (lang === "bn" ? "নিয়মিত" : "Standard")}`));
        const actions = el("div", "");
        actions.style.display = "flex";
        actions.style.gap = "6px";
        const startBtn = el("button", "btn btn-secondary btn-sm", "▶ Timer");
        startBtn.addEventListener("click", () => callbacks.onStartHabitTimer(h));
        const chk = el("button", "habit-check-btn", done ? "✓" : "");
        chk.addEventListener("click", () => callbacks.onToggleHabit(h.id, today));
        actions.append(startBtn, chk);
        row.append(left, actions);
        grid.appendChild(row);
      });
      panel.appendChild(grid);
    } else if (activeTemplate === "sprint30") {
      panel.appendChild(el("h3", "", lang === "bn" ? "৬. ৩০-দিনের স্ট্যাম্প স্প্রিন্ট কার্ড" : "6. 30-Day Habit Sprint Stamp Card"));
      if (activeHabit) {
        const sel = el("select", "select");
        sel.style.marginBottom = "12px";
        habits.forEach((h) => {
          const opt = el("option", "", habitLabel(h, lang));
          opt.value = h.id;
          if (h.id === activeHabit.id) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", (e) => callbacks.onSelectHabit(e.target.value));
        panel.appendChild(sel);

        const sGrid = el("div", "sprint-grid");
        getLastNDates(30).forEach((ds, idx) => {
          const done = Boolean(activeHabit.logs && activeHabit.logs[ds]);
          const tile = el("div", `sprint-tile${done ? " done" : ""}`);
          tile.appendChild(el("div", "", `D${idx + 1}`));
          tile.appendChild(el("div", "kpi-sub", ds.slice(5)));
          if (done) tile.querySelector(".kpi-sub").style.color = "#d1fae5";
          tile.addEventListener("click", () => callbacks.onToggleHabit(activeHabit.id, ds));
          sGrid.appendChild(tile);
        });
        panel.appendChild(sGrid);
      }
    } else if (activeTemplate === "hard75") {
      const start = vault.challenge75Start || localIsoDate(-16);
      const startDate = new Date(start);
      const nowDate = new Date();
      const dayNum = Math.min(75, Math.max(1, Math.floor((nowDate - startDate) / 86400000) + 1));
      panel.appendChild(el("h3", "", lang === "bn" ? `৭. ৭৫-হার্ড ডিসিপ্লিন প্রোটোকল (দিন ${window.PulseI18n.toBanglaDigits(dayNum)} / ৭৫)` : `7. 75-Hard Discipline Protocol (Day ${dayNum} / 75)`));
      const pillars = habits.filter((h) => h.critical);
      const allCritDone = pillars.length > 0 && pillars.every((h) => h.logs && h.logs[today]);
      const statusBox = el("div", `alert-box ${allCritDone ? "alert-ok" : "alert-warn"}`);
      statusBox.textContent = allCritDone
        ? lang === "bn"
          ? "আজকের সব ক্রিটিক্যাল পিলার সম্পন্ন হয়েছে!"
          : "All critical pillars cleared for today!"
        : lang === "bn"
        ? "সতর্কতা: দিনের ক্রিটিক্যাল অভ্যাস বাকি আছে — ৭৫-হার্ড স্ট্রিক বাঁচাতে সম্পন্ন করুন।"
        : "Protocol alert: Complete every non-negotiable pillar before midnight to preserve streak.";
      panel.appendChild(statusBox);

      const list = el("div", "");
      list.style.marginTop = "12px";
      pillars.forEach((h) => {
        const done = Boolean(h.logs && h.logs[today]);
        const row = el("div", `habit-list-item${done ? " checked" : ""}`);
        row.appendChild(el("span", "", habitLabel(h, lang)));
        const btn = el("button", "habit-check-btn", done ? "✓" : "");
        btn.addEventListener("click", () => callbacks.onToggleHabit(h.id, today));
        row.appendChild(btn);
        list.appendChild(row);
      });
      panel.appendChild(list);
    } else if (activeTemplate === "customN") {
      panel.appendChild(el("h3", "", lang === "bn" ? `৮. কাস্টম ${window.PulseI18n.toBanglaDigits(windowDays)}-দিনের পারফরম্যান্স রিপোর্ট` : `8. Custom ${windowDays}-Day Rolling Performance Matrix`));
      panel.appendChild(renderMatrixTable(habits, getLastNDates(Math.min(31, windowDays)), lang, callbacks.onToggleHabit));
    } else if (activeTemplate === "assignments") {
      panel.appendChild(el("h3", "", lang === "bn" ? "৯. মাস্টার্স ও গবেষণা অ্যাসাইনমেন্ট ট্র্যাকার" : "9. Academic & Research Assignment Pipeline"));
      const form = el("div", "grid-3");
      form.style.margin = "12px 0";
      const inCourse = el("input", "input");
      inCourse.placeholder = lang === "bn" ? "কোর্স / প্রজেক্ট" : "Course / Track";
      const inTitle = el("input", "input");
      inTitle.placeholder = lang === "bn" ? "টাস্ক শিরোনাম" : "Deliverable Title";
      const addBtn = el("button", "btn btn-primary", lang === "bn" ? "+ অ্যাসাইনমেন্ট যুক্ত করুন" : "+ Add Deliverable");
      addBtn.addEventListener("click", () => {
        if (!inTitle.value.trim()) return;
        callbacks.onAddAssignment({
          id: `a-${Date.now()}`,
          course: inCourse.value.trim() || "M.S. Statistics",
          title: inTitle.value.trim(),
          dueDate: localIsoDate(7),
          progress: 10,
          priority: "High",
        });
      });
      form.append(inCourse, inTitle, addBtn);
      panel.appendChild(form);

      (vault.assignments || []).forEach((a) => {
        const box = el("div", "habit-list-item");
        const info = el("div", "");
        info.appendChild(el("strong", "", `${a.title}`));
        info.appendChild(el("div", "kpi-sub", `${a.course} • Due: ${a.dueDate} • ${a.priority} • ${a.progress}%`));
        const bump = el("button", "btn btn-secondary btn-sm", "+15%");
        bump.addEventListener("click", () => callbacks.onAdvanceAssignment(a.id));
        box.append(info, bump);
        panel.appendChild(box);
      });
    } else if (activeTemplate === "reading") {
      panel.appendChild(el("h3", "", lang === "bn" ? "১০. বই ও গবেষণাপত্র পাঠ ট্র্যাকার" : "10. Book & Research Paper Reading Log"));
      (vault.readingList || []).forEach((b) => {
        const pct = Math.min(100, Math.round((b.readPages / Math.max(1, b.totalPages)) * 100));
        const box = el("div", "habit-list-item");
        const left = el("div", "");
        left.appendChild(el("strong", "", `[${b.category}] ${b.title}`));
        left.appendChild(el("div", "kpi-sub", `${b.readPages}/${b.totalPages} pages (${pct}%) — ${b.notes || ""}`));
        const plus = el("button", "btn btn-secondary btn-sm", "+15p");
        plus.addEventListener("click", () => callbacks.onAddReadingPages(b.id, 15));
        box.append(left, plus);
        panel.appendChild(box);
      });
    } else if (activeTemplate === "wellness") {
      panel.appendChild(el("h3", "", lang === "bn" ? "১১. ওয়েলনেস: ঘুম, মুড ও পানি পান" : "11. Wellness Journal: Hydration, Sleep & Mood"));
      const log = (vault.wellnessLogs && vault.wellnessLogs[today]) || { waterCups: 0, sleepHours: 7, mood: 4, energy: 4 };
      const cupsRow = el("div", "");
      cupsRow.style.display = "flex";
      cupsRow.style.gap = "8px";
      cupsRow.style.flexWrap = "wrap";
      cupsRow.style.margin = "12px 0";
      for (let i = 1; i <= 8; i++) {
        const filled = i <= (log.waterCups || 0);
        const btn = el("button", `btn btn-sm ${filled ? "btn-primary" : "btn-secondary"}`, `💧 ${i}`);
        btn.addEventListener("click", () => callbacks.onUpdateWellness(today, { waterCups: i }));
        cupsRow.appendChild(btn);
      }
      panel.appendChild(cupsRow);

      const controls = el("div", "grid-2");
      const sleepWrap = el("div", "field");
      sleepWrap.appendChild(el("label", "", `${lang === "bn" ? "আজকের ঘুম (ঘণ্টা)" : "Sleep Duration (Hours)"}: ${log.sleepHours}h`));
      const sleepInp = el("input", "input");
      sleepInp.type = "range";
      sleepInp.min = "4";
      sleepInp.max = "11";
      sleepInp.step = "0.5";
      sleepInp.value = String(log.sleepHours || 7);
      sleepInp.addEventListener("change", (e) => callbacks.onUpdateWellness(today, { sleepHours: Number(e.target.value) }));
      sleepWrap.appendChild(sleepInp);

      const moodWrap = el("div", "field");
      moodWrap.appendChild(el("label", "", `${lang === "bn" ? "মুড ও এনার্জি (১-৫)" : "Mood & Energy Rating (1-5)"}: ${log.mood}/5`));
      const moodInp = el("input", "input");
      moodInp.type = "range";
      moodInp.min = "1";
      moodInp.max = "5";
      moodInp.step = "1";
      moodInp.value = String(log.mood || 4);
      moodInp.addEventListener("change", (e) => callbacks.onUpdateWellness(today, { mood: Number(e.target.value) }));
      moodWrap.appendChild(moodInp);

      controls.append(sleepWrap, moodWrap);
      panel.appendChild(controls);
    } else if (activeTemplate === "budget") {
      panel.appendChild(el("h3", "", lang === "bn" ? "১২. সেজ পেপার বাজেট ও খরচ লেজার" : "12. Sage Paper Budget & Expense Ledger (BDT)"));
      const entries = vault.budgetEntries || [];
      const inc = entries.filter((e) => e.type === "income").reduce((s, e) => s + Number(e.amountBdt || 0), 0);
      const exp = entries.filter((e) => e.type === "expense").reduce((s, e) => s + Number(e.amountBdt || 0), 0);
      const bal = inc - exp;
      const summary = el("div", "kpi-grid");
      summary.style.marginTop = "12px";
      [
        [lang === "bn" ? "মোট আয়" : "Total Income", `৳${inc.toLocaleString()}`],
        [lang === "bn" ? "মোট খরচ" : "Total Expenses", `৳${exp.toLocaleString()}`],
        [lang === "bn" ? "অবশিষ্ট ব্যালেন্স" : "Net Balance", `৳${bal.toLocaleString()}`],
        [lang === "bn" ? "সঞ্চয় হার" : "Savings Rate", `${inc ? Math.round((bal / inc) * 100) : 0}%`],
      ].forEach(([l, v]) => {
        const k = el("div", "kpi-card");
        k.appendChild(el("div", "kpi-label", l));
        k.appendChild(el("div", "kpi-val", v));
        summary.appendChild(k);
      });
      panel.appendChild(summary);

      const addRow = el("div", "grid-3");
      addRow.style.marginBottom = "12px";
      const selType = el("select", "select");
      [["expense", lang === "bn" ? "খরচ (Expense)" : "Expense"], ["income", lang === "bn" ? "আয় (Income)" : "Income"]].forEach(([val, txt]) => {
        const o = el("option", "", txt);
        o.value = val;
        selType.appendChild(o);
      });
      const inpAmt = el("input", "input");
      inpAmt.type = "number";
      inpAmt.placeholder = "Amount BDT";
      const inpCat = el("input", "input");
      inpCat.placeholder = lang === "bn" ? "খাত ও নোট" : "Category / Note";
      const addBtn = el("button", "btn btn-primary", lang === "bn" ? "+ যুক্ত করুন" : "+ Record Entry");
      addBtn.addEventListener("click", () => {
        const amt = Number(inpAmt.value);
        if (!amt) return;
        callbacks.onAddBudgetEntry({
          id: `b-${Date.now()}`,
          date: today,
          type: selType.value,
          category: inpCat.value.trim() || "General",
          amountBdt: amt,
          note: inpCat.value.trim(),
        });
      });
      addRow.append(selType, inpAmt, inpCat);
      panel.appendChild(addRow);
      panel.appendChild(addBtn);

      const listWrap = el("div", "");
      listWrap.style.marginTop = "12px";
      entries.slice(0, 8).forEach((e) => {
        const item = el("div", "habit-list-item");
        item.appendChild(el("span", "", `${e.date} • ${e.category} ${e.note ? `(${e.note})` : ""}`));
        const amtEl = el("strong", "", `${e.type === "income" ? "+" : "-"}৳${Number(e.amountBdt).toLocaleString()}`);
        amtEl.style.color = e.type === "income" ? "#166534" : "#b91c1c";
        item.appendChild(amtEl);
        listWrap.appendChild(item);
      });
      panel.appendChild(listWrap);
    } else if (activeTemplate === "flowchart") {
      const stats = computeWindowStats(habits, windowDays);
      panel.appendChild(el("h3", "", lang === "bn" ? "১৩. সামগ্রিক অভ্যাস সিস্টেম ফ্লোচার্ট" : "13. Overall Personal OS Flowchart"));
      const box = el("div", "flowchart-box");
      box.style.marginTop = "12px";
      box.appendChild(renderFlowchartSvg(habits, vault.reflections, stats, lang));
      panel.appendChild(box);
    }

    container.appendChild(panel);
  }

  return {
    TEMPLATES,
    CAT_LABELS,
    localIsoDate,
    habitLabel,
    computeHabitStreak,
    computeWindowStats,
    drawLineTrendChart,
    drawCategoryBarChart,
    renderTemplateStage,
  };
})();
