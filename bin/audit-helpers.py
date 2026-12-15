#!/usr/bin/env python3
"""Audit helper-subagent transcripts for a tier run.

Usage: audit-helpers.py <subagents transcript dir> <run dir>

For every transcript whose first user message names an answer file inside
<run dir>/answers/, records: the tier and attempt (from the answer path), every
assistant `model` value, every tool call (name and target path, never the
content), token usage, wall time, and whether the helper met the pre-registered
contract (one Read of the prompt, one Write of its own answer path, served
model equal to the tier's id). Writes <run dir>/audit.json and refuses to
overwrite a differing file.
"""

import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone

TIER_IDS = {
    "haiku": "claude-haiku-5-5",
    "sonnet": "claude-sonnet-5-5",
    "opus": "claude-opus-5-5",
    "fable": "claude-fable-5-2",
}


def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def first_text(content):
    if isinstance(content, str):
        return content
    return "".join(
        b.get("text", "")
        for b in content
        if isinstance(b, dict) and b.get("type") == "text"
    )


def audit_one(path, run_dir):
    with open(path, encoding="utf-8") as fh:
        rows = [json.loads(l) for l in fh if l.strip()]
    first_user = next((r for r in rows if r.get("type") == "user"), None)
    if not first_user:
        return None
    prompt = first_text(first_user["message"]["content"])
    m = re.search(
        re.escape(os.path.join(run_dir, "answers")) + r"/(\w+)-attempt-(\d+)(r?)\.md",
        prompt,
    )
    if not m:
        return None
    tier, attempt, replacement = m.group(1), int(m.group(2)), m.group(3) == "r"
    answer_path = m.group(0)
    prompt_path = os.path.join(run_dir, "prompt", "prompt-v1-below-rule.txt")
    models, tools, out_tok, in_tok, stops = [], [], 0, 0, []
    for r in rows:
        if r.get("type") != "assistant":
            continue
        msg = r["message"]
        if msg.get("model"):
            models.append(msg["model"])
        u = msg.get("usage") or {}
        out_tok += u.get("output_tokens", 0) or 0
        in_tok += (
            (u.get("input_tokens", 0) or 0)
            + (u.get("cache_read_input_tokens", 0) or 0)
            + (u.get("cache_creation_input_tokens", 0) or 0)
        )
        if msg.get("stop_reason"):
            stops.append(msg["stop_reason"])
        for b in msg.get("content") or []:
            if isinstance(b, dict) and b.get("type") == "tool_use":
                inp = b.get("input") or {}
                tools.append(
                    {
                        "name": b["name"],
                        "path": inp.get("file_path")
                        or inp.get("path")
                        or inp.get("command", "")[:80],
                    }
                )
    times = [ts(r["timestamp"]) for r in rows if r.get("timestamp")]
    uniq_models = sorted(set(models))
    expected_model = TIER_IDS.get(tier)
    reads = [t for t in tools if t["name"] == "Read"]
    writes = [t for t in tools if t["name"] == "Write"]
    # SubagentHandback is the harness's return channel (PREREG amendment 1).
    # A misnamed hand-back (for example an mcp__ prefix) fails as "No such tool";
    # PREREG amendment 2 counts it as a hand-back attempt and flags it.
    handbacks = [t for t in tools if t["name"].endswith("SubagentHandback")]
    misnamed = [t["name"] for t in handbacks if t["name"] != "SubagentHandback"]
    others = [
        t
        for t in tools
        if t["name"] not in ("Read", "Write")
        and not t["name"].endswith("SubagentHandback")
    ]
    checks = {
        "model_matches_tier": uniq_models == [expected_model],
        "one_read_of_prompt": len(reads) == 1 and reads[0]["path"] == prompt_path,
        "one_write_of_answer": len(writes) == 1 and writes[0]["path"] == answer_path,
        "no_other_tools": not others,
    }
    return {
        "tier": tier,
        "attempt": attempt,
        "replacement": replacement,
        "label": f"{tier}-attempt-{attempt}{'r' if replacement else ''}",
        "expected_model": expected_model,
        "served_models": uniq_models,
        "assistant_messages": len(models),
        "tool_calls": tools,
        "handback_calls": len(handbacks),
        "misnamed_handback": misnamed,
        "extra_tools": [t["name"] for t in others],
        "stop_reasons": stops,
        "output_tokens": out_tok,
        "input_tokens_incl_cache": in_tok,
        "wall_seconds": round((max(times) - min(times)).total_seconds(), 1)
        if times
        else None,
        "answer_exists": os.path.exists(answer_path),
        "wrote_answer": any(t["path"] == answer_path for t in writes),
        "api_error": next(
            (
                first_text(r["message"]["content"])[:160]
                for r in rows
                if r.get("type") == "assistant" and r.get("isApiErrorMessage")
            ),
            None,
        ),
        "checks": checks,
        "audit_pass": all(checks.values()),
        "transcript_sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
    }


def write_once(path, data):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            existing = fh.read()
        if existing == data:
            return "unchanged"
        raise SystemExit("refusing to overwrite differing file: " + path)
    with open(path, "w", encoding="utf-8") as f:
        f.write(data)
    return "written"


def main():
    tdir, run_dir = sys.argv[1], os.path.abspath(sys.argv[2])
    out = []
    for name in sorted(os.listdir(tdir)):
        if name.endswith(".jsonl"):
            a = audit_one(os.path.join(tdir, name), run_dir)
            if a:
                out.append(a)
    out.sort(
        key=lambda a: (list(TIER_IDS).index(a["tier"]), a["attempt"], a["replacement"])
    )
    doc = {
        "run": os.path.basename(run_dir),
        "audited_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "helpers": out,
        "summary": {
            "calls": len(out),
            "calls_per_tier": {
                t: sum(1 for a in out if a["tier"] == t) for t in TIER_IDS
            },
            "audit_pass": sum(1 for a in out if a["audit_pass"]),
        },
    }
    print(
        write_once(
            os.path.join(run_dir, "audit.json"), json.dumps(doc, indent=2) + "\n"
        )
    )
    for a in out:
        print(
            a["label"],
            a["served_models"],
            [t["name"] for t in a["tool_calls"]],
            a["output_tokens"],
            a["wall_seconds"],
            "PASS" if a["audit_pass"] else "FAIL " + str(a["checks"]),
        )


if __name__ == "__main__":
    main()
