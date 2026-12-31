import json
import re
import sys
import time
import urllib.error
import urllib.request
from contextlib import asynccontextmanager
from pathlib import Path

BASE_DIR = str(Path(__file__).resolve().parent)
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from db import (
    get_holiday_cache,
    get_hot_searches,
    get_recent_logs,
    get_summary_stats,
    init_db,
    record_click,
    record_search,
    record_visit,
    save_holiday_cache,
)


def extract_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first_ip = forwarded.split(",")[0].strip()
        if first_ip:
            return first_ip
    real_ip = request.headers.get("x-real-ip")
    if real_ip and real_ip.strip():
        return real_ip.strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def parse_browser_from_ua(ua: str) -> str:
    if not ua:
        return "Unknown"
    lower = ua.lower()
    if "edg/" in lower or "edge/" in lower:
        return "Edge"
    if "opr/" in lower or "opera" in lower:
        return "Opera"
    if "micromessenger" in lower:
        return "WeChat"
    if "qqbrowser" in lower:
        return "QQ Browser"
    if "quark" in lower:
        return "Quark"
    if "ucbrowser" in lower:
        return "UC Browser"
    if "360se" in lower or "360ee" in lower or "qihu" in lower:
        return "360 Browser"
    if "firefox/" in lower or "fxios/" in lower:
        return "Firefox"
    if "chrome/" in lower or "crios/" in lower:
        return "Chrome"
    if "safari/" in lower:
        return "Safari"
    return "Other"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Latelan Analytics API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class VisitPayload(BaseModel):
    browser: str = Field(default="", max_length=64)


class ClickPayload(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    url: str = Field(..., min_length=1, max_length=1024)
    category: str = Field(default="", max_length=64)


class SearchPayload(BaseModel):
    keyword: str = Field(..., min_length=1, max_length=200)
    engine: str = Field(default="", max_length=64)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/visit")
def report_visit(request: Request, payload: VisitPayload = VisitPayload()):
    ip = extract_client_ip(request)
    ua = request.headers.get("user-agent", "")
    browser = payload.browser.strip() or parse_browser_from_ua(ua)
    return record_visit(ip=ip, browser=browser, user_agent=ua, cooldown_seconds=60)


@app.post("/api/click")
def report_click(request: Request, payload: ClickPayload):
    ip = extract_client_ip(request)
    return record_click(
        ip=ip,
        link_name=payload.name.strip(),
        link_url=payload.url.strip(),
        category=payload.category.strip(),
    )


@app.post("/api/search")
def report_search(request: Request, payload: SearchPayload):
    keyword = payload.keyword.strip()
    if not keyword or keyword.lower() == "tamago":
        return {"reported": False, "reason": "ignored"}
    ip = extract_client_ip(request)
    return record_search(ip=ip, keyword=keyword, engine=payload.engine.strip())


@app.get("/api/search/hot")
def hot_searches(limit: int = Query(default=8, ge=1, le=50)):
    return {"items": get_hot_searches(limit=limit)}


@app.get("/api/stats")
def stats(top: int = Query(default=20, ge=1, le=100)):
    return get_summary_stats(top_n=top)


@app.get("/api/stats/recent")
def recent_stats(limit: int = Query(default=30, ge=1, le=100)):
    return get_recent_logs(limit=limit)


_RATE_CACHE: dict[str, tuple[float, dict]] = {}
_RATE_CACHE_TTL = 4.0
_CURRENCY_RE = re.compile(r"^[A-Z]{3}$")


def _fetch_json(url: str, timeout: float = 5.0) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "LatelanRateProxy/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _fetch_live_rates(base: str) -> tuple[dict[str, float], str]:
    errors = []

    try:
        data = _fetch_json(f"https://open.er-api.com/v6/latest/{base}")
        if data.get("result") == "success" and isinstance(data.get("rates"), dict):
            return data["rates"], "open.er-api.com"
        errors.append("open.er-api.com: invalid response")
    except Exception as exc:
        errors.append(f"open.er-api.com: {exc}")

    try:
        data = _fetch_json(f"https://api.frankfurter.app/latest?from={base}")
        if isinstance(data.get("rates"), dict):
            rates = dict(data["rates"])
            rates[base] = 1.0
            return rates, "frankfurter.app"
        errors.append("frankfurter.app: invalid response")
    except Exception as exc:
        errors.append(f"frankfurter.app: {exc}")

    raise RuntimeError("; ".join(errors) or "无法获取汇率数据")


@app.get("/api/rates")
def get_rates(base: str = Query(default="JPY", min_length=3, max_length=3)):
    code = base.strip().upper()
    fetched_at = time.strftime("%Y-%m-%dT%H:%M:%S%z")
    if not _CURRENCY_RE.match(code):
        return {
            "ok": False,
            "base": code,
            "rates": {},
            "source": "",
            "fetched_at": fetched_at,
            "error": "无效的货币代码",
        }

    now = time.time()
    cached = _RATE_CACHE.get(code)
    if cached and (now - cached[0]) < _RATE_CACHE_TTL:
        payload = dict(cached[1])
        payload["cached"] = True
        return payload

    try:
        rates, source = _fetch_live_rates(code)
        payload = {
            "ok": True,
            "base": code,
            "rates": rates,
            "source": source,
            "fetched_at": fetched_at,
            "cached": False,
        }
        _RATE_CACHE[code] = (now, payload)
        return payload
    except Exception as exc:
        return {
            "ok": False,
            "base": code,
            "rates": {},
            "source": "",
            "fetched_at": fetched_at,
            "cached": False,
            "error": str(exc),
        }


_HOLIDAY_MISS_CACHE: dict[int, tuple[float, str]] = {}
_HOLIDAY_MISS_TTL = 600.0


def _fetch_china_holidays(year: int) -> tuple[dict[str, dict], str]:
    errors = []

    try:
        data = _fetch_json(
            f"https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/{year}.json",
            timeout=6.0,
        )
        raw_days = data.get("days")
        if isinstance(raw_days, list) and raw_days:
            days: dict[str, dict] = {}
            for item in raw_days:
                if not isinstance(item, dict):
                    continue
                date_str = str(item.get("date") or "").strip()
                if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_str):
                    continue
                days[date_str] = {
                    "isOffDay": bool(item.get("isOffDay")),
                    "name": str(item.get("name") or "").strip(),
                }
            if days:
                return days, "holiday-cn"
        errors.append("holiday-cn: empty or invalid response")
    except Exception as exc:
        errors.append(f"holiday-cn: {exc}")

    try:
        data = _fetch_json(
            f"https://timor.tech/api/holiday/year/{year}/",
            timeout=6.0,
        )
        raw_holiday = data.get("holiday")
        if data.get("code") == 0 and isinstance(raw_holiday, dict) and raw_holiday:
            days = {}
            for item in raw_holiday.values():
                if not isinstance(item, dict):
                    continue
                date_str = str(item.get("date") or "").strip()
                if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_str):
                    continue
                days[date_str] = {
                    "isOffDay": bool(item.get("holiday")),
                    "name": str(item.get("name") or "").strip(),
                }
            if days:
                return days, "timor.tech"
        errors.append("timor.tech: empty or invalid response")
    except Exception as exc:
        errors.append(f"timor.tech: {exc}")

    raise RuntimeError("; ".join(errors) or f"暂无 {year} 年法定节假日数据")


