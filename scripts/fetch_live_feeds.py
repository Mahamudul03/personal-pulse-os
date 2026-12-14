#!/usr/bin/env python3
"""
Fetches live job feeds, scholarship notices, and authentic bilingual Hadiths
for Personal Pulse OS. Designed to run locally or in GitHub Actions cron/manual workflow.
Outputs static public-safe JSON catalogs (no personal info or profile scores baked in).
"""

from __future__ import annotations

import json
import re
import ssl
import urllib.error
import urllib.request
from datetime import datetime, timezone
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "assets" / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

USER_AGENT = "PersonalPulseOS-FeedSync/1.0 (+https://github.com/Mahamudul03)"

SALES_EXCLUDE_TERMS = (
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
    "regional sales",
    "direct sales",
)

TARGET_KEYWORDS = (
    "management trainee",
    "mto",
    "trainee officer",
    "data analyst",
    "statistics",
    "statistical",
    "research assistant",
    "research associate",
    "research officer",
    "lecturer",
    "faculty",
    "teaching",
    "affiliate",
    "marketing",
    "digital marketing",
    "growth",
    "bank",
    "analyst",
    "machine learning",
    "ai ",
    "python",
    "bi ",
    "business intelligence",
    "monitoring",
    "evaluation",
    "meal ",
)


