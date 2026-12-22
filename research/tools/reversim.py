#!/usr/bin/env python3
"""Query the Reversim podcast MCP server (https://mcp.reversim.com/mcp).

Read-only, no key. Streamable HTTP JSON-RPC; the server answers plain JSON
and does not hand out a session id, so every call is a fresh POST.

    reversim.py episodes "code review" [--limit N]
    reversim.py transcripts "פול ריקווסט" [--episode 522] [--limit N]
    reversim.py episode 522
    reversim.py transcript 522 [--from S] [--to S]
    reversim.py recent [--limit N]
    reversim.py topics
    reversim.py topic ai
    reversim.py guest "Shmulik"
    reversim.py links "kubernetes" [--kind github-repo]
    reversim.py predictions [--status came_true]
"""
import argparse
import json
import subprocess
import sys

URL = "https://mcp.reversim.com/mcp"
TOOLS = {
    "episodes": "search_episodes", "transcripts": "search_transcripts",
    "episode": "get_episode", "transcript": "get_transcript",
    "recent": "list_recent_episodes", "topics": "list_topics", "topic": "get_topic",
    "guest": "get_guest", "links": "search_links", "predictions": "get_predictions",
}


def call(tool, args):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                       "params": {"name": tool, "arguments": args}}).encode()
    # curl, not urllib: the python3 on this machine is built without TLS.
    raw = subprocess.run(
        ["curl", "-sS", "--max-time", "60", "-X", "POST", URL,
         "-H", "Content-Type: application/json",
         "-H", "Accept: application/json, text/event-stream",
         "--data-binary", "@-"],
        input=body, capture_output=True, check=True).stdout.decode("utf-8")
    if raw.lstrip().startswith("event:"):  # SSE framing
        raw = "".join(l[5:].lstrip() for l in raw.splitlines() if l.startswith("data:"))
    msg = json.loads(raw)
    if "error" in msg:
        sys.exit("MCP error: " + json.dumps(msg["error"], ensure_ascii=False))
    out = []
    for part in msg["result"].get("content", []):
        out.append(part.get("text", "") if part.get("type") == "text" else json.dumps(part))
    return "\n".join(out)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("cmd", choices=sorted(TOOLS))
    p.add_argument("arg", nargs="?", default="")
    p.add_argument("--limit", type=int)
    p.add_argument("--episode")
    p.add_argument("--from", dest="from_s", type=int)
    p.add_argument("--to", dest="to_s", type=int)
    p.add_argument("--kind")
    p.add_argument("--status")
    a = p.parse_args()
    args = {}
    if a.cmd in ("episodes", "transcripts"):
        args["query"] = a.arg
        if a.limit: args["limit"] = a.limit
        if a.episode: args["episode"] = a.episode
    elif a.cmd == "episode":
        args["episode"] = a.arg
    elif a.cmd == "transcript":
        args["episode"] = a.arg
        if a.from_s is not None: args["from_seconds"] = a.from_s
        if a.to_s is not None: args["to_seconds"] = a.to_s
    elif a.cmd == "recent":
        if a.limit: args["limit"] = a.limit
    elif a.cmd == "topic":
        args["topic"] = a.arg
    elif a.cmd == "guest":
        args["name"] = a.arg
    elif a.cmd == "links":
        args["query"] = a.arg
        if a.kind: args["kind"] = a.kind
        if a.limit: args["limit"] = a.limit
    elif a.cmd == "predictions":
        if a.status: args["status"] = a.status
    print(call(TOOLS[a.cmd], args))


if __name__ == "__main__":
    main()
