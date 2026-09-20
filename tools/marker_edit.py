#!/usr/bin/env python3
"""Safely add or remove one exact marker block while preserving other bytes."""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import stat
import tempfile

BEGIN = "-- BEGIN SPAGHETTICODEZ SPIRAL LAUNCHER"
END = "-- END SPAGHETTICODEZ SPIRAL LAUNCHER"

BLOCKS = {
    "bindings": "\n".join(
        [
            BEGIN,
            'o.bind("SUPER + CTRL + ALT + SPACE", "WHORL spiral launcher", "omarchy-shell shell toggle spaghetticodez.spiral-launcher \'{}\'")',
            END,
        ]
    ),
    "looknfeel": "\n".join(
        [
            BEGIN,
            'hl.layer_rule({ match = { namespace = "^spaghetticodez-spiral-launcher$" }, no_anim = true, animation = "none", blur = true, ignore_alpha = 0.2 })',
            END,
        ]
    ),
}


def remove_block(data: str, expected_block: str) -> str:
    begin_count = data.count(BEGIN)
    end_count = data.count(END)
    if begin_count == 0 and end_count == 0:
        return data
    if begin_count != 1 or end_count != 1:
        raise ValueError("expected exactly one complete WHORL marker block")
    begin = data.find(BEGIN)
    end = data.find(END, begin)
    if begin < 0 or end < 0:
        raise ValueError("WHORL marker block is incomplete or out of order")
    end += len(END)
    if data[begin:end] != expected_block:
        raise ValueError("existing WHORL marker block differs from expected content")
    if end < len(data) and data[end] == "\n":
        end += 1
    if begin > 0 and data[begin - 1] == "\n":
        begin -= 1
    return data[:begin] + data[end:]


def atomic_write(path: Path, data: str) -> None:
    """Replace a file atomically while retaining its permission bits."""
    target = path.resolve(strict=True)
    mode = stat.S_IMODE(target.stat().st_mode)
    temporary_name: str | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=target.parent,
            prefix=f".{target.name}.whorl-",
            delete=False,
        ) as temporary:
            temporary_name = temporary.name
            temporary.write(data)
            temporary.flush()
            os.fsync(temporary.fileno())
        os.chmod(temporary_name, mode)
        os.replace(temporary_name, target)
        temporary_name = None
    finally:
        if temporary_name is not None:
            Path(temporary_name).unlink(missing_ok=True)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "action", choices=("add", "remove", "check-add", "check-remove")
    )
    parser.add_argument("kind", choices=tuple(BLOCKS))
    parser.add_argument("path", type=Path)
    args = parser.parse_args()

    data = args.path.read_text(encoding="utf-8")
    if args.action in ("add", "check-add"):
        begin_count = data.count(BEGIN)
        end_count = data.count(END)
        if begin_count or end_count:
            if begin_count != 1 or end_count != 1:
                raise ValueError("expected exactly one complete WHORL marker block")
            if BLOCKS[args.kind] not in data:
                raise ValueError("existing WHORL marker block differs from expected content")
            return 0
        if args.action == "check-add":
            return 0
        updated = data + "\n" + BLOCKS[args.kind] + "\n"
    else:
        updated = remove_block(data, BLOCKS[args.kind])
        if args.action == "check-remove":
            return 0

    if updated != data:
        atomic_write(args.path, updated)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
