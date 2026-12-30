import sys
from contextlib import asynccontextmanager
from pathlib import Path

BASE_DIR = str(Path(__file__).resolve().parent)
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from fastapi import FastAPI, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from db import (
    get_hot_searches,
    get_recent_logs,
    get_summary_stats,
    init_db,
    record_click,
    record_search,
    record_visit,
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