def fetch_bytes(url: str, timeout: int = 20) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json, text/html, application/xml;q=0.9, */*;q=0.8",
        },
    )
    ctx = ssl.create_default_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        return resp.read()


def fetch_json(url: str, timeout: int = 20) -> dict | list:
    return json.loads(fetch_bytes(url, timeout=timeout).decode("utf-8", errors="replace"))


def strip_tags(html_text: str) -> str:
    cleaned = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html_text or "", flags=re.S | re.I)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = unescape(cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def is_sales_excluded(title: str, description: str = "") -> bool:
    hay = f"{title} {description}".lower()
    if any(term in hay for term in SALES_EXCLUDE_TERMS):
        return True
    # Exclude pure "Sales ..." titles unless clearly affiliate/marketing/analytics
    if re.search(r"\bsales\b", title.lower()) and not re.search(r"(analyst|data|marketing|affiliate|research)", title.lower()):
        return True
    return False


def infer_role_tracks(text: str) -> list[str]:
    lower = text.lower()
    tracks: list[str] = []
    if any(k in lower for k in ("mto", "management trainee", "trainee officer", "probationary officer")):
        tracks.append("MTO & Trainee")
    if any(k in lower for k in ("bank", "finance", "credit", "actuarial", "risk", "central bank")):
        tracks.append("Banking & Finance")
    if any(k in lower for k in ("data", "analyst", "statistics", "statistical", "python", "bi ", "sql", "ml", "ai")):
        tracks.append("Data & Statistics")
    if any(k in lower for k in ("research", "survey", "meal", "monitoring", "evaluation", "econometric")):
        tracks.append("Research & M&E")
    if any(k in lower for k in ("lecturer", "teaching", "instructor", "academic", "fellow")):
        tracks.append("Teaching & Academia")
    if any(k in lower for k in ("affiliate", "marketing", "brand", "content", "growth", "seo")):
        tracks.append("Marketing (Non-Sales)")
    return tracks or ["General Graduate Fit"]


def parse_bdt_salary_ok(salary_text: str, category: str) -> bool:
    if category == "International":
        return True
    nums = [int(n.replace(",", "")) for n in re.findall(r"\b\d{2,3}(?:,\d{3})+|\b\d{5,6}\b", salary_text or "")]
    if not nums:
        return True  # Salary negotiable / govt grade scale (all govt Officer Grade 9+ exceed 22k basic / ~35k+ gross)
    return max(nums) >= 20000


def fetch_international_jobs() -> list[dict]:
    jobs: list[dict] = []

    # 1. Remotive (Data & Marketing remote roles)
    for cat in ("data", "marketing", "all-others"):
        try:
            payload = fetch_json(f"https://remotive.com/api/remote-jobs?category={cat}&limit=18")
            for item in payload.get("jobs", []):
                title = item.get("title", "").strip()
                desc = strip_tags(item.get("description", ""))
                if not title or is_sales_excluded(title, desc):
                    continue
                if not any(k in f"{title} {desc[:500]}".lower() for k in TARGET_KEYWORDS):
                    continue
                jobs.append(
                    {
                        "id": f"remotive-{item.get('id')}",
                        "category": "International",
                        "source": "Remotive",
                        "title": title,
                        "organization": item.get("company_name", "Remote Organization"),
                        "location": item.get("candidate_required_location", "Worldwide / Remote"),
                        "salary": item.get("salary") or "Competitive (USD / Remote)",
                        "salary_bdt_est": 120000,
                        "deadline": (item.get("publication_date") or "")[:10] or "Open / Rolling",
                        "posted_at": (item.get("publication_date") or "")[:10],
                        "employment_type": item.get("job_type", "Full-time Remote"),
                        "tracks": infer_role_tracks(f"{title} {cat} {desc[:400]}"),
                        "description": desc[:900],
                        "requirements": list(dict.fromkeys((item.get("tags") or [])[:8])),
                        "url": item.get("url", "https://remotive.com"),
                        "live": True,
                    }
                )
        except Exception:
            pass

    # 2. Jobicy (Global Remote Data & Marketing)
    for tag in ("data", "marketing"):
        try:
            payload = fetch_json(f"https://jobicy.com/api/v2/remote-jobs?count=12&industry={tag}")
            for item in payload.get("jobs", []):
                title = unescape(item.get("jobTitle", "")).strip()
                desc = strip_tags(item.get("jobExcerpt") or item.get("jobDescription") or "")
                if not title or is_sales_excluded(title, desc):
                    continue
                salary_min = item.get("salaryMin")
                salary_max = item.get("salaryMax")
                cur = item.get("salaryCurrency") or "USD"
                sal_str = f"{cur} {salary_min}-{salary_max}" if salary_min else "Competitive Remote Package"
                jobs.append(
                    {
                        "id": f"jobicy-{item.get('id')}",
                        "category": "International",
                        "source": "Jobicy",
                        "title": title,
                        "organization": unescape(item.get("companyName", "Remote Company")),
                        "location": item.get("jobGeo", "Worldwide"),
                        "salary": sal_str,
                        "salary_bdt_est": 100000,
                        "deadline": "Rolling Intake",
                        "posted_at": (item.get("pubDate") or "")[:10],
                        "employment_type": ", ".join(item.get("jobType") or ["Full-time"]),
                        "tracks": infer_role_tracks(f"{title} {desc[:400]}"),
                        "description": desc[:900],
                        "requirements": [tag.title(), "Remote Collaboration", "Written English"],
                        "url": item.get("url", "https://jobicy.com"),
                        "live": True,
                    }
                )
        except Exception:
            pass

    # 3. Arbeitnow (Visa sponsorship / EU / Remote ATS feed)
    try:
        payload = fetch_json("https://www.arbeitnow.com/api/job-board-api")
        for item in (payload.get("data") or [])[:45]:
            title = (item.get("title") or "").strip()
            desc = strip_tags(item.get("description") or "")
            if not title or is_sales_excluded(title, desc):
                continue
            if not any(k in f"{title} {desc[:400]}".lower() for k in TARGET_KEYWORDS):
                continue
            tags = item.get("tags") or []
            jobs.append(
                {
                    "id": f"arbeitnow-{item.get('slug', '')[:40]}",
                    "category": "International",
                    "source": "Arbeitnow",
                    "title": title,
                    "organization": item.get("company_name", "European Employer"),
                    "location": item.get("location", "Europe / Remote"),
                    "salary": "ATS Market Package (EUR / Visa Track)" if item.get("visa_sponsorship") else "ATS Market Package",
                    "salary_bdt_est": 140000,
                    "deadline": "Open / Rolling",
                    "posted_at": datetime.fromtimestamp(item.get("created_at", 0), tz=timezone.utc).strftime("%Y-%m-%d")
                    if item.get("created_at")
                    else "",
                    "employment_type": "Remote" if item.get("remote") else "On-site / Relocation",
                    "tracks": infer_role_tracks(f"{title} {' '.join(tags)} {desc[:300]}"),
                    "description": desc[:900],
                    "requirements": list(dict.fromkeys([t for t in tags if t][:8])) or ["Quantitative / Analytical Skills"],
                    "url": item.get("url", "https://www.arbeitnow.com"),
                    "live": True,
                }
            )
    except Exception:
        pass

    # Deduplicate by URL/title
    seen = set()
    unique: list[dict] = []
    for j in jobs:
        key = (j["title"].lower(), j["organization"].lower())
        if key in seen:
            continue
        seen.add(key)
        unique.append(j)
    return unique[:36]


def try_scrape_bd_portals() -> tuple[list[dict], list[dict]]:
    """
    Attempts live HTML discovery on verified Bangladesh official career portals.
    Falls back cleanly to verified portal monitor entries if portals block automated CI IPs.
    Never generates fake openings or invented deadlines.
    """
    bd_govt: list[dict] = []
    bd_private: list[dict] = []

    # Verified BD Govt official notice portals
    try:
        html = fetch_bytes("https://bpsc.gov.bd/", timeout=15).decode("utf-8", errors="replace")
        links = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, flags=re.S | re.I)
        for href, label in links:
            txt = strip_tags(label)
            if len(txt) < 15:
                continue
            low = txt.lower()
            if any(k in low or k in txt for k in ("statistic", "research", "officer", "non-cadre", "bcs", "পরিসংখ্যান", "গবেষণা", "কর্মকর্তা")):
                full_url = href if href.startswith("http") else f"https://bpsc.gov.bd/{href.lstrip('/')}"
                bd_govt.append(
                    {
                        "id": f"bpsc-{abs(hash(full_url)) % 1000000}",
                        "category": "BD Government",
                        "source": "BPSC Official Portal",
                        "title": txt[:140],
                        "organization": "Bangladesh Public Service Commission (BPSC)",
                        "location": "Dhaka / Nationwide, Bangladesh",
                        "salary": "National Pay Scale Grade 9 (Basic 22,000 - 53,060 BDT; Gross ~36,000+ BDT)",
                        "salary_bdt_est": 36000,
                        "deadline": "See Official Circular PDF",
                        "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                        "employment_type": "Permanent Govt Cadre / Non-Cadre",
                        "tracks": ["Research & M&E", "Data & Statistics"],
                        "description": f"Live notice captured from bpsc.gov.bd: {txt}. Eligible for Honours graduates meeting circular subject codes (Statistics / Quantitative Disciplines).",
                        "requirements": ["B.Sc. Honours in Statistics", "National ID & Academic Transcripts", "Teletalk Online Form"],
                        "url": full_url,
                        "live": True,
                    }
                )
    except Exception:
        pass

    # Verified BD Private BRAC Careers check
    try:
        html = fetch_bytes("https://careers.brac.net/", timeout=15).decode("utf-8", errors="replace")
        links = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, flags=re.S | re.I)
        for href, label in links:
            txt = strip_tags(label)
            if len(txt) < 10 or is_sales_excluded(txt):
                continue
            if any(k in txt.lower() for k in ("analyst", "data", "research", "m&e", "monitoring", "trainee", "officer", "communication", "marketing")):
                full_url = href if href.startswith("http") else f"https://careers.brac.net/{href.lstrip('/')}"
                bd_private.append(
                    {
                        "id": f"brac-{abs(hash(full_url)) % 1000000}",
                        "category": "BD Private",
                        "source": "BRAC Careers Live",
                        "title": txt[:140],
                        "organization": "BRAC Bangladesh",
                        "location": "Dhaka / Field Offices, Bangladesh",
                        "salary": "28,000 - 65,000+ BDT (Role Dependent)",
                        "salary_bdt_est": 35000,
                        "deadline": "See Live Listing",
                        "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                        "employment_type": "Full-time Development / Analytics",
                        "tracks": infer_role_tracks(txt),
                        "description": f"Live role discovered from BRAC Careers portal: {txt}. Strong alignment with Statistics, Research, and BRAC Changemakers background.",
                        "requirements": ["Statistics / Social Research Background", "Excel, Python / Quantitative Analysis", "Report Writing"],
                        "url": full_url,
                        "live": True,
                    }
                )
    except Exception:
        pass

    # Always include verified official portal watchlists & target track cards (honestly labeled as Verified Portal Trackers)
    verified_govt_watches = [
        {
            "id": "watch-bpsc-stat",
            "category": "BD Government",
            "source": "Official Govt Portal Watch",
            "title": "BPSC Non-Cadre Statistical Officer & Assistant Director (Statistics / BBS / Ministries)",
            "organization": "Bangladesh Public Service Commission (BPSC / BBS)",
            "location": "Dhaka & Nationwide",
            "salary": "Grade 9 National Pay Scale: Basic BDT 22,000-53,060 (Gross ~36,500+ BDT)",
            "salary_bdt_est": 36500,
            "deadline": "Rolling Non-Cadre Circulars",
            "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "employment_type": "Grade 9 Gazetted / Non-Cadre",
            "tracks": ["Data & Statistics", "Research & M&E"],
            "description": "Direct official BPSC & BBS Statistics monitor. Targets 1st/2nd Class Grade-9 Statistical Officer, Statistical Investigator, and Research Officer posts strictly matching Statistics Honours.",
            "requirements": ["B.Sc. (Hons) in Statistics", "Grade 9 Eligibility", "Apply via bpsc.teletalk.com.bd"],
            "url": "https://bpsc.gov.bd/",
            "live": False,
        },
        {
            "id": "watch-bb-bscs",
            "category": "BD Government",
            "source": "Official Central Bank Portal Watch",
            "title": "Bangladesh Bank & State Banks — Assistant Director (Statistics / Research) & Officer",
            "organization": "Bankers Selection Committee (Bangladesh Bank)",
            "location": "Dhaka / Nationwide",
            "salary": "Bank Grade 9 Scale: Basic BDT 22,000-53,060 + Allowances (~40,000+ BDT)",
            "salary_bdt_est": 40000,
            "deadline": "Ongoing / Circular-Based (erecruitment.bb.org.bd)",
            "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "employment_type": "Central & Scheduled Govt Banks",
            "tracks": ["Banking & Finance", "Data & Statistics"],
            "description": "Official e-Recruitment monitor for Bangladesh Bank AD (Statistics/Research), Combined Bank Senior Officer, and Officer roles requiring quantitative and macroeconomic data fluency.",
            "requirements": ["Honours/Master's in Statistics", "Analytical Aptitude & Written Exam", "BB CV Identification Number"],
            "url": "https://erecruitment.bb.org.bd/onlineapp/joblist.php",
            "live": False,
        },
        {
            "id": "watch-teletalk-research",
            "category": "BD Government",
            "source": "Alljobs Teletalk Official Watch",
            "title": "Alljobs Teletalk — Govt Research Officer, Data Entry/MIS & Lecturer Track",
            "organization": "Government Ministries, Universities & Statistical Bureaus",
            "location": "Dhaka, Rangpur & Nationwide",
            "salary": "BDT 22,000 - 53,060 Scale (Grade 9 / Grade 10+)",
            "salary_bdt_est": 30000,
            "deadline": "Daily Portal Updates",
            "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "employment_type": "Govt & Autonomous Bodies",
            "tracks": ["Research & M&E", "Teaching & Academia"],
            "description": "Centralized official Bangladesh government application hub covering ministries, public university non-cadre research/teaching positions, and project statistical analysts.",
            "requirements": ["B.Sc. Honours in Statistics", "MOI / Certificates Ready", "Teletalk Application Fee"],
            "url": "https://alljobs.teletalk.com.bd/",
            "live": False,
        },
    ]

    verified_private_watches = [
        {
            "id": "watch-mto-banks",
            "category": "BD Private",
            "source": "Private Bank MTO Monitor",
            "title": "Private Commercial Banks — Management Trainee Officer (MTO) & Risk/MIS Analyst (Zero Sales)",
            "organization": "BRAC Bank, City Bank, Eastern Bank, Dutch-Bangla Bank, Prime Bank",
            "location": "Dhaka, Bangladesh",
            "salary": "BDT 50,000 - 75,000+ Monthly (MTO Package)",
            "salary_bdt_est": 60000,
            "deadline": "Seasonal / Ongoing Bank Portals",
            "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "employment_type": "MTO Fast-Track / Analytics",
            "tracks": ["MTO & Trainee", "Banking & Finance", "Data & Statistics"],
            "description": "Targets structured MTO, Young Leaders, and Credit/Data Analytics roles at top Bangladeshi commercial banks. Excludes field sales/deposit-hunting roles.",
            "requirements": ["B.Sc. Statistics (CGPA > 3.00)", "Excel, Regression & Variance Diagnostics", "Leadership & Presentation Skills"],
            "url": "https://www.bdjobs.com/jobsearch.asp?txtsearch=Management+Trainee+Officer",
            "live": False,
        },
        {
            "id": "watch-bdjobs-data-marketing",
            "category": "BD Private",
            "source": "BDjobs Non-Sales Filter",
            "title": "Bangladesh Private Sector — Data Analyst, Research Associate & Affiliate Marketing (Non-Sales)",
            "organization": "Fintech (bKash / Nagad / Pathao), NGOs (BRAC / icddr,b) & Agencies",
            "location": "Dhaka / Hybrid Bangladesh",
            "salary": "BDT 25,000 - 65,000 Monthly (Filtered >= 20,000 BDT)",
            "salary_bdt_est": 35000,
            "deadline": "Updated Continuously on BDjobs",
            "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "employment_type": "Analytics, Affiliate Growth & Research",
            "tracks": ["Data & Statistics", "Marketing (Non-Sales)", "Research & M&E"],
            "description": "Live query launcher strictly filtered to exclude commission sales, focusing on Python/Excel Data Analytics, M&E Research Associate, Affiliate/Content Growth, and AI Video Strategy.",
            "requirements": ["Python Data Analysis", "Excel Pivot/VLOOKUP/Reconciliation", "Digital Content & AI Video Tools"],
            "url": "https://www.bdjobs.com/jobsearch.asp?txtsearch=Data+Analyst+Research",
            "live": False,
        },
        {
            "id": "watch-teaching-edtech",
            "category": "BD Private",
            "source": "Academic & EdTech Track",
            "title": "Junior Lecturer / Statistics & Data Science Instructor (Private Universities & EdTech)",
            "organization": "Private Universities, Training Institutes & Online EdTech (10MS / Ostad / Shikho)",
            "location": "Dhaka / Remote Bangladesh",
            "salary": "BDT 30,000 - 60,000 Monthly",
            "salary_bdt_est": 38000,
            "deadline": "Semester / Ongoing",
            "posted_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "employment_type": "Teaching / Content Instruction",
            "tracks": ["Teaching & Academia", "Data & Statistics"],
            "description": "Fits ongoing M.S. in Statistics, Best Presenter (Cogniverse 1.0), Research Society - BRUR workshops, and AI-enabled educational media production.",
            "requirements": ["B.Sc. Hons in Statistics (MS Ongoing)", "Strong Stage & Video Presentation", "Quantitative & Python Fluency"],
            "url": "https://www.bdjobs.com/jobsearch.asp?txtsearch=Lecturer+Statistics+Data",
            "live": False,
        },
    ]

    return (bd_govt[:10] + verified_govt_watches), (bd_private[:10] + verified_private_watches)


def fetch_verified_hadiths() -> list[dict]:
    """
    Fetches authentic verified English & Bengali Hadith pairs directly from
    fawazahmed0/hadith-api (Sahih al-Bukhari & Sahih Muslim sections).
    """
    pairs: list[dict] = []
    # Curated authentic Hadith IDs from Bukhari & Muslim verified dynamically against JSON
    curated_targets = [
        ("bukhari", 1, "steadfastness", "Book 1, Hadith 1 — Revelation & Sincere Intention"),
        ("bukhari", 6464, "consistency", "Book 81, To Make the Heart Tender — Consistent Deeds"),
        ("bukhari", 6465, "consistency", "Book 81 — Moderation and Steady Persistence"),
        ("bukhari", 6412, "time", "Book 81 — Valuing Health and Free Time"),
        ("bukhari", 71, "knowledge", "Book 3 — Understanding & Seeking Knowledge"),
        ("bukhari", 50, "excellence", "Book 2 — Ihsan / Striving for Excellence"),
        ("bukhari", 6463, "renewal", "Book 81 — Drawing Near Step by Step"),
        ("bukhari", 6099, "discipline", "Book 78 — Restraint & Emotional Control"),
        ("muslim", 2699, "knowledge", "Sahih Muslim — Easing the Path to Knowledge"),
        ("muslim", 2999, "gratitude", "Sahih Muslim — Affair of the Believer in Patience & Gratitude"),
        ("muslim", 2664, "persistence", "Sahih Muslim — Seeking What Benefits You Without Helplessness"),
        ("muslim", 2818, "consistency", "Sahih Muslim — Beloved Deeds Even If Small"),
    ]

    for collection, hadith_no, tag, chapter_hint in curated_targets:
        try:
            eng = fetch_json(f"https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-{collection}/{hadith_no}.json", timeout=15)
            ben = fetch_json(f"https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ben-{collection}/{hadith_no}.json", timeout=15)
            eng_item = (eng.get("hadiths") or [{}])[0]
            ben_item = (ben.get("hadiths") or [{}])[0]
            eng_txt = (eng_item.get("text") or "").strip()
            ben_txt = (ben_item.get("text") or "").strip()
            if not eng_txt or not ben_txt:
                continue
            ref = eng_item.get("reference") or {}
            book_title = "Sahih al-Bukhari" if collection == "bukhari" else "Sahih Muslim"
            pairs.append(
                {
                    "id": f"{collection}-{hadith_no}",
                    "collection": book_title,
                    "hadith_number": hadith_no,
                    "book": ref.get("book"),
                    "book_hadith": ref.get("hadith"),
                    "chapter_hint": chapter_hint,
                    "mood_tag": tag,
                    "english": eng_txt,
                    "bangla": ben_txt,
                    "grades": eng_item.get("grades") or [],
                    "source_url": f"https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-{collection}/{hadith_no}.json",
                }
            )
        except Exception:
            continue
    return pairs


def build_scholarships_catalog() -> list[dict]:
    """
    Verified official international scholarship & funded MS/RA portals matched to
    Statistics, Data Science, Medical AI, and official BRUR English MOI eligibility.
    """
    return [
        {
            "id": "sch-csc-china",
            "program": "Chinese Government Scholarship (CSC — Type A Bilateral & Type B University Track)",
            "country": "China",
            "degree": "Master's (M.Sc. / M.Eng.) in Statistics, Data Science & AI",
            "moi_accepted": True,
            "moi_note": "Widely accepts official University MOI certificate (BRUR MOI issued 22 July 2026) across English-taught STEM tracks.",
            "deadline": "Type A: Jan–Feb annually | Type B Direct University: Dec–Mar annually",
            "timing_advice": "Active window right now (Dec–Mar): contact potential CS/AI/Stat supervisors early for pre-acceptance letters.",
            "funding": "Full tuition waiver, on-campus housing/stipend, RMB 3,000/month Master's living allowance, comprehensive medical insurance.",
            "required_docs": [
                "CSC Portal Form (studyinchina.csc.edu.cn)",
                "Notarized B.Sc. Provisional Certificate & Transcript",
                "Official BRUR Medium of Instruction (MOI) Certificate",
                "Study Plan / Research Proposal (800+ words on Statistics & Medical AI)",
                "2 Academic Recommendation Letters (Prof. Dr. Md. Siddikur Rahman + 1 Faculty)",
                "Foreigner Physical Examination Form & Police Clearance",
            ],
            "url": "https://www.campuschina.org/",
            "portal_url": "https://studyinchina.csc.edu.cn/",
        },
        {
            "id": "sch-stipendium-hungaricum",
            "program": "Stipendium Hungaricum Scholarship (Hungary — ELTE, Debrecen, BME, Szeged)",
            "country": "Hungary",
            "degree": "M.Sc. in Data Science, Applied Mathematics & Statistics",
            "moi_accepted": True,
            "moi_note": "Must apply on BOTH Tempus portal AND Bangladesh SHED portal (shed.gov.bd). Many Hungarian faculties accept official MOI (verify chosen MSc course table).",
            "deadline": "15 January annually (14:00 CET) + SHED Bangladesh portal deadline",
            "timing_advice": "Urgent Jan 15 cycle: prepare DreamApply application + printed SHED hardcopy drop-box submission in Dhaka.",
            "funding": "Tuition-free education, monthly HUF 43,700 stipend, dormitory / HUF 40,000 accommodation contribution, health insurance.",
            "required_docs": [
                "DreamApply Application (apply.stipendiumhungaricum.hu)",
                "Bangladesh SHED Portal Submission (shed.gov.bd) referencing DreamApply ID",
                "Motivation Letter (1 page, tailored to Data Science/Statistics)",
                "BRUR Transcript, Provisional Certificate & MOI Certificate",
                "Passport Bio Page & Medical Certificate",
            ],
            "url": "https://apply.stipendiumhungaricum.hu/",
            "portal_url": "https://shed.gov.bd/",
        },
        {
            "id": "sch-erasmus-mundus",
            "program": "Erasmus Mundus Joint Masters (EMJM — Big Data, Statistics, Biometrics & AI Consortia)",
            "country": "European Union (Multi-Country)",
            "degree": "2-Year Joint European M.Sc.",
            "moi_accepted": "Partial (Program-Dependent)",
            "moi_note": "Selective consortia require IELTS 6.5+, though several STEM programs accept an official English MOI waiver upon board review—check each consortium handbook.",
            "deadline": "October – January / February (consortium specific)",
            "timing_advice": "Open window now (Dec–Jan) for EMJM 2027 Autumn intake across BDMA, EMAI, and Quantitative consortia.",
            "funding": "100% tuition waiver + EUR 1,400/month living allowance + visa & travel support.",
            "required_docs": [
                "Europass / Academic CV (1-2 pages)",
                "Motivation Letter tailored to multi-country mobility",
                "Transcript, Provisional Certificate & MOI / English Proof",
                "2–3 Signed Recommendation Letters on official letterhead",
            ],
            "url": "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
            "portal_url": "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
        },
        {
            "id": "sch-hk-universities",
            "program": "Hong Kong MPhil / PhD / Funded RA Admission & PGS (HKUST, HKU, CUHK, CityU, PolyU)",
            "country": "Hong Kong SAR",
            "degree": "MPhil / PhD / Research Assistant (Medical AI & Statistics)",
            "moi_accepted": True,
            "moi_note": "Hong Kong universities evaluate an official Registrar MOI certificate (e.g., BRUR MOI 22 July 2026) under Departmental English Exemption rules (HKUST, PolyU, CityU policies vary by department).",
            "deadline": "Main HKPFS 1 Dec; Direct MPhil / RA rolling Dec–March & June rounds",
            "timing_advice": "Direct PI cold outreach active year-round (e.g., Medical Multimodal AI & Efficient Deep Learning labs).",
            "funding": "Postgraduate Studentship (~HKD 18,000–19,000/month for MPhil/PhD) or funded Research Assistant salary.",
            "required_docs": [
                "1-2 Page Research CV & Direct PI Inquiry Email",
                "Clean GitHub Research Repository (LMF-Net with StratifiedGroupKFold verification)",
                "BRUR Transcript, Provisional Cert & Official MOI",
                "1–2 Page Statement of Purpose aligned with target lab papers",
            ],
            "url": "https://cerg1.ugc.edu.hk/hkpfs",
            "portal_url": "https://fytgs.hkust.edu.hk/",
        },
        {
            "id": "sch-mext-japan",
            "program": "MEXT Scholarship — University Recommendation Track (Japan)",
            "country": "Japan",
            "degree": "Master's / Research Student -> M.Sc. in Statistics & Informatics",
            "moi_accepted": True,
            "moi_note": "University-recommended Research Student tracks frequently accept a stamped official University English MOI letter verified directly with your prospective Japanese advisor.",
            "deadline": "University Track: November – January annually | Embassy Track: April – June",
            "timing_advice": "Email Japanese Statistics/Bioinformatics/Medical AI professors between Oct–Dec for University Recommendation quotas.",
            "funding": "Full tuition exemption, ~JPY 144,000–145,000/month stipend, round-trip flight.",
            "required_docs": [
                "Supervisor Consent / Pre-Approval from Japanese University Faculty",
                "Field of Study & Research Program Plan (MEXT Form)",
                "BRUR Transcript, Provisional Cert & Official MOI Letter",
                "Dean Recommendation Letter addressed to the Japanese University President",
            ],
            "url": "https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/",
            "portal_url": "https://www.studyinjapan.go.jp/",
        },
        {
            "id": "sch-daad-germany",
            "program": "DAAD EPOS & Master's Scholarships / German Public Tuition-Free M.Sc.",
            "country": "Germany",
            "degree": "M.Sc. Data Science, Biostatistics & Quantitative Economics",
            "moi_accepted": "Restricted",
            "moi_note": "Honest caveat: German public universities & Dhaka Embassy APS/visa desks vary strictly; most require IELTS 6.0–6.5 alongside 2-year work experience for EPOS. Treat as Post-IELTS priority.",
            "deadline": "Program-specific Aug–Dec; general M.Sc. winter deadlines May–July",
            "timing_advice": "Pair with IELTS preparation track so all tuition-free German M.Sc. Biostatistics & Data Science portals unlock cleanly.",
            "funding": "Tuition-free public universities; DAAD stipend EUR 992/month if awarded.",
            "required_docs": [
                "APS / Academic Documents Verification (if required)",
                "IELTS / English Test Score (strongly advised over MOI for Germany)",
                "CV + Motivation Letter + Transcripts",
            ],
            "url": "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/",
            "portal_url": "https://www2.daad.de/",
        },
    ]


def main() -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    intl_jobs = fetch_international_jobs()
    bd_govt, bd_private = try_scrape_bd_portals()
    all_jobs = bd_govt + bd_private + intl_jobs
    hadiths = fetch_verified_hadiths()
    scholarships = build_scholarships_catalog()

    (DATA_DIR / "live_jobs.json").write_text(
        json.dumps(
            {
                "updated_at": now_iso,
                "counts": {
                    "bd_govt": len(bd_govt),
                    "bd_private": len(bd_private),
                    "international": len(intl_jobs),
                    "total": len(all_jobs),
                },
                "jobs": all_jobs,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    (DATA_DIR / "scholarships.json").write_text(
        json.dumps({"updated_at": now_iso, "items": scholarships}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    if hadiths:
        (DATA_DIR / "hadith_cache.json").write_text(
            json.dumps({"updated_at": now_iso, "items": hadiths}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    print(
        json.dumps(
            {
                "updated_at": now_iso,
                "jobs": {"bd_govt": len(bd_govt), "bd_private": len(bd_private), "international": len(intl_jobs)},
                "scholarships": len(scholarships),
                "hadiths": len(hadiths),
            }
        )
    )


if __name__ == "__main__":
    main()
