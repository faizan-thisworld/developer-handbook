#!/usr/bin/env python3
"""Validate front matter and required sections of every handbook document."""
from __future__ import annotations

import datetime
import sys

from lib import (KICKSTARTS, PROFILES, RELATIONS, ROOT, STATUSES, h2_headings,
                 iter_docs, load_registry, parse_front_matter)

REQUIRED_KEYS = ["title", "slug", "track", "profile", "status", "versions",
                 "last_verified", "reading_time_minutes", "level", "tags", "related"]
BASE_SECTIONS = ["currency", "introduction", "concept map", "core concepts",
                 "quick reference", "best practices and pitfalls",
                 "related topics", "resources", "action items"]


def to_date(value):
    if isinstance(value, datetime.datetime):
        return value.date()
    if isinstance(value, datetime.date):
        return value
    try:
        return datetime.date.fromisoformat(str(value))
    except ValueError:
        return None


def main() -> int:
    registry = load_registry()
    topics = {t["slug"]: t for t in registry["topics"]}
    track_ids = {t["id"] for t in registry["tracks"]}
    errors: list[str] = []
    seen: set[str] = set()

    # Registry sanity
    for topic in registry["topics"]:
        slug = topic["slug"]
        if topic["track"] not in track_ids:
            errors.append(f"topics.yml: {slug}: unknown track {topic['track']}")
        if topic["profile"] not in PROFILES:
            errors.append(f"topics.yml: {slug}: invalid profile {topic['profile']}")
        if topic["kickstart"] not in KICKSTARTS:
            errors.append(f"topics.yml: {slug}: invalid kickstart {topic['kickstart']}")
        if topic["status"] not in STATUSES:
            errors.append(f"topics.yml: {slug}: invalid status {topic['status']}")
        for rel in topic.get("related", []):
            if rel["slug"] not in topics:
                errors.append(f"topics.yml: {slug}: related slug {rel['slug']} not in registry")
            if rel["relation"] not in RELATIONS:
                errors.append(f"topics.yml: {slug}: invalid relation {rel['relation']}")

    # Documents
    for path in iter_docs():
        rel_path = path.relative_to(ROOT)
        fm, body = parse_front_matter(path)
        if fm is None:
            errors.append(f"{rel_path}: missing front matter")
            continue
        for key in REQUIRED_KEYS:
            if key not in fm:
                errors.append(f"{rel_path}: missing front matter key '{key}'")
        slug = fm.get("slug")
        if slug != path.stem:
            errors.append(f"{rel_path}: slug '{slug}' must equal file name '{path.stem}'")
        if slug in seen:
            errors.append(f"{rel_path}: duplicate slug '{slug}'")
        seen.add(slug)
        topic = topics.get(slug)
        if topic is None:
            errors.append(f"{rel_path}: slug '{slug}' not registered in topics.yml")
            continue
        if fm.get("track") != topic["track"] or path.parent.name != topic["track"]:
            errors.append(f"{rel_path}: track must be '{topic['track']}' and located in docs/{topic['track']}/")
        if fm.get("profile") != topic["profile"]:
            errors.append(f"{rel_path}: profile must match registry ('{topic['profile']}')")
        if fm.get("status") not in STATUSES or fm.get("status") == "planned":
            errors.append(f"{rel_path}: status must be draft, review or published")
        verified = to_date(fm.get("last_verified"))
        if verified is None:
            errors.append(f"{rel_path}: last_verified must be an ISO date (YYYY-MM-DD)")
        elif verified > datetime.date.today():
            errors.append(f"{rel_path}: last_verified is in the future")
        minutes = fm.get("reading_time_minutes")
        if not isinstance(minutes, int) or not 5 <= minutes <= 60:
            errors.append(f"{rel_path}: reading_time_minutes must be an integer between 5 and 60")
        if not fm.get("versions"):
            errors.append(f"{rel_path}: versions must list at least one entry")
        for rel in fm.get("related") or []:
            if rel.get("slug") not in topics:
                errors.append(f"{rel_path}: related slug '{rel.get('slug')}' not in registry")
            if rel.get("relation") not in RELATIONS:
                errors.append(f"{rel_path}: invalid relation '{rel.get('relation')}'")

        required = list(BASE_SECTIONS)
        if topic["profile"] != "practice":
            required.append("when to use and when not to use")
        if topic["kickstart"] == "project":
            required.append("hello world+")
        elif topic["kickstart"] == "worked-example":
            required.append("worked example")
        headings = h2_headings(body)
        for section in required:
            if not any(h.startswith(section) for h in headings):
                errors.append(f"{rel_path}: missing section '## {section.title()}'")

    if errors:
        print("Validation failed:")
        for error in errors:
            print(f"  - {error}")
        return 1
    print(f"OK: registry valid, {len(seen)} document(s) validated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
