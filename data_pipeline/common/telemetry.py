"""Best-effort process observations. No network or disk I/O on market callbacks."""

import json
import logging
import os
import threading
import time
from pathlib import Path


def now_ms() -> int:
    return time.time_ns() // 1_000_000


class Telemetry:
    def __init__(self, service: str):
        directory = os.getenv("PIPELINE_TELEMETRY_DIR")
        self.path = Path(directory) / f"{service}.json" if directory else None
        self.fields = {"startedAt": now_ms(), "state": "starting"}
        self.lock = threading.RLock()
        self.stop = threading.Event()
        self.error = False

    def update(self, **fields):
        with self.lock:
            self.fields.update(fields)

    def count(self, key: str):
        with self.lock:
            self.fields[key] = self.fields.get(key, 0) + 1
            self.fields[key + "At"] = now_ms()

    def publish(self):
        if not self.path:
            return
        with self.lock:
            snapshot = {**self.fields, "heartbeat": now_ms()}
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            temp = self.path.with_suffix(".tmp")
            temp.write_text(json.dumps(snapshot), encoding="utf-8")
            temp.replace(self.path)
            self.error = False
        except OSError:
            if not self.error:
                logging.getLogger(__name__).warning("Cannot publish telemetry", exc_info=True)
            self.error = True

    def _run(self):
        while not self.stop.wait(2):
            self.publish()

    def __enter__(self):
        if self.path:
            self.publish()
            self.thread = threading.Thread(target=self._run, daemon=True)
            self.thread.start()
        return self

    def __exit__(self, kind, exc, traceback):
        if not self.path:
            return
        self.stop.set()
        self.thread.join()
        if kind and not (kind is SystemExit and exc.code == 0):
            self.update(state="failed")
        elif self.fields["state"] not in ("completed", "disabled", "dry-run", "failed"):
            self.update(state="stopped")
        self.publish()


producer = Telemetry("producer")
processor = Telemetry("processor")
backfill = Telemetry("backfill")
