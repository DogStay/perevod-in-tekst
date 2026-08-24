#!/usr/bin/env python3
"""Conservative static audit for DayZ Enforce Script source trees."""

from __future__ import annotations

import argparse
import pathlib
import re


CLASS_RE = re.compile(r"\bclass\s+(\w+)\s*(?:(extends|:)\s*(\w+))?")
JSON_RE = re.compile(r"\bJsonFileLoader\s*<\s*(\w+)\s*>")
HIGH_PARAM_RE = re.compile(r"\bParam(?:[6-9]|[1-9]\d+)\s*<")
REST_OPTION_RE = re.compile(r"\bERESTOPTION_[A-Z0-9_]+\b")
FOR_DECREMENT_RE = re.compile(r"\bfor\s*\([^;]*;[^;]*;[^)]*--[^)]*\)")
HANDLER_RE = re.compile(r"\.SetHandler\s*\(\s*this\s*\)")
FUNCTION_RE = re.compile(
    r"(?m)^[ \t]*(?:(?:override|static|protected|private|proto|native|sealed)\s+)*"
    r"([A-Za-z_]\w*(?:\s*<[^;{}()]+>)?)\s+([A-Za-z_]\w*)\s*"
    r"\(([^;{}]*)\)\s*\{"
)


def mask_comments_and_strings(source: str) -> str:
    """Preserve line numbers/braces while hiding comments and string contents."""
    out = list(source)
    i = 0
    state = "code"
    quote = ""
    while i < len(source):
        c = source[i]
        n = source[i + 1] if i + 1 < len(source) else ""
        if state == "code":
            if c == "/" and n == "/":
                out[i] = out[i + 1] = " "
                i += 2
                state = "line_comment"
                continue
            if c == "/" and n == "*":
                out[i] = out[i + 1] = " "
                i += 2
                state = "block_comment"
                continue
            if c in ('"', "'"):
                quote = c
                out[i] = " "
                i += 1
                state = "string"
                continue
        elif state == "line_comment":
            if c == "\n":
                state = "code"
            else:
                out[i] = " "
        elif state == "block_comment":
            if c == "*" and n == "/":
                out[i] = out[i + 1] = " "
                i += 2
                state = "code"
                continue
            if c != "\n":
                out[i] = " "
        elif state == "string":
            if c == "\\" and i + 1 < len(source):
                out[i] = out[i + 1] = " "
                i += 2
                continue
            if c == quote:
                out[i] = " "
                state = "code"
            elif c != "\n":
                out[i] = " "
        i += 1
    return "".join(out)


def matching_brace(source: str, opening: int) -> int:
    depth = 0
    for pos in range(opening, len(source)):
        if source[pos] == "{":
            depth += 1
        elif source[pos] == "}":
            depth -= 1
            if depth == 0:
                return pos
    return -1