@app.get("/api/calendar/holidays")
def get_calendar_holidays(
    year: int = Query(..., ge=1900, le=2100),
    refresh: bool = Query(default=False),
):
    if not refresh:
        cached = get_holiday_cache(year)
        if cached:
            try:
                days = json.loads(cached["data_json"])
                if isinstance(days, dict) and days:
                    return {
                        "ok": True,
                        "year": year,
                        "days": days,
                        "source": cached["source"],
                        "fetched_at": cached["fetched_at"],
                        "cached": True,
                    }
            except Exception:
                pass

        miss = _HOLIDAY_MISS_CACHE.get(year)
        if miss and (time.time() - miss[0]) < _HOLIDAY_MISS_TTL:
            return {
                "ok": False,
                "year": year,
                "days": {},
                "source": "",
                "fetched_at": "",
                "cached": True,
                "error": miss[1],
            }

    try:
        days, source = _fetch_china_holidays(year)
        fetched_at = save_holiday_cache(
            year=year,
            source=source,
            data_json=json.dumps(days, ensure_ascii=False),
        )
        _HOLIDAY_MISS_CACHE.pop(year, None)
        return {
            "ok": True,
            "year": year,
            "days": days,
            "source": source,
            "fetched_at": fetched_at,
            "cached": False,
        }
    except Exception as exc:
        err_msg = str(exc)
        _HOLIDAY_MISS_CACHE[year] = (time.time(), err_msg)
        return {
            "ok": False,
            "year": year,
            "days": {},
            "source": "",
            "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
            "cached": False,
            "error": err_msg,
        }


if __name__ == "__main__":
    import argparse
    import uvicorn

    parser = argparse.ArgumentParser(description="Latelan Analytics API Server")
    parser.add_argument("--host", default="127.0.0.1", help="监听地址（默认 127.0.0.1）")
    parser.add_argument("-p", "--port", type=int, default=8000, help="监听端口（默认 8000）")
    parser.add_argument("--reload", action="store_true", help="开启热重载（开发模式）")
    args = parser.parse_args()

    if args.reload:
        uvicorn.run("main:app", host=args.host, port=args.port, reload=True, app_dir=BASE_DIR)
    else:
        uvicorn.run(app, host=args.host, port=args.port)
