#!/usr/bin/env python3
"""
Local server for Hành Trình Công Lý (Game PLDC).
Serves static files and provides Vietnamese Text-to-Speech via /api/tts.
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(BASE_DIR, ".tts_cache")
os.makedirs(CACHE_DIR, exist_ok=True)


def has_espeak() -> bool:
    return shutil.which("espeak-ng") is not None


def fetch_google_tts(text: str) -> bytes:
    params = urllib.parse.urlencode({
        "ie": "UTF-8",
        "tl": "vi",
        "client": "tw-ob",
        "q": text,
    })
    url = f"https://translate.google.com/translate_tts?{params}"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
            ),
            "Referer": "https://translate.google.com/",
        },
    )
    last_err = None
    for _ in range(2):
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = resp.read()
                if not data or len(data) < 200:
                    raise ValueError("Empty audio from Google TTS")
                return data
        except Exception as exc:
            last_err = exc
    raise last_err


def synth_espeak(text: str) -> bytes:
    if not has_espeak():
        raise RuntimeError("espeak-ng is not installed")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        subprocess.run(
            ["espeak-ng", "-v", "vi", "-s", "155", "-w", tmp_path, "--", text],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with open(tmp_path, "rb") as f:
            return f.read()
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


class GameHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        # Quiet static logs except errors
        pass

    def send_json(self, payload: dict, status: int = 200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/tts/status":
            self.send_json({
                "ok": True,
                "google": True,
                "espeak": has_espeak(),
            })
            return

        if parsed.path == "/api/tts":
            qs = urllib.parse.parse_qs(parsed.query)
            text = (qs.get("text", [""])[0] or "").strip()
            engine = (qs.get("engine", ["auto"])[0] or "auto").strip().lower()
            if not text:
                self.send_json({"ok": False, "error": "Missing text"}, status=400)
                return
            if len(text) > 500:
                text = text[:500]

            if engine not in ("auto", "google", "espeak"):
                engine = "auto"

            try:
                audio_bytes, mime = self._get_or_synth(text, engine)
                self.send_response(200)
                self.send_header("Content-Type", mime)
                self.send_header("Content-Length", str(len(audio_bytes)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                self.wfile.write(audio_bytes)
            except Exception as exc:
                self.send_json({"ok": False, "error": str(exc)}, status=500)
            return

        super().do_GET()

    @staticmethod
    def _get_or_synth(text: str, engine: str):
        key = hashlib.sha1(f"{engine}:{text}".encode("utf-8")).hexdigest()
        mp3_path = os.path.join(CACHE_DIR, f"{key}.mp3")
        wav_path = os.path.join(CACHE_DIR, f"{key}.wav")

        if os.path.exists(mp3_path) and os.path.getsize(mp3_path) >= 200:
            with open(mp3_path, "rb") as f:
                return f.read(), "audio/mpeg"
        if os.path.exists(wav_path) and os.path.getsize(wav_path) >= 200:
            with open(wav_path, "rb") as f:
                return f.read(), "audio/wav"

        if engine in ("auto", "google"):
            try:
                data = fetch_google_tts(text)
                with open(mp3_path, "wb") as f:
                    f.write(data)
                return data, "audio/mpeg"
            except Exception:
                if engine == "google":
                    raise

        data = synth_espeak(text)
        with open(wav_path, "wb") as f:
            f.write(data)
        return data, "audio/wav"


def main():
    parser = argparse.ArgumentParser(description="Hành Trình Công Lý Game Server")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()

    handler = partial(GameHandler, directory=BASE_DIR)
    server = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"Hành Trình Công Lý đang chạy tại: http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