def line_number(source: str, pos: int) -> int:
    return source.count("\n", 0, pos) + 1


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("roots", nargs="+", type=pathlib.Path)
    args = parser.parse_args()

    files: list[pathlib.Path] = []
    for root in args.roots:
        files.extend(p for p in root.rglob("*.c") if ".bak" not in p.name)

    inherited: dict[str, tuple[pathlib.Path, int, str]] = {}
    loaders: dict[str, list[tuple[pathlib.Path, int]]] = {}
    nonvoid_without_return: list[tuple[pathlib.Path, int, str, str]] = []
    unbalanced: list[pathlib.Path] = []
    world_json_loaders: list[tuple[pathlib.Path, int]] = []
    high_params: list[tuple[pathlib.Path, int]] = []
    rest_options: list[tuple[pathlib.Path, int]] = []
    duplicate_methods: list[tuple[pathlib.Path, int, str, str]] = []
    json_uses: list[tuple[str, pathlib.Path, int]] = []
    class_locations: dict[str, list[pathlib.Path]] = {}
    compact_mission_nonvoid: list[tuple[pathlib.Path, int, str, str]] = []
    vpp_submenus_without_handler: list[pathlib.Path] = []
    for_decrements: list[tuple[pathlib.Path, int]] = []

    for path in sorted(set(files)):
        original = path.read_text(encoding="utf-8-sig")
        source = mask_comments_and_strings(original)

        if "extends AdminHudSubMenu" in source and not HANDLER_RE.search(source):
            vpp_submenus_without_handler.append(path)

        if source.count("{") != source.count("}") or source.count("(") != source.count(")"):
            unbalanced.append(path)

        for match in CLASS_RE.finditer(source):
            class_locations.setdefault(match.group(1), []).append(path)
            if match.group(2):
                inherited[match.group(1)] = (path, line_number(source, match.start()), match.group(3))

            class_opening = source.find("{", match.end())
            if class_opening < 0:
                continue
            class_closing = matching_brace(source, class_opening)
            if class_closing < 0:
                continue
            class_body = source[class_opening + 1 : class_closing]
            signatures: set[tuple[str, str]] = set()
            for method in FUNCTION_RE.finditer(class_body):
                if method.group(1).strip() in {"if", "else", "for", "while", "switch", "catch"}:
                    continue
                signature = (method.group(2), re.sub(r"\s+", "", method.group(3)))
                if signature in signatures:
                    duplicate_methods.append(
                        (
                            path,
                            line_number(source, class_opening + 1 + method.start()),
                            match.group(1),
                            method.group(2),
                        )
                    )
                signatures.add(signature)

        for match in JSON_RE.finditer(source):
            loaders.setdefault(match.group(1), []).append((path, line_number(source, match.start())))
            json_uses.append((match.group(1), path, line_number(source, match.start())))
            if "3_Game" not in path.parts:
                world_json_loaders.append((path, line_number(source, match.start())))

        for match in HIGH_PARAM_RE.finditer(source):
            high_params.append((path, line_number(source, match.start())))

        for match in REST_OPTION_RE.finditer(source):
            rest_options.append((path, line_number(source, match.start())))

        for match in FOR_DECREMENT_RE.finditer(source):
            for_decrements.append((path, line_number(source, match.start())))

        for match in FUNCTION_RE.finditer(source):
            return_type, name = match.group(1).strip(), match.group(2)
            if return_type in {"void", "if", "else", "for", "while", "switch", "catch"}:
                continue
            opening = source.find("{", match.start(), match.end())
            closing = matching_brace(source, opening)
            if closing < 0:
                continue
            body = source[opening + 1 : closing]
            if "5_Mission" in path.parts:
                if line_number(source, opening) == line_number(source, closing):
                    compact_mission_nonvoid.append(
                        (path, line_number(source, match.start()), return_type, name)
                    )
            if not re.search(r"\breturn\b", body):
                nonvoid_without_return.append(
                    (path, line_number(source, match.start()), return_type, name)
                )

    inherited_json = sorted(set(loaders).intersection(inherited))
    later_only_json: list[tuple[str, pathlib.Path, int]] = []
    for type_name, use_path, use_line in json_uses:
        locations = class_locations.get(type_name, [])
        if "3_Game" not in use_path.parts or not locations:
            continue
        if not any("3_Game" in location.parts for location in locations):
            later_only_json.append((type_name, use_path, use_line))

    print(f"C files: {len(set(files))}")
    print(f"JsonFileLoader types: {len(loaders)}")
    print(f"Inherited JsonFileLoader types: {len(inherited_json)}")
    for name in inherited_json:
        class_path, class_line, base = inherited[name]
        print(f"  {name} extends {base}: {class_path}:{class_line}")
        for use_path, use_line in loaders[name]:
            print(f"    used: {use_path}:{use_line}")

    print(f"Non-void functions without an explicit return: {len(nonvoid_without_return)}")
    for path, line, return_type, name in nonvoid_without_return:
        print(f"  {path}:{line}: {return_type} {name}")

    print(f"Files with unbalanced braces/parentheses: {len(unbalanced)}")
    for path in unbalanced:
        print(f"  {path}")

    print(f"JsonFileLoader calls outside 3_Game: {len(world_json_loaders)}")
    for path, line in world_json_loaders:
        print(f"  {path}:{line}")

    print(f"Param6+ generic packets: {len(high_params)}")
    for path, line in high_params:
        print(f"  {path}:{line}")

    print(f"ERESTOPTION references: {len(rest_options)}")
    for path, line in rest_options:
        print(f"  {path}:{line}")

    print(f"Duplicate method signatures in one class: {len(duplicate_methods)}")
    for path, line, class_name, method_name in duplicate_methods:
        print(f"  {path}:{line}: {class_name}.{method_name}")

    print(f"3_Game JsonFileLoader types declared only in later modules: {len(later_only_json)}")
    for type_name, path, line in later_only_json:
        print(f"  {path}:{line}: {type_name}")

    print(f"Compact non-void functions in 5_Mission: {len(compact_mission_nonvoid)}")
    for path, line, return_type, name in compact_mission_nonvoid:
        print(f"  {path}:{line}: {return_type} {name}")

    print(f"VPP submenus without a root event handler: {len(vpp_submenus_without_handler)}")
    for path in vpp_submenus_without_handler:
        print(f"  {path}")

    print(f"Postfix decrement in for clauses: {len(for_decrements)}")
    for path, line in for_decrements:
        print(f"  {path}:{line}")

    failures = inherited_json or nonvoid_without_return or unbalanced
    failures = failures or world_json_loaders or high_params or rest_options
    failures = failures or duplicate_methods or later_only_json
    failures = failures or compact_mission_nonvoid
    failures = failures or vpp_submenus_without_handler
    failures = failures or for_decrements
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
