import unittest
from datetime import datetime, timedelta

from src.dashboard import hourly, parse_month


class DashboardTests(unittest.TestCase):
    def setUp(self):
        self.month = datetime(2026, 12, 1)
        self.header = b"REGION,SETTLEMENTDATE,TOTALDEMAND,RRP\n"
        self.first = b"NSW1,2026/12/01 00:05:00,7100,-20\n"

    def test_partial_month(self):
        content = self.header + self.first
        self.assertEqual(parse_month(content, self.month, False),
                         [(self.month, -20, 7100)])
        with self.assertRaises(ValueError):
            parse_month(content, self.month, True)

    def test_invalid_intervals(self):
        for row in (self.first * 2, self.first.replace(b"05:", b"10:"),
                    self.first.replace(b"NSW1", b"VIC1"),
                    self.first.replace(b"-20", b"nan")):
            with self.subTest(row=row), self.assertRaises(ValueError):
                parse_month(self.header + row, self.month, False)

    def test_midnight_settlement(self):
        start = datetime(2026, 2, 1)
        rows = []
        for i in range(28 * 288):
            end = start + timedelta(minutes=5*(i+1))
            rows.append(f"NSW1,{end:%Y/%m/%d %H:%M:%S},7000,90\n")
        parsed = parse_month(self.header + "".join(rows).encode(), start, True)
        self.assertEqual(parsed[-1][0], datetime(2026, 2, 28, 23, 55))

    def test_peaks_and_incomplete_hour(self):
        rows = []
        for i in range(13):
            end = self.month + timedelta(minutes=5*(i+1))
            price = 312 if i == 11 else 300
            rows.append(f"NSW1,{end:%Y/%m/%d %H:%M:%S},{7000+i},{price}\n")
        parsed = parse_month(self.header + "".join(rows).encode(), self.month, False)
        self.assertEqual(list(hourly(parsed)), [{
            "start": "2026-12-01T00:00", "price": 301, "demand": 7005.5,
            "peak": 312, "peakDemand": 7011, "spikes": 1,
        }])
