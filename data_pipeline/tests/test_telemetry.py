import json
import os
import tempfile
import unittest
from unittest.mock import patch

from data_pipeline.common.telemetry import Telemetry


class TelemetryTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        env = patch.dict(os.environ, PIPELINE_TELEMETRY_DIR=folder.name)
        env.start()
        self.addCleanup(env.stop)

    def test_completed_job_survives_exit(self):
        with Telemetry("backfill") as job:
            job.update(state="completed", expected=0)
        data = json.loads(job.path.read_text())
        self.assertEqual(data["state"], "completed")
        self.assertEqual(data["expected"], 0)
        self.assertGreaterEqual(data["heartbeat"], data["startedAt"])

    def test_records_real_counts_and_final_failure(self):
        with self.assertRaises(RuntimeError):
            with Telemetry("worker") as worker:
                worker.count("trades")
                worker.count("trades")
                worker.publish()
                self.assertEqual(json.loads(worker.path.read_text())["trades"], 2)
                raise RuntimeError("worker failure")
        data = json.loads(worker.path.read_text())
        self.assertEqual(data["state"], "failed")
        self.assertLessEqual(data["tradesAt"], data["heartbeat"])

    def test_output_failure_does_not_stop_processing(self):
        service = Telemetry("producer")
        with patch("pathlib.Path.replace", side_effect=OSError), self.assertLogs(level="WARNING"):
            service.publish()
        service.count("frames")
        service.publish()
        self.assertEqual(json.loads(service.path.read_text())["frames"], 1)
