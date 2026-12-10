"""Shared helpers for the handbook tooling."""
from __future__ import annotations

import pathlib
import re

import yaml

ROOT = pathlib.Path(__file__).resolve().parent.parent
RELATIONS = {"depends-on", "part-of", "alternative-to", "used-with", "extends"}
SYMMETRIC = {"alternative-to", "used-with"}
STATUSES = {"planned", "draft", "review", "published"}
PROFILES = {"tool", "language", "framework", "theory", "practice"}
KICKSTARTS = {"project", "worked-example", "none"}
FRONT_MATTER = re.compile(r"\A---\n(.*?)\n---\n", re.S)
FENCE = re.compile(r"^```.*?^```", re.S | re.M)


def load_registry() -> dict:
    with open(ROOT / "topics.yml", encoding="utf-8") as handle:
        return yaml.safe_load(handle)


def parse_front_matter(path: pathlib.Path):
    """Return (front_matter_dict_or_None, body_text)."""
    text = path.read_text(encoding="utf-8")
    match = FRONT_MATTER.match(text)
    if not match:
        return None, text
    return yaml.safe_load(match.group(1)) or {}, text[match.end():]


def iter_docs():
    """Yield every handbook document (skips templates and README files)."""
    for path in sorted((ROOT / "docs").rglob("*.md")):
        if path.name.startswith("_") or path.name.lower() == "readme.md":
            continue
        yield path


def h2_headings(body: str) -> list[str]:
    """Lower-cased level-2 headings, ignoring fenced code blocks."""
    stripped = FENCE.sub("", body)
    return [m.group(1).strip().lower() for m in re.finditer(r"^## (.+)$", stripped, re.M)]
