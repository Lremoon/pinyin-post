"""Serve only the standalone course page. Run with --lan to share over Wi-Fi."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
from urllib.parse import urlsplit

PAGE = Path(__file__).resolve().parents[1] / "index.html"


class CourseHandler(BaseHTTPRequestHandler):
    def send_page(self, with_body):
        if urlsplit(self.path).path not in ("/", "/index.html"):
            self.send_error(404)
            return
        contents = PAGE.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(contents)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if with_body:
            self.wfile.write(contents)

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

