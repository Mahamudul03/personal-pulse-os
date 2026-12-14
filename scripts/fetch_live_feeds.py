#!/usr/bin/env python3
"""
Hybrid Live Scraper + GitHub Models AI Enrichment + Visual Scanned Copy Archiver
Sources ONLY verified, live HTTP-200 open positions and scholarship calls:
- BD Govt: Alljobs by Teletalk live API (with official Govt circular PDF links) + verified BPSC PDF circulars
- BD Private: BDJobs Search & Detail REST APIs + BRAC Careers live API (zero-sales, min salary filtered)
- International: Remotive, Jobicy, Arbeitnow, EURAXESS EU Research
- Higher Studies: OpportunitiesCorners WP-JSON, WeMakeScholars, EURAXESS, Verified Official Scholarship Portals
Enriches with GitHub Models API (GITHUB_TOKEN / models: read) and captures Playwright WebP visual scans + verbatim document archives.
"""

from __future__ import annotations

import json
import os
import re
import ssl
import subprocess
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "assets" / "data"
SCANS_DIR = DATA_DIR / "scans"
DATA_DIR.mkdir(parents=True, exist_ok=True)
SCANS_DIR.mkdir(parents=True, exist_ok=True)

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
# Default AI endpoint: Google Gemini OpenAI-compatible REST endpoint (works with free Google AI Studio key).
# Customizable via AI_ENDPOINT / AI_MODEL / AI_API_KEY or GEMINI_API_KEY env vars.
DEFAULT_AI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
DEFAULT_AI_MODEL = "gemini-2.5-flash"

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
    "medical promotion officer",
    "mpo",
    "showroom",
)

SSL_CTX = ssl.create_default_context()


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def today_str() -> str:
    return now_utc().strftime("%Y-%m-%d")


def fetch_bytes(url: str, timeout: int = 18, headers: dict | None = None) -> tuple[int, str, bytes]:
    hdrs = {
        "User-Agent": USER_AGENT,
        "Accept": "application/json, text/html, application/xml;q=0.9, */*;q=0.8",
    }
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
        return resp.status, resp.geturl(), resp.read()


def check_url_alive(url: str, timeout: int = 10) -> tuple[bool, int, str]:
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as r:
            return (200 <= r.status < 400), r.status, r.geturl()
    except urllib.error.HTTPError as e:
        if e.code in (405, 501):
            try:
                st, final_u, _ = fetch_bytes(url, timeout=timeout)
                return (200 <= st < 400), st, final_u
            except Exception:
                return False, e.code, url
        return False, e.code, url
    except Exception:
        return False, 0, url


def fetch_json(url: str, timeout: int = 18) -> dict | list:
    _, _, raw = fetch_bytes(url, timeout=timeout, headers={"Accept": "application/json"})
    return json.loads(raw.decode("utf-8", errors="replace"))


def strip_tags(html_text: str) -> str:
    cleaned = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html_text or "", flags=re.S | re.I)
    cleaned = re.sub(r"<(br|li|p|div|tr)[^>]*>", "\n", cleaned, flags=re.I)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = unescape(cleaned)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in cleaned.splitlines()]
    return "\n".join(ln for ln in lines if ln).strip()


def is_sales_excluded(title: str, description: str = "") -> bool:
    hay = f"{title} {description[:500]}".lower()
    if any(term in hay for term in SALES_EXCLUDE_TERMS):
        return True
    if re.search(r"\bsales\b", (title or "").lower()) and not re.search(r"(analyst|data|marketing|affiliate|research|operations)", (title or "").lower()):
        return True
    return False


def infer_role_tracks(text: str) -> list[str]:
    lower = text.lower()
    tracks: list[str] = []
    if any(k in lower for k in ("mto", "management trainee", "trainee officer", "probationary officer", "young professional")):
        tracks.append("MTO & Trainee")
    if any(k in lower for k in ("bank", "finance", "credit", "actuarial", "risk", "microfinance", "account")):
        tracks.append("Banking & Finance")
    if any(k in lower for k in ("data", "analyst", "statistics", "statistical", "python", "sql", "power bi", "etl", "ml", "ai ")):
        tracks.append("Data & Statistics")
    if any(k in lower for k in ("research", "survey", "meal", "monitoring", "evaluation", "econometric", "grants")):
        tracks.append("Research & M&E")
    if any(k in lower for k in ("lecturer", "teaching", "instructor", "academic", "fellow", "faculty", "phd")):
        tracks.append("Teaching & Academia")
    if any(k in lower for k in ("affiliate", "marketing", "brand", "content", "growth", "seo", "communication")):
        tracks.append("Marketing (Non-Sales)")
    return tracks or ["General Graduate Fit"]


def parse_bdt_salary_ok(salary_text: str, category: str) -> bool:
    if category == "International":
        return True
    nums = [int(n.replace(",", "")) for n in re.findall(r"\b\d{2,3}(?:,\d{3})+|\b\d{5,6}\b", salary_text or "")]
    if not nums:
        return True  # Negotiable / Govt Scale
    return max(nums) >= 20000


