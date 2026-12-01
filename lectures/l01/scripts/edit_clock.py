"""Pick a registered review range from the public 60 fps edit."""
import json
from pathlib import Path

CLOCK = Path(__file__).resolve().parents[1] / "src/data/cut.json"


def select_edit(cut, edition):
    if edition:
        first, last = cut["edits"][edition]
        ids = [s["id"] for s in cut["scenes"]]
        a, b = ids.index(first), ids.index(last)
        if a > b:
            raise ValueError(f"Reversed edit: {edition}")
        return {**cut, "scenes": cut["scenes"][a:b + 1]}
    return cut


def read_edit(path=CLOCK, edition=None):
    if path == CLOCK and edition in ("act1", "act2-3"):
        path = CLOCK.with_name("zh-review.json")
    return select_edit(json.loads(path.read_text()), edition)


def picture_frames(row):
    return row["frames"] + row.get("holdFrames", 0)
