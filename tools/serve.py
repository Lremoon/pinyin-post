"""Serve only the published course files, including byte ranges for lessons."""
import argparse
from functools import lru_cache
import gzip
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import socket
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "index.html"
PUBLIC = {"index.html": "text/html; charset=utf-8", "offline.html": "text/html; charset=utf-8",
          "sw.js": "text/javascript; charset=utf-8",
          "docs/pinyin-handbook.pdf": "application/pdf", "docs/pinyin-cards.pdf": "application/pdf"}


@lru_cache(maxsize=4)
def compressed(path, modified):
    return gzip.compress(path.read_bytes(), compresslevel=6, mtime=0)


class CourseHandler(BaseHTTPRequestHandler):
    def send_page(self, with_body):
        name = urlsplit(self.path).path.lstrip("/") or "index.html"
        packed = re.fullmatch(r"assets/media/\d{2,3}-\d{2,3}\.zip", name)
        mime = "application/zip" if packed else PUBLIC.get(name)
        path = ROOT / name
        if not mime or not path.is_file():
            self.send_error(404)
            return
        info = path.stat()
        zipped = mime.startswith("text/") and "gzip" in self.headers.get("Accept-Encoding", "")
        body = compressed(path, info.st_mtime_ns) if zipped else None
        size = len(body) if zipped else info.st_size
        start, end = 0, size
        partial = packed and self.headers.get("Range")
        if partial:
            match = re.fullmatch(r"bytes=(\d+)-(\d*)", partial)
            if match:
                start = int(match[1])
                end = min(size, int(match[2])+1) if match[2] else size
            if not match or start >= end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
        tag = f'"{info.st_mtime_ns:x}-{size:x}"'
        if not partial and self.headers.get("If-None-Match") == tag:
            self.send_response(304)
            self.end_headers()
            return
        self.send_response(206 if partial else 200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(end-start))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("ETag", tag)
        if packed:
            self.send_header("Accept-Ranges", "bytes")
        if partial:
            self.send_header("Content-Range", f"bytes {start}-{end-1}/{size}")
        if mime.startswith("text/"):
            self.send_header("Vary", "Accept-Encoding")
        if zipped:
            self.send_header("Content-Encoding", "gzip")
        self.end_headers()
        if with_body:
            try:
                if body is not None:
                    self.wfile.write(body)
                else:
                    with path.open("rb") as source:
                        source.seek(start)
                        self.wfile.write(source.read(end-start))
            except (BrokenPipeError, ConnectionResetError):
                pass  # A card was closed before the response finished.

    def do_GET(self):
        self.send_page(with_body=True)

    def do_HEAD(self):
        self.send_page(with_body=False)


def main():
    parser = argparse.ArgumentParser(description="打开拼音邮局亲子课程")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--lan", action="store_true", help="允许家庭局域网设备访问")
    args = parser.parse_args()
    if not PAGE.is_file():
        parser.exit(1, "请先执行 python3 tools/build.py，生成课程页面。\n")
    try:
        server = ThreadingHTTPServer(("0.0.0.0" if args.lan else "127.0.0.1", args.port), CourseHandler)
    except OSError as exc:
        parser.exit(1, f"服务器未启动：{exc}。可用 --port 8001 换一个端口。\n")
    with server:
        port = server.server_port
        print(f"本机打开 http://localhost:{port} ；按 Control-C 停止。", flush=True)
        if args.lan:
            name = socket.gethostname().split(".")[0]
            print(f"同一 Wi-Fi 下可尝试 http://{name}.local:{port} ，或用 Mac 的局域网 IPv4 地址加端口 {port}。", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