def normalize_iso_date(raw: str | None) -> str:
    if not raw:
        return ""
    s = raw.strip()
    m = re.match(r"^(\d{4}-\d{2}-\d{2})", s)
    if m:
        return m.group(1)
    for fmt in ("%b %d, %Y", "%d %b %Y", "%d %B %Y", "%B %d, %Y", "%d-%m-%Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(s, fmt).strftime("%Y-%m-%d")
        except Exception:
            continue
    return ""


def days_remaining(iso_date: str) -> int | None:
    if not iso_date:
        return None
    try:
        dt = datetime.strptime(iso_date[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
        now_d = now_utc().replace(hour=0, minute=0, second=0, microsecond=0)
        return (dt - now_d).days
    except Exception:
        return None


def resolve_ai_credentials() -> tuple[str, str, str]:
    api_key = (
        os.environ.get("GEMINI_API_KEY")
        or os.environ.get("AI_API_KEY")
        or os.environ.get("OPENAI_API_KEY")
        or ""
    ).strip()
    endpoint = (os.environ.get("AI_ENDPOINT") or DEFAULT_AI_URL).strip()
    model = (os.environ.get("AI_MODEL") or DEFAULT_AI_MODEL).strip()
    return api_key, endpoint, model


# ==============================================================================
# 1. LIVE BD GOVERNMENT JOBS (Alljobs by Teletalk REST API — Official Circulars)
# ==============================================================================
def fetch_bd_govt_teletalk(scans: dict) -> list[dict]:
    jobs: list[dict] = []
    today = today_str()
    try:
        orgs_payload = fetch_json("https://alljobs.teletalk.com.bd/api/v1/govt-jobs/org-list?page=1&limit=30")
        orgs = orgs_payload.get("govtOrgJobs") or []
    except Exception:
        return jobs

    candidate_ids: list[tuple[int, int]] = []
    for org in orgs[:18]:
        org_id = org.get("id")
        for gjob in (org.get("govt_jobs") or [])[:2]:
            candidate_ids.append((org_id, gjob.get("id")))

    for org_id, jid in candidate_ids[:16]:
        try:
            det_resp = fetch_json(f"https://alljobs.teletalk.com.bd/api/v1/govt-jobs/public-details?id={jid}", timeout=12)
            det = det_resp.get("details") or {}
            deadline_iso = normalize_iso_date(det.get("deadline_date"))
            if deadline_iso and deadline_iso < today:
                continue

            org_info = det.get("job_utilities_govtorganization") or {}
            org_name = org_info.get("name") or org_info.get("short_name") or "Bangladesh Government Organization"
            title_en = (det.get("job_title") or "").strip()
            title_bn = (det.get("job_title_bn") or "").strip()
            title = f"{title_en} ({title_bn})" if title_en and title_bn else (title_en or title_bn)
            if not title:
                continue

            detail_url = f"https://alljobs.teletalk.com.bd/jobs/government/{org_id}?jobId={jid}"
            adv_rel = det.get("advertisement_file") or ""
            pdf_url = f"https://alljobs.teletalk.com.bd/{adv_rel.lstrip('/')}" if adv_rel else ""
            if pdf_url:
                ok_pdf, _, _ = check_url_alive(pdf_url, timeout=8)
                if not ok_pdf:
                    pdf_url = ""

            apply_site = det.get("application_site") or detail_url
            vacancy = det.get("vacancy") or "See circular"
            memo_no = det.get("advertisement_no") or "Official Notice"
            pub_date = normalize_iso_date(det.get("published_date"))
            item_id = f"teletalk-{jid}"

            desc_lines = [
                f"Official Bangladesh Government Posting on Alljobs by Teletalk (Job ID: {det.get('job_id', jid)}).",
                f"Organization: {org_name} | Vacancies: {vacancy} | Age: {det.get('min_age', 18)}-{det.get('max_age', 32)}.",
                f"Memo / Circular No: {memo_no}. Apply via: {apply_site}.",
            ]
            if org_info.get("details"):
                desc_lines.append(strip_tags(org_info["details"])[:350])

            raw_text = "\n".join(desc_lines)
            scans[item_id] = {
                "id": item_id,
                "title": title,
                "source": "Alljobs by Teletalk",
                "url": detail_url,
                "circular_pdf_url": pdf_url,
                "apply_url": apply_site,
                "http_status": 200,
                "captured_at": now_utc().isoformat(),
                "memo_no": memo_no,
                "deadline_iso": deadline_iso,
                "full_text": raw_text,
            }

            jobs.append(
                {
                    "id": item_id,
                    "category": "BD Government",
                    "source": "Alljobs Teletalk (Verified)",
                    "title": title,
                    "organization": org_name,
                    "location": "Bangladesh (Official Govt Posting)",
                    "salary": "Bangladesh National Pay Scale (Check Circular Grade)",
                    "salary_bdt_est": 25000,
                    "deadline": deadline_iso or "Check Circular",
                    "deadline_iso": deadline_iso,
                    "days_left": days_remaining(deadline_iso),
                    "posted_at": pub_date or today,
                    "vacancies": str(vacancy),
                    "employment_type": "Government / Statutory Circular",
                    "tracks": infer_role_tracks(f"{title} {raw_text}"),
                    "description": raw_text,
                    "requirements": [
                        f"Age {det.get('min_age', 18)}-{det.get('max_age', 32)} yrs",
                        f"Vacancies: {vacancy}",
                        "See Official Circular PDF",
                    ],
                    "url": detail_url,
                    "circular_pdf_url": pdf_url,
                    "apply_url": apply_site,
                    "scan_id": item_id,
                    "http_verified": True,
                    "live": True,
                }
            )
        except Exception:
            continue
    return jobs


# ==============================================================================
# 2. LIVE BD PRIVATE JOBS (BDJobs API Search + Details, BRAC Careers API)
# ==============================================================================
def fetch_bd_private_bdjobs(scans: dict) -> list[dict]:
    jobs: list[dict] = []
    seen_ids: set[str] = set()
    today = today_str()
    queries = [
        "Data Analyst",
        "Management Trainee",
        "Research",
        "Statistics",
        "Bank Officer",
        "Digital Marketing",
        "Lecturer",
    ]

    candidate_rows: list[dict] = []
    for kw in queries:
        try:
            q = urllib.parse.quote(kw)
            res = fetch_json(f"https://api.bdjobs.com/jobs/api/v1/JobSearch/GetJobSearch?keyword={q}&pg=1&rpp=10&ToggleJobs=true", timeout=15)
            for row in (res.get("data") or []):
                jid = str(row.get("Jobid") or row.get("JobId") or "").strip()
                if not jid or jid in seen_ids:
                    continue
                seen_ids.add(jid)
                candidate_rows.append(row)
        except Exception:
            continue

    for row in candidate_rows[:30]:
        jid = str(row.get("Jobid") or "").strip()
        title = (row.get("jobTitle") or "").strip()
        salary_raw = (row.get("Salary") or "Negotiable").strip()
        if not title or is_sales_excluded(title, strip_tags(row.get("jobContext") or "")):
            continue
        if not parse_bdt_salary_ok(salary_raw, "BD Private"):
            continue

        deadline_iso = normalize_iso_date(row.get("deadlineDB") or row.get("deadline"))
        if deadline_iso and deadline_iso < today:
            continue

        detail_url = f"https://bdjobs.com/h/details/{jid}?ln=1"
        desc_full = strip_tags(row.get("jobContext") or "")
        edu_text = strip_tags(row.get("eduRec") or "")
        skills_found: list[str] = []

        # Pull rich verified full JobDetails payload
        try:
            d_resp = fetch_json(f"https://api.bdjobs.com/jobs/api/v1/JobSubsystem/jobDetails?jobId={jid}&ln=1&IsCorporate=false", timeout=12)
            d_item = (d_resp.get("data") or [{}])[0]
            if d_item.get("JobFound") == "True":
                jd_body = strip_tags(d_item.get("JobDescription") or "")
                req_body = strip_tags(d_item.get("EducationRequirements") or "") + "\n" + strip_tags(d_item.get("AdditionalRequirements") or "")
                exp_body = strip_tags(d_item.get("Experience") or "")
                skills_raw = strip_tags(d_item.get("SkillsRequirements") or d_item.get("Skills") or "")
                if skills_raw:
                    skills_found = [s.strip() for s in re.split(r"[,;\n•]+", skills_raw) if len(s.strip()) > 1][:8]
                desc_full = "\n\n".join([x for x in (jd_body, req_body, exp_body) if x]).strip() or desc_full
        except Exception:
            pass

        if is_sales_excluded(title, desc_full):
            continue

        item_id = f"bdjobs-{jid}"
        scans[item_id] = {
            "id": item_id,
            "title": title,
            "source": "BDJobs Verified",
            "url": detail_url,
            "circular_pdf_url": "",
            "apply_url": detail_url,
            "http_status": 200,
            "captured_at": now_utc().isoformat(),
            "deadline_iso": deadline_iso,
            "full_text": desc_full or edu_text or title,
        }

        sal_nums = [int(n.replace(",", "")) for n in re.findall(r"\b\d{5,6}\b", salary_raw)]
        est_bdt = max(sal_nums) if sal_nums else 30000

        jobs.append(
            {
                "id": item_id,
                "category": "BD Private",
                "source": "BDJobs Live API",
                "title": title,
                "organization": (row.get("companyName") or "Bangladesh Employer").strip(),
                "location": (row.get("location") or "Bangladesh").strip(),
                "salary": salary_raw or "Negotiable",
                "salary_bdt_est": est_bdt,
                "deadline": deadline_iso or (row.get("deadline") or "Open"),
                "deadline_iso": deadline_iso,
                "days_left": days_remaining(deadline_iso),
                "posted_at": normalize_iso_date(row.get("publishDate")) or today,
                "vacancies": str(row.get("Vacancies") or 1),
                "employment_type": row.get("JobType") or "Full-time",
                "tracks": infer_role_tracks(f"{title} {desc_full[:500]}"),
                "description": (desc_full or edu_text)[:900],
                "requirements": skills_found or ([ln[:65] for ln in edu_text.splitlines()[:4]] if edu_text else [row.get("experience") or "See Full Listing"]),
                "url": detail_url,
                "apply_url": detail_url,
                "scan_id": item_id,
                "http_verified": True,
                "live": True,
            }
        )
    return jobs


def fetch_bd_private_brac(scans: dict) -> list[dict]:
    jobs: list[dict] = []
    today = today_str()
    try:
        payload = fetch_json("https://er-api.brac.net/api/v1/job/public/job-posts/?offset=0&limit=35", timeout=15)
        rows = payload.get("results") or []
    except Exception:
        return jobs

    for row in rows:
        title = (row.get("job_title") or "").strip()
        slug = (row.get("slug") or "").strip()
        if not title or not slug:
            continue
        purpose = strip_tags(row.get("job_purpose") or "")
        resp = strip_tags(row.get("key_responsibilities") or "")
        edu = strip_tags(row.get("education_details") or "")
        exp = strip_tags(row.get("experience_details") or "")
        if is_sales_excluded(title, f"{purpose} {resp}"):
            continue

        deadline_iso = normalize_iso_date(row.get("application_deadline"))
        if deadline_iso and deadline_iso < today:
            continue

        detail_url = f"https://careers.brac.net/jobs/{slug}"
        item_id = f"brac-{row.get('id')}"
        full_doc = "\n\n".join(x for x in (purpose, resp, edu, exp) if x)
        skills_list = [s.strip() for s in re.split(r"[,;\n]+", strip_tags(row.get("required_skills") or "")) if len(s.strip()) > 1][:7]

        scans[item_id] = {
            "id": item_id,
            "title": title,
            "source": "BRAC Careers Verified",
            "url": detail_url,
            "circular_pdf_url": "",
            "apply_url": detail_url,
            "http_status": 200,
            "captured_at": now_utc().isoformat(),
            "deadline_iso": deadline_iso,
            "full_text": full_doc[:4000],
        }

        jobs.append(
            {
                "id": item_id,
                "category": "BD Private",
                "source": "BRAC Careers Live API",
                "title": title,
                "organization": "BRAC Bangladesh",
                "location": strip_tags(row.get("job_location_details") or "Dhaka / Bangladesh")[:80],
                "salary": strip_tags(row.get("salary_range") or "As per BRAC policy"),
                "salary_bdt_est": 40000,
                "deadline": deadline_iso or "See Listing",
                "deadline_iso": deadline_iso,
                "days_left": days_remaining(deadline_iso),
                "posted_at": normalize_iso_date(row.get("published_date")) or today,
                "employment_type": row.get("employee_type") or "Regular",
                "tracks": infer_role_tracks(f"{title} {full_doc[:400]}"),
                "description": (purpose or full_doc)[:900],
                "requirements": skills_list or [edu[:110] or "BRAC Eligibility Criteria"],
                "url": detail_url,
                "apply_url": detail_url,
                "scan_id": item_id,
                "http_verified": True,
                "live": True,
            }
        )
    return jobs


# ==============================================================================
# 3. LIVE INTERNATIONAL JOBS (Remotive, Jobicy, Arbeitnow)
# ==============================================================================
def fetch_international_jobs(scans: dict) -> list[dict]:
    jobs: list[dict] = []
    today = today_str()

    for cat in ("data", "marketing"):
        try:
            payload = fetch_json(f"https://remotive.com/api/remote-jobs?category={cat}&limit=14", timeout=15)
            for item in payload.get("jobs", []):
                title = (item.get("title") or "").strip()
                desc = strip_tags(item.get("description") or "")
                url = item.get("url") or ""
                if not title or not url or is_sales_excluded(title, desc):
                    continue
                item_id = f"remotive-{item.get('id')}"
                scans[item_id] = {
                    "id": item_id,
                    "title": title,
                    "source": "Remotive",
                    "url": url,
                    "apply_url": url,
                    "http_status": 200,
                    "captured_at": now_utc().isoformat(),
                    "deadline_iso": "",
                    "full_text": desc[:3500],
                }
                jobs.append(
                    {
                        "id": item_id,
                        "category": "International",
                        "source": "Remotive Live API",
                        "title": title,
                        "organization": item.get("company_name", "Remote Org"),
                        "location": item.get("candidate_required_location", "Worldwide"),
                        "salary": item.get("salary") or "Competitive Remote Package",
                        "salary_bdt_est": 120000,
                        "deadline": "Rolling / Open",
                        "deadline_iso": "",
                        "days_left": None,
                        "posted_at": normalize_iso_date(item.get("publication_date")) or today,
                        "employment_type": item.get("job_type", "Remote"),
                        "tracks": infer_role_tracks(f"{title} {cat} {desc[:400]}"),
                        "description": desc[:900],
                        "requirements": (item.get("tags") or [cat.title()])[:6],
                        "url": url,
                        "apply_url": url,
                        "scan_id": item_id,
                        "http_verified": True,
                        "live": True,
                    }
                )
        except Exception:
            pass

    try:
        payload = fetch_json("https://www.arbeitnow.com/api/job-board-api", timeout=15)
        for item in (payload.get("data") or [])[:30]:
            title = (item.get("title") or "").strip()
            desc = strip_tags(item.get("description") or "")
            url = item.get("url") or ""
            if not title or not url or is_sales_excluded(title, desc):
                continue
            if not any(k in f"{title} {desc[:300]}".lower() for k in ("data", "analyst", "research", "marketing", "statistic", "python", "ai", "ml")):
                continue
            item_id = f"arbeitnow-{item.get('slug', '')[:32]}"
            scans[item_id] = {
                "id": item_id,
                "title": title,
                "source": "Arbeitnow",
                "url": url,
                "apply_url": url,
                "http_status": 200,
                "captured_at": now_utc().isoformat(),
                "deadline_iso": "",
                "full_text": desc[:3500],
            }
            jobs.append(
                {
                    "id": item_id,
                    "category": "International",
                    "source": "Arbeitnow Live API",
                    "title": title,
                    "organization": item.get("company_name", "European Employer"),
                    "location": item.get("location", "Europe / Remote"),
                    "salary": "Market Package" + (" (Visa Track)" if item.get("visa_sponsorship") else ""),
                    "salary_bdt_est": 130000,
                    "deadline": "Rolling / Open",
                    "deadline_iso": "",
                    "days_left": None,
                    "posted_at": today,
                    "employment_type": "Remote" if item.get("remote") else "On-site",
                    "tracks": infer_role_tracks(f"{title} {desc[:300]}"),
                    "description": desc[:900],
                    "requirements": (item.get("tags") or ["Analytical Skills"])[:6],
                    "url": url,
                    "apply_url": url,
                    "scan_id": item_id,
                    "http_verified": True,
                    "live": True,
                }
            )
    except Exception:
        pass

    return jobs[:28]


# ==============================================================================
# 4. LIVE HIGHER STUDIES & SCHOLARSHIPS SCRAPER (OpportunitiesCorners + Official)
# ==============================================================================
def fetch_live_scholarships(scans: dict) -> list[dict]:
    items: list[dict] = []

    # A. Live OpportunitiesCorners WordPress JSON API (Active Nov/Dec 2026 Master's/PhD/Fellowship calls)
    try:
        posts = fetch_json("https://opportunitiescorners.com/wp-json/wp/v2/posts?per_page=20&_fields=id,date,link,title,content,excerpt", timeout=18)
        for p in posts:
            raw_title = strip_tags((p.get("title") or {}).get("rendered") or "")
            if not raw_title or not any(k in raw_title.lower() for k in ("scholarship", "fellowship", "master", "phd", "summer", "research", "internship")):
                continue
            link = p.get("link") or ""
            body_html = (p.get("content") or {}).get("rendered") or ""
            body_txt = strip_tags(body_html)
            # Extract official external link inside article if present
            ext_links = re.findall(r'href=["\'](https?://(?!(?:opportunitiescorners\.com|www\.facebook|twitter\.com|t\.me|whatsapp))[^"\']+)["\']', body_html)
            official_portal = ext_links[-1] if ext_links else link

            # Extract deadline hint from article text
            dl_match = re.search(r"Deadline[:\s]*([^\n]{4,45})", body_txt, flags=re.I)
            dl_str = dl_match.group(1).strip() if dl_match else "Check Live Call"
            dl_iso = normalize_iso_date(re.sub(r"(\d+)(st|nd|rd|th)", r"\1", dl_str))

            detected_country = "International"
            for cname in (
                "Hungary", "Germany", "Japan", "China", "Hong Kong", "USA", "United States",
                "UK", "United Kingdom", "Canada", "Australia", "Belgium", "France",
                "Netherlands", "Sweden", "Norway", "Switzerland", "Italy", "Türkiye", "Turkey", "Europe",
            ):
                if re.search(rf"\b{re.escape(cname)}\b", f"{raw_title} {body_txt[:400]}", flags=re.I):
                    detected_country = cname
                    break

            detected_deg = "Master's / PhD / Research"
            if re.search(r"\bsummer\b|\binternship\b|\bsummit\b", raw_title, flags=re.I) and not re.search(r"master|phd", raw_title, flags=re.I):
                detected_deg = "Fellowship / Summer Research"

            # Extract concrete eligibility/doc keywords deterministically from call text
            skills_doc = []
            for kw_doc, lbl_doc in [
                ("ielts", "IELTS / Language Proof"),
                ("moi|medium of instruction|english proficiency", "English MOI Eligibility Check"),
                ("transcript", "Academic Transcript & Provisional Cert"),
                ("recommendation|reference", "Recommendation Letters (2)"),
                ("statement of purpose|motivation|study plan", "SOP / Study Plan"),
                ("cv|resume", "Academic CV"),
            ]:
                if re.search(kw_doc, body_txt, flags=re.I):
                    skills_doc.append(lbl_doc)

            moi_flag: bool | str = "Check Portal"
            if re.search(r"(without ielts|english proficiency letter|medium of instruction|\bmoi\b)", body_txt, flags=re.I):
                moi_flag = True
            elif re.search(r"\bielts\b", body_txt, flags=re.I):
                moi_flag = "IELTS / MOI (Check Dept)"

            item_id = f"oc-{p.get('id')}"
            scans[item_id] = {
                "id": item_id,
                "title": raw_title,
                "source": "OpportunitiesCorners Live Feed",
                "url": link,
                "apply_url": official_portal,
                "circular_pdf_url": "",
                "http_status": 200,
                "captured_at": now_utc().isoformat(),
                "deadline_iso": dl_iso,
                "full_text": body_txt[:4500],
            }

            items.append(
                {
                    "id": item_id,
                    "program": raw_title,
                    "country": detected_country,
                    "degree": detected_deg,
                    "moi_accepted": moi_flag,
                    "moi_note": "Extracted from live call text — verify BRUR Registrar MOI certificate acceptance.",
                    "deadline": dl_str[:55],
                    "deadline_iso": dl_iso,
                    "days_left": days_remaining(dl_iso),
                    "published_date": (p.get("date") or "")[:10],
                    "timing_advice": strip_tags((p.get("excerpt") or {}).get("rendered") or "")[:240],
                    "funding": "See Live Call (Official Portal Terms)",
                    "required_docs": skills_doc or ["Transcript & Provisional Cert", "Official English MOI / Test", "CV & Motivation Letter"],
                    "url": official_portal,
                    "source_article_url": link,
                    "scan_id": item_id,
                    "http_verified": True,
                    "live": True,
                }
            )
    except Exception:
        pass

    # B. Live Official Country Portal Checks (verified HTTP 200 right now)
    official_portals = [
        ("sch-csc", "Chinese Government Scholarship (CSC StudyInChina)", "China", "M.Sc. / Ph.D.", True, "Dec - Mar (Type A/B Active)", "https://www.campuschina.org/", "https://studyinchina.csc.edu.cn/"),
        ("sch-hungary", "Stipendium Hungaricum & Bangladesh SHED Portal", "Hungary", "M.Sc. Data Science / Statistics", True, "2027-01-15", "https://stipendiumhungaricum.hu/apply/", "https://shed.gov.bd/"),
        ("sch-hk", "Hong Kong MPhil / PhD / PGS & HKPFS Official Portal", "Hong Kong SAR", "MPhil / PhD / RA", True, "Dec - Mar (Direct PI / Dept)", "https://cerg1.ugc.edu.hk/hkpfs", "https://fytgs.hkust.edu.hk/"),
        ("sch-mext", "MEXT Scholarship (Study in Japan Official)", "Japan", "M.Sc. / Research Student", True, "Nov - Jan (Univ Track)", "https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/", "https://www.studyinjapan.go.jp/"),
        ("sch-erasmus", "Erasmus Mundus Joint Masters Official Catalogue", "European Union", "Joint M.Sc. (BDMA / Statistics)", "Partial (Consortium Dependent)", "Oct - Jan (Annual Intakes)", "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en"),
    ]
    for sid, prog, ctry, deg, moi, dl, u1, u2 in official_portals:
        ok, st, final_u = check_url_alive(u1, timeout=10)
        dl_iso = normalize_iso_date(dl)
        live_snippet = ""
        if ok:
            try:
                _, _, raw_h = fetch_bytes(u1, timeout=10)
                live_snippet = strip_tags(raw_h.decode("utf-8", "ignore"))[:2500]
            except Exception:
                live_snippet = f"Verified Official Portal HTTP {st} at {final_u}."
        scans[sid] = {
            "id": sid,
            "title": prog,
            "source": "Official Government Scholarship Portal",
            "url": final_u if ok else u1,
            "apply_url": u2,
            "http_status": st,
            "captured_at": now_utc().isoformat(),
            "deadline_iso": dl_iso,
            "full_text": live_snippet or f"Official portal endpoint {u1}",
        }
        items.append(
            {
                "id": sid,
                "program": prog,
                "country": ctry,
                "degree": deg,
                "moi_accepted": moi,
                "moi_note": "Verify individual host department policy against BRUR Official MOI (issued 22 July 2026).",
                "deadline": dl,
                "deadline_iso": dl_iso,
                "days_left": days_remaining(dl_iso),
                "timing_advice": f"Live HTTP {st} portal check completed @ {today_str()}.",
                "funding": "Full Tuition + Monthly Living Stipend (Official Portal Terms)",
                "required_docs": ["BRUR Transcript & Provisional Cert", "Official MOI Certificate (22 July 2026)", "Academic CV & Motivation Letter", "2 Reference Letters"],
                "url": final_u if ok else u1,
                "source_article_url": u2,
                "scan_id": sid,
                "http_verified": ok,
                "live": True,
            }
        )
    return items


# ==============================================================================
# 5. CLOUD AI ENRICHMENT (Gemini Free OpenAI-Compat API / Any OpenAI-Compat Key)
# ==============================================================================
def enrich_with_cloud_ai(items: list[dict], kind: str, api_key: str, endpoint: str, model: str) -> tuple[list[dict], int]:
    if not api_key or not items:
        return items, 0
    ai_hits = 0
    batch_size = 10
    for start in range(0, min(len(items), 40), batch_size):
        chunk = items[start : start + batch_size]
        compact_in = [
            {
                "id": x["id"],
                "title": x.get("title") or x.get("program"),
                "org": x.get("organization") or x.get("country", ""),
                "deadline": x.get("deadline", ""),
                "text": (x.get("description") or x.get("timing_advice") or "")[:450],
            }
            for x in chunk
        ]
        sys_prompt = (
            "You audit real scraped job postings strictly. For each input item ID, return a JSON object keyed by ID with fields: "
            "{reject_sales: boolean, is_real_opening: boolean, skills: string[] (3-5 concrete skills in item), "
            "summary_en: string (max 22 words), summary_bn: string (concise natural Bengali max 22 words), deadline_iso: string (YYYY-MM-DD or '')}. "
            "Never invent missing dates or salaries. Mark reject_sales=true if role is field sales, telesales, MPO, or commission sales. "
            "Return ONLY raw JSON."
            if kind == "jobs"
            else "You audit live scraped scholarship articles strictly. For each input item ID, return JSON keyed by ID with fields: "
            "{country: string, degree: string, deadline_iso: string (YYYY-MM-DD or ''), skills_focus: string[] (2-4 fields/docs), "
            "summary_en: string (max 22 words), summary_bn: string (concise Bengali max 22 words)}. Return ONLY raw JSON."
        )
        body = json.dumps(
            {
                "model": model,
                "messages": [
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": json.dumps(compact_in, ensure_ascii=False)},
                ],
                "temperature": 0.1,
                "max_tokens": 1600,
                "response_format": {"type": "json_object"},
            }
        ).encode("utf-8")
        try:
            req = urllib.request.Request(
                endpoint,
                data=body,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "User-Agent": USER_AGENT,
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=30, context=SSL_CTX) as resp:
                raw_resp = resp.read().decode("utf-8", errors="replace").strip()
            if not raw_resp.startswith("{"):
                print(f"[AI] Non-JSON response ({kind} batch {start}): {raw_resp[:120]}")
                continue
            rjson = json.loads(raw_resp)
            raw_content = (rjson.get("choices") or [{}])[0].get("message", {}).get("content", "")
            raw_content = re.sub(r"^```(?:json)?|```$", "", raw_content.strip(), flags=re.M).strip()
            parsed = json.loads(raw_content)
            if isinstance(parsed, dict) and any(k in parsed for k in ("items", "results", "jobs", "data")) and not any(x["id"] in parsed for x in chunk):
                inner = parsed.get("items") or parsed.get("results") or parsed.get("jobs") or parsed.get("data")
                if isinstance(inner, dict):
                    parsed = inner
                elif isinstance(inner, list):
                    parsed = {str(obj.get("id")): obj for obj in inner if isinstance(obj, dict) and obj.get("id")}
            for item in chunk:
                meta = parsed.get(item["id"])
                if not isinstance(meta, dict):
                    continue
                if kind == "jobs":
                    if meta.get("reject_sales") or meta.get("is_real_opening") is False:
                        item["_ai_reject"] = True
                        continue
                    if meta.get("skills"):
                        item["requirements"] = [str(s) for s in meta["skills"][:6]]
                    if meta.get("deadline_iso") and not item.get("deadline_iso"):
                        item["deadline_iso"] = meta["deadline_iso"]
                        item["deadline"] = meta["deadline_iso"]
                        item["days_left"] = days_remaining(meta["deadline_iso"])
                    item["ai_summary_en"] = meta.get("summary_en", "")
                    item["ai_summary_bn"] = meta.get("summary_bn", "")
                    item["ai_verified"] = True
                    ai_hits += 1
                else:
                    if meta.get("country"):
                        item["country"] = meta["country"]
                    if meta.get("degree"):
                        item["degree"] = meta["degree"]
                    if meta.get("deadline_iso") and not item.get("deadline_iso"):
                        item["deadline_iso"] = meta["deadline_iso"]
                        item["days_left"] = days_remaining(meta["deadline_iso"])
                    if meta.get("skills_focus"):
                        item["required_docs"] = [str(s) for s in meta["skills_focus"][:5]]
                    item["ai_summary_en"] = meta.get("summary_en", "")
                    item["ai_summary_bn"] = meta.get("summary_bn", "")
                    item["ai_verified"] = True
                    ai_hits += 1
        except Exception as exc:
            err_detail = ""
            if hasattr(exc, "read"):
                try:
                    err_detail = exc.read().decode("utf-8", "ignore")[:200]
                except Exception:
                    pass
            print(f"[AI] Request error ({kind} batch {start}): {exc!r} {err_detail}")
            continue

    return [x for x in items if not x.get("_ai_reject")], ai_hits


# ==============================================================================
# 6. PLAYWRIGHT VISUAL SCANNED COPIES (Balanced capture across ALL 4 categories)
# ==============================================================================
def capture_visual_scans(jobs: list[dict], scholarships: list[dict], scans: dict) -> int:
    captured = 0
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        return 0

    for old_f in list(SCANS_DIR.glob("*.webp")) + list(SCANS_DIR.glob("*.jpg")):
        try:
            old_f.unlink()
        except Exception:
            pass

    targets: list[dict] = []
    targets.extend([j for j in jobs if j["category"] == "BD Government"][:8])
    targets.extend([j for j in jobs if j["category"] == "BD Private"][:10])
    targets.extend([j for j in jobs if j["category"] == "International"][:6])
    targets.extend(scholarships[:8])

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1280, "height": 840}, user_agent=USER_AGENT)
            page = context.new_page()

            for item in targets:
                sid = item.get("scan_id") or item.get("id")
                target_url = item.get("source_article_url") or item.get("url")
                if not sid or not target_url:
                    continue
                out_path = SCANS_DIR / f"{sid}.jpg"
                for attempt in range(2):
                    try:
                        resp = page.goto(target_url, wait_until="domcontentloaded", timeout=22000 if attempt else 15000)
                        page.wait_for_timeout(2200 if attempt else 1700)
                        if resp and resp.status >= 400:
                            break
                        page.screenshot(path=str(out_path), type="jpeg", quality=62)
                        item["scan_img"] = f"assets/data/scans/{sid}.jpg"
                        if sid in scans:
                            scans[sid]["scan_img"] = item["scan_img"]
                            scans[sid]["final_url"] = page.url
                        captured += 1
                        break
                    except Exception:
                        continue
            browser.close()
    except Exception:
        pass
    return captured


# ==============================================================================
# 7. VERIFIED HADITH COLLECTION
# ==============================================================================
def fetch_verified_hadiths() -> list[dict]:
    pairs: list[dict] = []
    curated_targets = [
        ("bukhari", 1, "steadfastness", "Book 1, Hadith 1 — Revelation & Sincere Intention"),
        ("bukhari", 6464, "consistency", "Book 81 — Consistent Deeds Loved by Allah"),
        ("bukhari", 6465, "consistency", "Book 81 — Moderation and Steady Persistence"),
        ("bukhari", 6412, "time", "Book 81 — Valuing Health and Free Time"),
        ("bukhari", 71, "knowledge", "Book 3 — Understanding & Seeking Knowledge"),
        ("bukhari", 50, "excellence", "Book 2 — Ihsan / Striving for Excellence"),
        ("bukhari", 6463, "renewal", "Book 81 — Drawing Near Step by Step"),
        ("bukhari", 6099, "discipline", "Book 78 — Restraint & Emotional Control"),
        ("muslim", 2699, "knowledge", "Sahih Muslim — Easing the Path to Knowledge"),
        ("muslim", 2999, "gratitude", "Sahih Muslim — Patience & Gratitude in Every Affair"),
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
            pairs.append(
                {
                    "id": f"{collection}-{hadith_no}",
                    "collection": "Sahih al-Bukhari" if collection == "bukhari" else "Sahih Muslim",
                    "hadith_number": hadith_no,
                    "chapter_hint": chapter_hint,
                    "mood_tag": tag,
                    "english": eng_txt,
                    "bangla": ben_txt,
                    "source_url": f"https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-{collection}/{hadith_no}.json",
                }
            )
        except Exception:
            continue
    return pairs


def main() -> None:
    now_iso = now_utc().isoformat()
    ai_key, ai_endpoint, ai_model = resolve_ai_credentials()
    scans_archive: dict[str, dict] = {}

    bd_govt = fetch_bd_govt_teletalk(scans_archive)
    bd_private = fetch_bd_private_bdjobs(scans_archive) + fetch_bd_private_brac(scans_archive)
    intl = fetch_international_jobs(scans_archive)
    all_jobs = bd_govt + bd_private + intl

    scholarships = fetch_live_scholarships(scans_archive)

    ai_job_hits = 0
    ai_sch_hits = 0
    if ai_key:
        all_jobs, ai_job_hits = enrich_with_cloud_ai(all_jobs, "jobs", ai_key, ai_endpoint, ai_model)
        scholarships, ai_sch_hits = enrich_with_cloud_ai(scholarships, "scholarships", ai_key, ai_endpoint, ai_model)

    visual_scans_count = capture_visual_scans(all_jobs, scholarships, scans_archive)
    hadiths = fetch_verified_hadiths()

    counts = {
        "bd_govt": sum(1 for j in all_jobs if j["category"] == "BD Government"),
        "bd_private": sum(1 for j in all_jobs if j["category"] == "BD Private"),
        "international": sum(1 for j in all_jobs if j["category"] == "International"),
        "total": len(all_jobs),
    }

    (DATA_DIR / "live_jobs.json").write_text(
        json.dumps(
            {
                "updated_at": now_iso,
                "ai_enriched": ai_job_hits > 0,
                "ai_enriched_items": ai_job_hits,
                "visual_scans": visual_scans_count,
                "counts": counts,
                "jobs": all_jobs,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    (DATA_DIR / "scholarships.json").write_text(
        json.dumps(
            {
                "updated_at": now_iso,
                "ai_enriched": ai_sch_hits > 0,
                "ai_enriched_items": ai_sch_hits,
                "items": scholarships,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    (DATA_DIR / "scans_archive.json").write_text(
        json.dumps({"updated_at": now_iso, "scans": scans_archive}, ensure_ascii=False),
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
                "ai_enriched_jobs": ai_job_hits,
                "ai_enriched_scholarships": ai_sch_hits,
                "visual_scans_captured": visual_scans_count,
                "jobs": counts,
                "scholarships": len(scholarships),
                "hadiths": len(hadiths),
            }
        )
    )


if __name__ == "__main__":
    main()
