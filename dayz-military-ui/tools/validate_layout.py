#!/usr/bin/env python3
"""Basic structural checks for DayZ layout text files; not a game parser."""

from __future__ import annotations

import argparse
import re
from pathlib import Path


WIDGET_RE = re.compile(r"\b[A-Za-z][A-Za-z0-9_]*WidgetClass\s+([A-Za-z_][A-Za-z0-9_]*)")


def mask_comments_and_strings(source: str) -> str:
    result = list(source)
    index = 0
    state = "code"
    while index < len(source):
        char = source[index]
        next_char = source[index + 1] if index + 1 < len(source) else ""
        if state == "code":
            if char == "/" and next_char == "/":
                result[index] = result[index + 1] = " "
                index += 2
                state = "line"
                continue
            if char == "/" and next_char == "*":
                result[index] = result[index + 1] = " "
                index += 2
                state = "block"
                continue
            if char == '"':
                result[index] = " "
                state = "string"
        elif state == "line":
            if char == "\n":
                state = "code"
            else:
                result[index] = " "
        elif state == "block":
            if char == "*" and next_char == "/":
                result[index] = result[index + 1] = " "
                index += 2
                state = "code"
                continue
            if char != "\n":
                result[index] = " "
        elif state == "string":
            if char == "\\" and index + 1 < len(source):
                result[index] = result[index + 1] = " "
                index += 2
                continue
            if char == '"':
                result[index] = " "
                state = "code"
            elif char != "\n":
                result[index] = " "
        index += 1
    return "".join(result)


def validate(path: Path) -> list[str]:
    source = path.read_text(encoding="utf-8-sig")
    masked = mask_comments_and_strings(source)
    errors: list[str] = []
    if masked.count("{") != masked.count("}"):
        errors.append(f"unbalanced braces: {masked.count('{')} opening, {masked.count('}')} closing")

    names: dict[str, int] = {}
    for match in WIDGET_RE.finditer(masked):
        name = match.group(1)
        line = masked.count("\n", 0, match.start()) + 1
        if name in names:
            errors.append(f"duplicate widget name {name!r}: lines {names[name]} and {line}")
        else:
            names[name] = line
    if not names:
        errors.append("no WidgetClass declarations found")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path)
    args = parser.parse_args()
    failed = False
    for path in args.paths:
        errors = validate(path)
        if errors:
            failed = True
            print(f"FAIL {path}")
            for error in errors:
                print(f"  {error}")
        else:
            print(f"OK {path}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
