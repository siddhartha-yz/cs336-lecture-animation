from pathlib import Path
import json,os,re,subprocess as sp,sys,math
root=Path(__file__).resolve().parent
def mathify(s):
 if s.count('$')%2:raise ValueError(s)
 pieces=[]
 for k,t in enumerate(s.strip().strip('。，').split('$')):
  if k%2:
   pieces.append('$'+t.replace(r'\dfrac',r'\tfrac').replace(r'\frac',r'\tfrac')+'$')
  else:
   p=t.replace('，','　').replace('。','　').replace('：','　').replace('Δ',r'$\Delta$').replace('−','-')
   p=re.sub(r'(?<![a-zA-Z])([a-zA-Z])(?![a-zA-Z])',r'$\1$',p)
   p=re.sub(r'(?<![A-Za-z0-9])(-?\d+(?:\.\d+)?)(?![A-Za-z0-9])',r'$\1$',p)
   pieces.append(p)
 return ''.join(pieces).replace('$$',r'\,')
def typeset(pages):
 preamble=[r'''\RequirePackage{fix-cm}
 \documentclass{article}
 \usepackage[paperwidth=1920bp,paperheight=160bp,margin=0pt,noheadfoot]{geometry}
 \usepackage{xeCJK,amsmath,amssymb}
 \setmainfont{Arial}
 \setCJKmainfont{Noto Sans CJK SC}[BoldFont={Noto Sans CJK SC Bold}]
 \pagestyle{empty}
 \newcommand{\linebox}[2]{\setbox0=\hbox{#2}\typeout{SUBTITLE #1: \the\wd0}\null\nointerlineskip\vbox to 0pt{\kern 82bp\hbox to \textwidth{\hss\smash{\box0}\hss}\vss}\newpage}
 \begin{document}''']
 sizes={(k,j):54 if k=='Z' else 39 for j in range(len(pages)) for k in 'ZE'}
 for step in range(3):
  tex=list(preamble)
  for j,(a,b,e,z,*_) in enumerate(pages):
   assert not re.search(r'[$\\{}%&#_~^=≤≥]',e),(j,e)
   for k,h,phrase in [('Z',65,mathify(z)),('E',46,e)]:
    n=sizes[k,j];style=r'\bfseries\boldmath' if k=='Z' else r'\selectfont'
    tex.append(r'\linebox{%s%d}{\fontsize{%dbp}{%dbp}%s %s}'%(k,j,n,h,style,phrase))
  tex.append(r'\end{document}')
  Path('type.tex').write_text('\n'.join(tex))
  r=sp.run(['xelatex','-no-shell-escape','-interaction=nonstopmode','-halt-on-error','type.tex'],capture_output=True,text=True)
  if r.returncode:print(r.stdout[-1400:]);raise SystemExit(1)
  missing=[l for l in Path('type.log').read_text().splitlines() if 'Missing character' in l]
  assert not missing,missing[:10]
  widths=[(float(w)/1.00375,k,int(j)) for k,j,w in re.findall(r'SUBTITLE ([ZE])(\d+): ([\d.]+)pt',r.stdout)]
  assert len(widths)==len(pages)*2
  if max(widths)[0]<1744: break
  for w,k,j in widths:
   if w>=1744:
    size=math.floor(1735*sizes[k,j]/w)
    print('width',round(w),k,j,'size',size,pages[j])
    if size < (35 if k=='E' else 48):raise ValueError('split this cue')
    sizes[k,j]=size
 print('pages',len(pages),'widest',max(widths),'max fonts',max(sizes.values()),'resized',sum(sizes[k,j]!=(54 if k=='Z' else 39) for k,j in sizes))
