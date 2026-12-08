#!/usr/bin/env python3
"""phoneproxy.py: the Heinz UI of the phone as a thin window on another device (e-ink tablet). Standard library only.

The tablet keeps no libraries, no models and no data of its own: this script listens on localhost and passes every request on to the Heinz server
of the phone (pages, saved data, Wikipedia, models). Because the browser sees "localhost", Chrome treats the page as secure and can install it as an app
without a browser bar (an address like http://192.168.x.y:3000 cannot).

Start (Termux on the tablet):   python phoneproxy.py --phone http://192.168.0.146:3000
Needs on the phone: bash start.sh --host 0.0.0.0  and, for the models, "share models with other devices" switched on (hub, Set up).
Other address (hotspot, other Wi-Fi): start again with the new --phone address; nothing else changes.
Port: --port 3000 (default). Open http://localhost:3000 in Chrome, then "Install app".
"""
import argparse
import http.client
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PHONE = {"host": "", "port": 3000}
HOP = {"connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailers", "transfer-encoding", "upgrade", "content-length", "host"}
NOTE = ("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Heinz UI</title>"
        "<body style='font-family:sans-serif;margin:2rem;max-width:34rem'><h2>The phone is not reachable</h2>"
        "<p>Address: %s</p><p>Is the phone in the same network, started with <code>bash start.sh --host 0.0.0.0</code>? "
        "In another network, start this script again with the new --phone address.</p><p><a href='/'>Try again</a></p>")


class Proxy(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"      # the end of the connection ends the answer: streamed answers need no length
    server_version = "HeinzPhoneProxy/1"

    def log_message(self, fmt, *args):
        pass

    def _forward(self):
        path = urlparse(self.path).path
        if path == "/api/engines":
            # the pages must talk to /engine/... of this origin, which the phone forwards to its models
            body = json.dumps({"via": True}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        body = None
        n = int(self.headers.get("Content-Length") or 0)
        if n:
            body = self.rfile.read(n)
        conn = None
        try:
            conn = http.client.HTTPConnection(PHONE["host"], PHONE["port"], timeout=900)
            try:
                conn.putrequest(self.command, self.path, skip_host=True, skip_accept_encoding=True)
                # Host and Origin stay as the browser sent them (localhost): the phone only accepts writes from the page's own origin
                conn.putheader("Host", self.headers.get("Host", "localhost"))
                for k, v in self.headers.items():
                    if k.lower() not in HOP:
                        conn.putheader(k, v)
                if body is not None:
                    conn.putheader("Content-Length", str(len(body)))
                conn.endheaders(body)
                resp = conn.getresponse()
            except OSError:
                page = (NOTE % ("%s:%d" % (PHONE["host"], PHONE["port"]))).encode()
                self.send_response(502)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(page)))
                self.end_headers()
                self.wfile.write(page)
                return
            self.send_response(resp.status)
            for k, v in resp.getheaders():
                if k.lower() not in HOP:
                    self.send_header(k, v)
            self.send_header("Connection", "close")
            self.end_headers()
            self.close_connection = True
            while True:
                chunk = resp.read1(8192)
                if not chunk:
                    break
                self.wfile.write(chunk)
                self.wfile.flush()
        except OSError:
            pass      # the browser went away: closing the connection to the phone stops a running answer
        finally:
            if conn:
                conn.close()

    do_GET = do_POST = do_PUT = do_DELETE = do_HEAD = do_PATCH = _forward


def main():
    ap = argparse.ArgumentParser(description="Heinz UI: thin window on the phone")
    ap.add_argument("--phone", required=True, help="address of the Heinz server on the phone, e.g. http://192.168.0.146:3000")
    ap.add_argument("--port", type=int, default=3000, help="port on this device (default 3000)")
    args = ap.parse_args()
    u = urlparse(args.phone if "://" in args.phone else "http://" + args.phone)
    if not u.hostname:
        sys.exit("Cannot read the --phone address.")
    PHONE["host"], PHONE["port"] = u.hostname, u.port or 80
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", args.port), Proxy)
    except OSError as e:
        sys.exit("Cannot start on port %d: %s\nProbably an old copy is still running. Stop it with: pkill -f phoneproxy.py" % (args.port, e))
    print("Heinz UI of the phone: %s:%d" % (PHONE["host"], PHONE["port"]))
    print("Open in Chrome:        http://localhost:%d/" % args.port)
    print("Stop with Ctrl+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
