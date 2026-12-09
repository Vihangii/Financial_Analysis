import unittest
from unittest.mock import Mock, patch

import collect_data


class CollectDataTests(unittest.TestCase):
    def test_main_does_not_write_market_history(self):
        supabase = Mock()
        quotes = [{"ticker": "D05.SI", "price": 42.0}]

        with patch.object(collect_data, "get_supabase", return_value=supabase), \
                patch.object(collect_data, "collect_news", return_value=[]), \
                patch.object(collect_data, "collect_market", return_value=quotes), \
                patch.object(collect_data, "collect_macro_data", return_value=[]):
            collect_data.main()

        written_tables = [call.args[0] for call in supabase.table.call_args_list]
        self.assertNotIn("market_history", written_tables)
        self.assertIn("market_quotes", written_tables)


if __name__ == "__main__":
    unittest.main()
