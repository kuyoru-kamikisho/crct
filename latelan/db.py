import sqlite3
import threading
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "data.db"
_init_lock = threading.Lock()
_initialized = False


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), timeout=10, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=5000;")
    return conn


@contextmanager
def db_session():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    global _initialized
    with _init_lock:
        if _initialized:
            return
        with db_session() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS ip_stats (
                    ip TEXT PRIMARY KEY,
                    browser TEXT NOT NULL DEFAULT 'Unknown',
                    total_visits INTEGER NOT NULL DEFAULT 0,
                    last_visit_at TEXT NOT NULL,
                    last_visit_ts REAL NOT NULL
                );

                CREATE TABLE IF NOT EXISTS visits (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ip TEXT NOT NULL,
                    browser TEXT NOT NULL DEFAULT 'Unknown',
                    user_agent TEXT NOT NULL DEFAULT '',
                    visited_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS link_stats (
                    link_url TEXT PRIMARY KEY,
                    link_name TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT '',
                    click_count INTEGER NOT NULL DEFAULT 0,
                    last_clicked_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS link_clicks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ip TEXT NOT NULL,
                    link_name TEXT NOT NULL,
                    link_url TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT '',
                    clicked_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS search_stats (
                    keyword TEXT PRIMARY KEY,
                    search_count INTEGER NOT NULL DEFAULT 0,
                    last_searched_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS search_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    ip TEXT NOT NULL,
                    keyword TEXT NOT NULL,
                    engine TEXT NOT NULL DEFAULT '',
                    searched_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS calendar_holiday_cache (
                    year INTEGER PRIMARY KEY,
                    source TEXT NOT NULL DEFAULT '',
                    data_json TEXT NOT NULL,
                    fetched_at TEXT NOT NULL
                );
                """
            )
        _initialized = True


def record_visit(ip: str, browser: str, user_agent: str, cooldown_seconds: int = 60) -> dict:
    now_ts = time.time()
    now_iso = utc_now_iso()

    with db_session() as conn:
        row = conn.execute(
            "SELECT total_visits, last_visit_ts, last_visit_at FROM ip_stats WHERE ip = ?",
            (ip,),
        ).fetchone()

        if row is not None and (now_ts - float(row["last_visit_ts"])) < cooldown_seconds:
            return {
                "reported": False,
                "reason": "rate_limited",
                "ip": ip,
                "browser": browser,
                "total_visits": int(row["total_visits"]),
                "last_visit_at": row["last_visit_at"],
            }

        if row is None:
            total = 1
            conn.execute(
                """
                INSERT INTO ip_stats (ip, browser, total_visits, last_visit_at, last_visit_ts)
                VALUES (?, ?, ?, ?, ?)
                """,
                (ip, browser, total, now_iso, now_ts),
            )
        else:
            total = int(row["total_visits"]) + 1
            conn.execute(
                """
                UPDATE ip_stats
                SET browser = ?, total_visits = ?, last_visit_at = ?, last_visit_ts = ?
                WHERE ip = ?
                """,
                (browser, total, now_iso, now_ts, ip),
            )

        conn.execute(
            """
            INSERT INTO visits (ip, browser, user_agent, visited_at)
            VALUES (?, ?, ?, ?)
            """,
            (ip, browser, user_agent[:512], now_iso),
        )

    return {
        "reported": True,
        "ip": ip,
        "browser": browser,
        "total_visits": total,
        "visited_at": now_iso,
    }


def record_click(ip: str, link_name: str, link_url: str, category: str = "") -> dict:
    now_iso = utc_now_iso()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO link_stats (link_url, link_name, category, click_count, last_clicked_at)
            VALUES (?, ?, ?, 1, ?)
            ON CONFLICT(link_url) DO UPDATE SET
                link_name = excluded.link_name,
                category = excluded.category,
                click_count = click_count + 1,
                last_clicked_at = excluded.last_clicked_at
            """,
            (link_url, link_name, category, now_iso),
        )
        conn.execute(
            """
            INSERT INTO link_clicks (ip, link_name, link_url, category, clicked_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (ip, link_name, link_url, category, now_iso),
        )
        row = conn.execute(
            "SELECT click_count FROM link_stats WHERE link_url = ?",
            (link_url,),
        ).fetchone()
    return {
        "reported": True,
        "link_name": link_name,
        "link_url": link_url,
        "click_count": int(row["click_count"]) if row else 1,
    }


def record_search(ip: str, keyword: str, engine: str = "") -> dict:
    now_iso = utc_now_iso()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO search_stats (keyword, search_count, last_searched_at)
            VALUES (?, 1, ?)
            ON CONFLICT(keyword) DO UPDATE SET
                search_count = search_count + 1,
                last_searched_at = excluded.last_searched_at
            """,
            (keyword, now_iso),
        )
        conn.execute(
            """
            INSERT INTO search_logs (ip, keyword, engine, searched_at)
            VALUES (?, ?, ?, ?)
            """,
            (ip, keyword, engine, now_iso),
        )
        row = conn.execute(
            "SELECT search_count FROM search_stats WHERE keyword = ?",
            (keyword,),
        ).fetchone()
    return {
        "reported": True,
        "keyword": keyword,
        "search_count": int(row["search_count"]) if row else 1,
    }


def get_hot_searches(limit: int = 8) -> list[dict]:
    safe_limit = max(1, min(limit, 50))
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT keyword, search_count, last_searched_at
            FROM search_stats
            ORDER BY search_count DESC, last_searched_at DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_summary_stats(top_n: int = 20) -> dict:
    safe_n = max(1, min(top_n, 100))
    with db_session() as conn:
        total_visits_row = conn.execute("SELECT COUNT(*) AS cnt FROM visits").fetchone()
        unique_ips_row = conn.execute("SELECT COUNT(*) AS cnt FROM ip_stats").fetchone()
        total_clicks_row = conn.execute("SELECT COUNT(*) AS cnt FROM link_clicks").fetchone()
        total_searches_row = conn.execute("SELECT COUNT(*) AS cnt FROM search_logs").fetchone()
        ip_rows = conn.execute(
            """
            SELECT ip, browser, total_visits, last_visit_at
            FROM ip_stats
            ORDER BY total_visits DESC, last_visit_at DESC
            LIMIT ?
            """,
            (safe_n,),
        ).fetchall()
        browser_rows = conn.execute(
            """
            SELECT browser, COUNT(*) AS cnt
            FROM visits
            GROUP BY browser
            ORDER BY cnt DESC
            """
        ).fetchall()
        link_rows = conn.execute(
            """
            SELECT link_name, link_url, category, click_count, last_clicked_at
            FROM link_stats
            ORDER BY click_count DESC, last_clicked_at DESC
            LIMIT ?
            """,
            (safe_n,),
        ).fetchall()
        search_rows = conn.execute(
            """
            SELECT keyword, search_count, last_searched_at
            FROM search_stats
            ORDER BY search_count DESC, last_searched_at DESC
            LIMIT ?
            """,
            (safe_n,),
        ).fetchall()

    return {
        "total_visits": int(total_visits_row["cnt"]) if total_visits_row else 0,
        "unique_ips": int(unique_ips_row["cnt"]) if unique_ips_row else 0,
        "total_clicks": int(total_clicks_row["cnt"]) if total_clicks_row else 0,
        "total_searches": int(total_searches_row["cnt"]) if total_searches_row else 0,
        "browsers": [dict(r) for r in browser_rows],
        "top_ips": [dict(r) for r in ip_rows],
        "top_links": [dict(r) for r in link_rows],
        "top_searches": [dict(r) for r in search_rows],
    }


def get_recent_logs(limit: int = 30) -> dict:
    safe_limit = max(1, min(limit, 100))
    with db_session() as conn:
        recent_visits = conn.execute(
            """
            SELECT id, ip, browser, visited_at
            FROM visits
            ORDER BY id DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
        recent_clicks = conn.execute(
            """
            SELECT id, ip, link_name, link_url, category, clicked_at
            FROM link_clicks
            ORDER BY id DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
        recent_searches = conn.execute(
            """
            SELECT id, ip, keyword, engine, searched_at
            FROM search_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()

    return {
        "visits": [dict(r) for r in recent_visits],
        "clicks": [dict(r) for r in recent_clicks],
        "searches": [dict(r) for r in recent_searches],
    }


def get_holiday_cache(year: int) -> dict | None:
    with db_session() as conn:
        row = conn.execute(
            "SELECT year, source, data_json, fetched_at FROM calendar_holiday_cache WHERE year = ?",
            (int(year),),
        ).fetchone()
    if row is None:
        return None
    return {
        "year": int(row["year"]),
        "source": row["source"],
        "data_json": row["data_json"],
        "fetched_at": row["fetched_at"],
    }


def save_holiday_cache(year: int, source: str, data_json: str) -> str:
    now_iso = utc_now_iso()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO calendar_holiday_cache (year, source, data_json, fetched_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(year) DO UPDATE SET
                source = excluded.source,
                data_json = excluded.data_json,
                fetched_at = excluded.fetched_at
            """,
            (int(year), source, data_json, now_iso),
        )
    return now_iso
