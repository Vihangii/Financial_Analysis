"""
Athena daily data collector
---------------------------
Runs every morning (GitHub Actions) and saves REAL data to Supabase:
  1. Singapore financial news  -> table "news"
  2. Stock market data (STI, SGX stocks, REITs, exchange rates)
                               -> tables "market_quotes" and "market_history"
  3. Singapore indicators and rates -> table "market_economic_data"

Run locally:
  pip install -r scraper/requirements.txt
  set SUPABASE_URL and SUPABASE_SERVICE_KEY (see .env.example)
  python scraper/collect_data.py
"""

import os
import re
import time
from datetime import datetime, timezone
from urllib.parse import urlparse

import feedparser
import yfinance as yf
from bs4 import BeautifulSoup
from supabase import create_client
from macro_data import collect_macro_data

# ------------------------------------------------------------------
# Settings - edit these lists to add/remove sources
# ------------------------------------------------------------------
NEWS_FEEDS = [
    {"source": "The Straits Times", "url": "https://www.straitstimes.com/news/business/rss.xml"},
    {"source": "The Business Times", "url": "https://www.businesstimes.com.sg/rss.xml"},
]
ARTICLES_PER_FEED = 20

# ticker: (display name, category)
MARKET_TICKERS = {
    "^STI":    ("Straits Times Index", "index"),
    "D05.SI":  ("DBS Group", "stock"),
    "O39.SI":  ("OCBC Bank", "stock"),
    "U11.SI":  ("UOB", "stock"),
    "Z74.SI":  ("Singtel", "stock"),
    "S68.SI":  ("Singapore Exchange (SGX)", "stock"),
    "C6L.SI":  ("Singapore Airlines", "stock"),
    "C38U.SI": ("CapitaLand Integrated Commercial Trust", "reit"),
    "A17U.SI": ("CapitaLand Ascendas REIT", "reit"),
    "SGD=X":   ("USD / SGD", "fx"),
    "EURSGD=X": ("EUR / SGD", "fx"),
    "MYRSGD=X": ("MYR / SGD", "fx"),
}
HISTORY_PERIOD = "3mo"   # how much price history to keep for charts

HEADERS = {"User-Agent": "AthenaNewsBot/1.0 (financial adviser dashboard)"}


# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------
def get_supabase():
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not url or not key:
        raise SystemExit("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables.")
    return create_client(url, key)


def to_iso(struct_time):
    """Convert feedparser's time struct to an ISO date string."""
    if not struct_time:
        return None
    return datetime(*struct_time[:6], tzinfo=timezone.utc).isoformat()


def clean_text(html, limit=250):
    """Strip HTML tags and shorten the summary."""
    text = BeautifulSoup(html or "", "html.parser").get_text(" ", strip=True)
    return text[:limit] + ("..." if len(text) > limit else "")


def classify_news_region(entry):
    """Classify clearly Singapore-focused articles; treat other coverage as global."""
    url_path = urlparse(entry.get("link", "")).path.lower()
    categories = " ".join(
        str(tag.get("term", "")) for tag in entry.get("tags", [])
    ).lower()
    if re.search(r"(^|/)singapore(/|$)", url_path) or "singapore" in categories:
        return "singapore"
    if re.search(r"(^|/)international(/|$)", url_path) or any(
        label in categories for label in ("international", "world", "asean")
    ):
        return "global"

    text = " ".join((
        entry.get("title", ""),
        BeautifulSoup(entry.get("summary", "") or "", "html.parser").get_text(" ", strip=True),
    ))
    singapore_topics = re.compile(
        r"\b(singapore|singaporean|singdollar|sgx|mas|cpf|hdb|sora|"
        r"dbs|ocbc|uob|singtel|singapore airlines|capitalland)\b",
        re.IGNORECASE,
    )
    return "singapore" if singapore_topics.search(text) else "global"


# ------------------------------------------------------------------
# 1. NEWS
# ------------------------------------------------------------------
def collect_news():
    articles = []
    for feed_info in NEWS_FEEDS:
        try:
            feed = feedparser.parse(feed_info["url"], request_headers=HEADERS)
            for entry in feed.entries[:ARTICLES_PER_FEED]:
                if not entry.get("link") or not entry.get("title"):
                    continue
                articles.append({
                    "title": entry.title.strip(),
                    "url": entry.link.strip(),
                    "summary": clean_text(entry.get("summary")),
                    "source": feed_info["source"],
                    "region": classify_news_region(entry),
                    "published_at": to_iso(entry.get("published_parsed") or entry.get("updated_parsed")),
                })
            print(f"[news] {feed_info['source']}: {len(feed.entries[:ARTICLES_PER_FEED])} articles")
        except Exception as e:
            print(f"[news] {feed_info['source']} FAILED: {e}")   # one feed failing won't stop the rest
        time.sleep(2)  # be polite to the websites

    # remove duplicates inside this batch (same link)
    unique = {a["url"]: a for a in articles}
    return list(unique.values())


# ------------------------------------------------------------------
# 2. STOCK MARKET
# ------------------------------------------------------------------
def collect_market():
    quotes, history = [], []
    for ticker, (name, category) in MARKET_TICKERS.items():
        try:
            hist = yf.Ticker(ticker).history(period=HISTORY_PERIOD)
            hist = hist.dropna(subset=["Close"])
            if len(hist) < 2:
                print(f"[market] {ticker}: not enough data, skipped")
                continue

            last, prev = float(hist["Close"].iloc[-1]), float(hist["Close"].iloc[-2])
            quotes.append({
                "ticker": ticker,
                "name": name,
                "category": category,
                "price": round(last, 4),
                "change": round(last - prev, 4),
                "change_pct": round((last - prev) / prev * 100, 2),
                "currency": "SGD",
                "as_of": hist.index[-1].date().isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            })
            for day, row in hist.iterrows():
                history.append({
                    "ticker": ticker,
                    "date": day.date().isoformat(),
                    "close": round(float(row["Close"]), 4),
                })
            print(f"[market] {ticker} ({name}): {last:.3f}")
        except Exception as e:
            print(f"[market] {ticker} FAILED: {e}")
        time.sleep(1)
    return quotes, history


# ------------------------------------------------------------------
# MAIN
# ------------------------------------------------------------------
def main():
    sb = get_supabase()

    news = collect_news()
    if news:
        sb.table("news").upsert(news, on_conflict="url").execute()
    print(f"Saved {len(news)} news articles")

    quotes, history = collect_market()
    if quotes:
        sb.table("market_quotes").upsert(quotes, on_conflict="ticker").execute()
    if history:
        # save in chunks to keep requests small
        for i in range(0, len(history), 500):
            sb.table("market_history").upsert(history[i:i + 500], on_conflict="ticker,date").execute()
    print(f"Saved {len(quotes)} quotes and {len(history)} history rows")

    try:
        macro = collect_macro_data()
    except (OSError, ValueError, KeyError, RuntimeError) as error:
        print(f"[macro] Official data collection FAILED: {error}")
    else:
        sb.table("market_economic_data").upsert(macro, on_conflict="metric_id").execute()
        print(f"Saved {len(macro)} official economic indicators and rates")

    if not news and not quotes:
        raise SystemExit("Nothing was collected - check the logs above.")


if __name__ == "__main__":
    main()
