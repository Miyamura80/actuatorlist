"""Reads script.txt: beats, spoken sentences and the drawing cues inside them."""

import pathlib
import re

TOKEN = re.compile(r"\{([A-Z>])(?::)?([^}]*)\}")


def parse(path=pathlib.Path(__file__).with_name("script.txt")):
    """[{id, clip, chapter, lines: [[(sentence, [(kind, args, offset 0..1)])]]}]"""
    beats = []
    for row in path.read_text().splitlines():
        row = row.strip()
        if not row or row.startswith("#"):
            continue
        if row.startswith("== "):
            name, clip, chapter = (x.strip() for x in row[3:].split("|"))
            beats.append({"id": name, "clip": clip, "chapter": chapter, "lines": []})
            continue
        # Split into sentences outside the braces, so every sentence is timed on its own.
        parts, depth, cur = [], 0, ""
        for i, ch in enumerate(row):
            cur += ch
            depth += (ch == "{") - (ch == "}")
            if ch in ".?!" and depth == 0 and (i + 1 == len(row) or row[i + 1] == " "):
                parts.append(cur.strip())
                cur = ""
        assert not cur.strip(), row
        line = []
        for part in parts:
            words, cues, last = "", [], 0
            for m in TOKEN.finditer(part):
                words += part[last : m.start()]
                cues.append([m.group(1), m.group(2).split(":"), len(words)])
                last = m.end()
            words += part[last:]
            line.append((words, [(k, a, at / len(words)) for k, a, at in cues]))
        beats[-1]["lines"].append(line)
    return beats
