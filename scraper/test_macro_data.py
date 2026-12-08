import unittest
from datetime import date

from macro_data import _parse_dataset_quarter, _parse_month, _parse_quarter, _record, _year_over_year


class MacroDataTests(unittest.TestCase):
    def test_period_parsers_normalize_month_and_quarter_formats(self):
        self.assertEqual(_parse_month("2026 Oct"), (date(2026, 10, 1), "2026 Oct"))
        self.assertEqual(_parse_quarter("2026 3Q"), (date(2026, 7, 1), "2026 Q3"))
        self.assertEqual(_parse_dataset_quarter("20263Q"), (date(2026, 7, 1), "2026 Q3"))

    def test_year_over_year_uses_same_period_one_year_earlier(self):
        points = [
            {"date": date(2024, 1, 1), "period": "2024 Q1", "value": 100},
            {"date": date(2025, 1, 1), "period": "2025 Q1", "value": 105},
            {"date": date(2025, 4, 1), "period": "2025 Q2", "value": 110},
            {"date": date(2026, 1, 1), "period": "2026 Q1", "value": 115.5},
        ]

        result = _year_over_year(points)

        self.assertEqual([point["period"] for point in result], ["2025 Q1", "2026 Q1"])
        self.assertAlmostEqual(result[-1]["value"], 10)

    def test_record_keeps_latest_previous_and_six_ordered_points(self):
        points = [
            {"date": date(2026, month, 1), "period": f"2026 M{month}", "value": month}
            for month in range(1, 8)
        ]

        result = _record("sample", "rate", "Sample rate", points, "Monthly", "Source", "https://example.com")

        self.assertEqual(result["value"], 7)
        self.assertEqual(result["previous"], 6)
        self.assertEqual(len(result["series"]), 6)
        self.assertEqual(result["series"][0]["value"], 2)
        self.assertEqual(result["period"], "2026 M7")


if __name__ == "__main__":
    unittest.main()
