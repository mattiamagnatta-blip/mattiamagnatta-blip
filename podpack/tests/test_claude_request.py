"""Runs the writing step against a stand-in server on this computer. No real call is made."""
import copy
import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from app import store, write
from test_core import CLIENT, draft, episode


@pytest.fixture
def claude(monkeypatch):
    seen, replies = [], []

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            seen.append((dict(self.headers), json.loads(self.rfile.read(int(self.headers["Content-Length"])))))
            text, stop = replies.pop(0)
            usage = {"input_tokens": 1000, "output_tokens": 1}
            events = [
                {"type": "message_start", "message": {"id": "msg_1", "type": "message", "role": "assistant",
                 "model": "claude-opus-5-6", "content": [], "stop_reason": None, "stop_sequence": None, "usage": usage}},
                {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}},
                {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": text}},
                {"type": "content_block_stop", "index": 0},
                {"type": "message_delta", "delta": {"stop_reason": stop, "stop_sequence": None},
                 "usage": {"output_tokens": 500}},
                {"type": "message_stop"}]
            self.send_response(200)
            self.send_header("content-type", "text/event-stream")
            self.end_headers()
            for e in events:
                self.wfile.write(f"event: {e['type']}\ndata: {json.dumps(e)}\n\n".encode())

        def log_message(self, *a):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    monkeypatch.setenv("ANTHROPIC_BASE_URL", f"http://127.0.0.1:{server.server_port}")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "stand-in")
    monkeypatch.setenv("NO_PROXY", "127.0.0.1")
    yield seen, replies
    server.shutdown()


def good():
    d = draft(clips=[{"start_line": 1, "end_line": 3, "title": "t", "why": "w"}])
    return d


def test_one_pass_when_everything_checks_out(claude, monkeypatch):
    seen, replies = claude
    monkeypatch.setattr(write, "clip_target", lambda ep, c: 1)
    replies.append((json.dumps(good()), "end_turn"))
    spent = []
    pack, clips = write.run(episode(), CLIENT, spent.append)
    headers, body = seen[0]
    assert len(seen) == 1 and len(clips) == 1 and pack["show_notes"] == "“I quit” (0:00)"
    assert body["model"] == "claude-opus-5-6" and body["output_config"]["format"]["type"] == "json_schema"
    assert "L1 [0:00] I quit on a Tuesday." in body["messages"][0]["content"]
    assert spent == [pytest.approx((1000 * 4 + 500 * 20) / 1e6)]


def test_made_up_quote_gets_one_correction(claude, monkeypatch):
    seen, replies = claude
    monkeypatch.setattr(write, "clip_target", lambda ep, c: 1)
    bad = copy.deepcopy(good()) | {"linkedin": "She said “never quit.”"}
    replies += [(json.dumps(bad), "end_turn"), (json.dumps(good()), "end_turn")]
    spent = []
    pack, _ = write.run(episode(), CLIENT, spent.append)
    assert len(seen) == 2 and len(spent) == 2 and pack["linkedin"] == "l"
    assert "never quit" in seen[1][1]["messages"][-1]["content"]


def test_unusable_reply_is_explained(claude):
    _, replies = claude
    replies.append(("{", "max_tokens"))
    with pytest.raises(store.UserError, match="cut off"):
        write.run(episode(), CLIENT)


def test_no_key_is_explained(monkeypatch, tmp_path):
    for k in ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_PROFILE"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("HOME", str(tmp_path))
    with pytest.raises(store.UserError, match="Connect Claude"):
        write.run(episode(), CLIENT)
    assert write.estimate(episode(), CLIENT, count=True)["low"] > 0
