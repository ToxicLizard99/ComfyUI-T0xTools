"""Prompt Rows logic, kept free of ComfyUI imports so it can be tested on its own."""
import json
import re

TAG_LINE = re.compile(r"^\{\s*([A-Za-z0-9_]+)\s*\}$")


def parse_lines(text):
    """'code | text' lines -> [(code, text)]. Blank lines and a leading {tag} line are skipped; lines without a '|' are skipped."""
    rows = []
    for line in (text or "").replace("\r", "").split("\n"):  # only \n, exactly like the panel
        line = line.strip()
        if not line or TAG_LINE.match(line) or "|" not in line:
            continue
        code, body = (p.strip() for p in line.split("|", 1))
        if code and body:
            rows.append((code, body))
    return rows


def parse_state(rows_state):
    try:
        state = json.loads(rows_state or "{}")
    except json.JSONDecodeError as e:
        raise ValueError(f"Prompt Rows: the panel's data is not valid JSON ({e}).")
    state.setdefault("tag", "pose")
    state.setdefault("families", [])
    return state


def run_rows(state):
    prompts, names, families, seen = [], [], [], {}
    for fam in state["families"]:
        checked = set(fam.get("on", []))
        for code, body in parse_lines(fam.get("text", "")):
            if code in seen:
                raise ValueError(f"Prompt Rows: the code '{code}' is used twice ({seen[code]} and {fam.get('name')}). Codes name the files, so each must be unique.")
            seen[code] = fam.get("name", "")
            if code in checked:
                prompts.append(body)
                names.append(f"{len(prompts):03d}_{code}")
                families.append(fam.get("name", ""))
    if not prompts:
        raise ValueError("Prompt Rows: nothing is ticked. Tick a family's circle to run all of it, or the circle by a row.")
    return prompts, names, families
