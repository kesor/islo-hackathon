import json
import pathlib
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]

class CLITest(unittest.TestCase):
    def test_censored(self):
        result = subprocess.run(['python3', '-I', str(ROOT / 'review_wait_survival.py'), '--input', str(ROOT / 'fixtures/all-censored.jsonl'), '--as-of', '2026-01-10T00:00:00Z', '--format', 'json'], capture_output=True, text=True, check=True)
        for group in json.loads(result.stdout)['groups']:
            self.assertEqual(group['rmst_hours'], 72)
            self.assertIsNone(group['median_hours'])

    def test_missing_snapshot(self):
        result = subprocess.run(['python3', '-I', str(ROOT / 'review_wait_survival.py'), '--input', str(ROOT / 'fixtures/all-censored.jsonl')], capture_output=True)
        self.assertEqual(result.returncode, 2)
