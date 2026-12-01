#!/usr/bin/env python3
"""Losslessly recompresses PNGs in place (every pixel stays identical). See docs/image-guidelines.md.

  pip install pyoxipng
  python3 scripts/optimize-pngs.py assets/ui/new-folder            # a folder (recursively) or single files
"""
import os,sys
from multiprocessing import Pool
import oxipng

def files(args):
    for a in args:
        if os.path.isdir(a):
            for d,_,names in os.walk(a):
                yield from (os.path.join(d,n) for n in names if n.lower().endswith('.png'))
        elif a.lower().endswith('.png'): yield a

def shrink(path):
    before=os.path.getsize(path)
    oxipng.optimize(path,level=2,strip=oxipng.StripChunks.safe())
    return before,os.path.getsize(path)

if __name__=='__main__':
    todo=list(files(sys.argv[1:]))
    if not todo: sys.exit('Give one or more PNG files or folders.')
    with Pool() as pool: sizes=pool.map(shrink,todo)
    b=sum(x for x,_ in sizes);a=sum(y for _,y in sizes)
    print(f'{len(todo)} PNGs: {b/1048576:.1f} MB -> {a/1048576:.1f} MB')
