"""Refresh the NSW market snapshot and serve the static dashboard."""
import argparse
import csv
import io
import json
import math
import sys
import webbrowser
from datetime import datetime, timedelta, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
SNAPSHOT = DIST / "market.json"
BASE = "https://www.aemo.com.au/aemo/data/nem/priceanddemand"
AEST = timezone(timedelta(hours=10))
STEP = timedelta(minutes=5)
HOURS = 180 * 24
SPIKE_THRESHOLD = 300


def parse_month(content, month, complete):
    """Check interval endings, including midnight belonging to the previous day."""
    reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
    required = {"REGION", "SETTLEMENTDATE", "TOTALDEMAND", "RRP"}
    if not required.issubset(reader.fieldnames or []):
        raise ValueError(f"{month:%Y-%m}: missing AEMO columns")
    rows = []
    expected = month
    for row in reader:
        end = datetime.strptime(row["SETTLEMENTDATE"], "%Y/%m/%d %H:%M:%S")
        price, demand = float(row["RRP"]), float(row["TOTALDEMAND"])
        if (row["REGION"] != "NSW1" or end != expected + STEP
                or expected.month != month.month
                or not all(map(math.isfinite, (price, demand)))):
            raise ValueError(f"Invalid NSW1 interval ending {end}")
        rows.append((expected, price, demand))
        expected = end
    if complete and expected.month == month.month:
        raise ValueError(f"Incomplete AEMO file for {month:%Y-%m}")
    return rows


def read_month(month, complete):
    name = f"PRICE_AND_DEMAND_{month:%Y%m}_NSW1.csv"
    cache = ROOT / "data" / "raw" / name
    if complete and cache.exists():
        return parse_month(cache.read_bytes(), month, True)
    print(f"Downloading {name}", flush=True)
    request = Request(f"{BASE}/{name}", headers={"User-Agent": "Mozilla/5.0 (GridWise AU)"})
    try:
        with urlopen(request, timeout=60) as response:
            content = response.read()
    except HTTPError as error:
        if not complete and error.code == 404:
            return []
        raise
    rows = parse_month(content, month, complete)
    if complete:
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(content)
    return rows


def hourly(rows):
    for i in range(0, len(rows) - 11, 12):
        times, prices, demands = zip(*rows[i:i + 12])
        # Keep only the readings needed to reconstruct events across hour boundaries.
        spikes = [(time.minute, price) for time, price in zip(times, prices)
                  if price > SPIKE_THRESHOLD]
        hour = {
            "start": times[0].isoformat(timespec="minutes"),
            "price": sum(prices) / 12,
            "demand": sum(demands) / 12,
            "peak": max(prices),
            "peakDemand": max(demands),
            "spikes": len(spikes),
        }
        if spikes:
            hour["spikeReadings"] = spikes
        yield hour


def refresh():
    now = datetime.now(AEST).replace(tzinfo=None)
    month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    rows = read_month(month, False)
    while len(rows) < HOURS * 12:
        month = (month - timedelta(days=1)).replace(day=1)
        rows = read_month(month, True) + rows
    hours = list(hourly(rows))[-HOURS:]
    temp = SNAPSHOT.with_suffix(".tmp")
    temp.write_text(json.dumps(hours, separators=(",", ":")), encoding="utf-8")
    temp.replace(SNAPSHOT)
    print("Latest hour starting", hours[-1]["start"], "AEST")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--build", action="store_true", help="refresh dist and exit")
    mode.add_argument("--offline", action="store_true", help="serve saved data")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not args.offline:
        try:
            refresh()
        except (OSError, ValueError, TypeError, csv.Error) as error:
            if args.build or not SNAPSHOT.exists():
                parser.error(str(error))
            print(f"Refresh failed ({error}). Serving saved data.", file=sys.stderr)
    if args.build:
        return
    if not SNAPSHOT.exists():
        parser.error("Missing market.json. Run without --offline first.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(DIST))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"GridWise AU at {url} (Ctrl+C to stop)", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
