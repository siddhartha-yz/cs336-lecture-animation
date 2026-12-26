"""Render the trailer's bilingual caption cards in a new directory."""
import json
import os
from pathlib import Path
import shutil
import subprocess as sp
import sys
from tempfile import TemporaryDirectory

from typeset import typeset


def main(out):
    here = Path(__file__).resolve().parent
    timeline = json.loads((here.parent / 'L00/timeline.json').read_text(encoding='utf-8'))
    pages = timeline['pages']
    out.mkdir(parents=True, exist_ok=False)
    home = Path.cwd()
    with TemporaryDirectory() as work:
        try:
            os.chdir(work)
            Path('pages.json').write_text(json.dumps(pages))
            typeset(pages)
            sp.run(['pdftocairo', '-png', '-transp', '-r', '144', 'type.pdf', 'line'], check=True)
            for start in range(0, len(pages), 36):
                sp.run(['node', here / 'place.cjs', str(start)], check=True)
            for n in range(len(pages)):
                shutil.copyfile(f'card{n}.png', out / f'card{n}.png')
        finally:
            os.chdir(home)


if __name__ == '__main__':
    main(Path(sys.argv[1]).resolve())
