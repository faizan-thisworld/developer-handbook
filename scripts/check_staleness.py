#!/usr/bin/env python3
"""Report documents whose last_verified date is older than a threshold.

Usage: python scripts/check_staleness.py [--days 180] [--output stale.md]
Writes the report file only when at least one document is stale.
"""
from __future__ import annotations

import argparse
import datetime

from lib import ROOT, iter_docs, parse_front_matter


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=int, default=180)
    parser.add_argument("--output", default=None)
    args = parser.parse_args()

    today = datetime.date.today()
    stale = []
    for path in iter_docs():
        fm, _ = parse_front_matter(path)
        if not fm or fm.get("status") == "planned":
            continue
        verified = fm.get("last_verified")
        if isinstance(verified, datetime.datetime):
            verified = verified.date()
        elif not isinstance(verified, datetime.date):
            try:
                verified = datetime.date.fromisoformat(str(verified))
            except ValueError:
                verified = datetime.date.min
        age = (today - verified).days
        if age > args.days:
            stale.append((path.relative_to(ROOT).as_posix(), fm.get("title", path.stem), verified, age))

    if not stale:
        print("No stale documents.")
        return 0
    lines = [f"The following documents were last verified more than {args.days} days ago.",
             "Re-check versions and links against the official sources, then update `last_verified`.", ""]
    lines += [f"- [ ] `{p}` ({title}): last verified {v} ({age} days ago)" for p, title, v, age in stale]
    report = "\n".join(lines) + "\n"
    print(report)
    if args.output:
        (ROOT / args.output).write_text(report, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
