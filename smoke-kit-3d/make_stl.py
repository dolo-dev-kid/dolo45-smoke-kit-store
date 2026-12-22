#!/usr/bin/env python3
"""Legendary Legacy smoke-kit printable STLs. Pure stdlib, binary STL, mm.
Designs are simple, sturdy, support-free starter models matching the
black-and-gold concept renders in ../*.webp (images alone aren't printable;
these STL files are what a slicer / 3D printer uses).
"""
import math, struct, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "stl")
os.makedirs(OUT, exist_ok=True)

def tri(tris, a, b, c):
    tris.append((a, b, c))

def quad(tris, a, b, c, d):  # a-b-c-d in order
    tri(tris, a, b, c); tri(tris, a, c, d)

def box(tris, x0, y0, z0, x1, y1, z1):
    v = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),
         (x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    for a,b,c,d in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        quad(tris, v[a], v[b], v[c], v[d])

def lathe(tris, profile, seg=96):
    """Revolve (r,z) profile around Z. Profile should be a closed-ish loop."""
    pts = profile
    for i in range(len(pts)-1):
        r0,z0 = pts[i]; r1,z1 = pts[i+1]
        for s in range(seg):
            a0 = 2*math.pi*s/seg; a1 = 2*math.pi*(s+1)/seg
            p00=(r0*math.cos(a0), r0*math.sin(a0), z0)
            p01=(r0*math.cos(a1), r0*math.sin(a1), z0)
            p10=(r1*math.cos(a0), r1*math.sin(a0), z1)
            p11=(r1*math.cos(a1), r1*math.sin(a1), z1)
            if r0 == 0 and r1 == 0: continue
            quad(tris, p00, p01, p11, p10)

def prism(tris, poly2d, z0, z1):
    n=len(poly2d)
    cx=sum(p[0] for p in poly2d)/n; cy=sum(p[1] for p in poly2d)/n
    for i in range(n):
        x0,y0=poly2d[i]; x1,y1=poly2d[(i+1)%n]
        quad(tris,(x0,y0,z0),(x1,y1,z0),(x1,y1,z1),(x0,y0,z1))
        tri(tris,(cx,cy,z1),(x0,y0,z1),(x1,y1,z1))
        tri(tris,(cx,cy,z0),(x1,y1,z0),(x0,y0,z0))

def write_stl(name, tris):
    path=os.path.join(OUT,name)
    with open(path,"wb") as f:
        f.write(b"Legendary Legacy smoke kit - printable STL (mm)".ljust(80,b" "))
        f.write(struct.pack("<I", len(tris)))
        for a,b,c in tris:
            ux,uy,uz=(b[0]-a[0],b[1]-a[1],b[2]-a[2])
            vx,vy,vz=(c[0]-a[0],c[1]-a[1],c[2]-a[2])
            nx,ny,nz=(uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx)
            m=math.sqrt(nx*nx+ny*ny+nz*nz) or 1.0
            f.write(struct.pack("<12fH", nx/m,ny/m,nz/m, *a,*b,*c, 0))
    xs=[p[0] for t in tris for p in t]; ys=[p[1] for t in tris for p in t]; zs=[p[2] for t in tris for p in t]
    print(f"{name}: {len(tris)} tris, {os.path.getsize(path)} bytes, "
          f"size {max(xs)-min(xs):.1f} x {max(ys)-min(ys):.1f} x {max(zs)-min(zs):.1f} mm")
    return path

# ---- Rolling tray: 180 x 130 x 18 mm, 4mm walls, 3mm floor ----
t=[]
box(t,-90,-65,0, 90,65,3)                      # floor
box(t,-90,-65,0, 90,-61,18); box(t,-90,61,0, 90,65,18)   # long walls
box(t,-90,-61,0, -86,61,18); box(t,86,-61,0, 90,61,18)   # short walls
# raised diamond emblem plate in center (print in gold filament swap if desired)
prism(t,[(0,34),(24,0),(0,-34),(-24,0)],3,4.2)
prism(t,[(0,20),(14,0),(0,-20),(-14,0)],4.2,5.2)
write_stl("legendary-legacy-rolling-tray.stl", t)

# ---- Stash jar: OD 70, H 70, wall 4, floor 4 (lathe, open top) ----
t=[]
lathe(t,[(0,0),(30,0),(34,2),(35,6),(35,66),(34,70),(31,70),(31,8),(28,4),(0,4)])
write_stl("legendary-legacy-stash-jar.stl", t)

# ---- Jar lid: cap OD 74, fits over jar rim (ID 71), knob on top ----
t=[]
lathe(t,[(0,14),(20,14),(20,17),(14,20),(0,20)])          # knob (sits on cap top z=14..20) -- merged solid
lathe(t,[(0,10),(33,10),(37,10),(37,0),(35.5,0),(35.5,7),(0,7)])  # cap shell
write_stl("legendary-legacy-stash-jar-lid.stl", t)

# ---- Ashtray: OD 110, H 28, dished bowl, 3 cigarette rests ----
t=[]
lathe(t,[(0,0),(46,0),(53,3),(55,10),(55,24),(52,28),(44,28),(40,18),(30,12),(0,10)])
for k in range(3):
    a=math.radians(90+k*120); cx,cy=48*math.cos(a),48*math.sin(a)
    # small rest block on rim
    box(t,cx-7,cy-3,24,cx+7,cy+3,29)
write_stl("legendary-legacy-ashtray.stl", t)

# ---- Bonus: simple 2-part herb grinder, OD 60 ----
# Bottom: cup with peg teeth. Top: cap with peg teeth. Print both, teeth interleave.
def grinder_part(top=False):
    t=[]
    if not top:
        lathe(t,[(0,0),(26,0),(30,3),(30,22),(27,22),(27,6),(0,6)])
        base_z=6
    else:
        lathe(t,[(0,22),(26,22),(30,19),(30,0),(27,0),(27,16),(0,16)])
        base_z=16
    for ring_r,count in [(10,6),(18,10),(24,12)]:
        for i in range(count):
            a=2*math.pi*i/count + (0.26 if top else 0)
            cx,cy=ring_r*math.cos(a),ring_r*math.sin(a)
            if top: box(t,cx-1.6,cy-1.6,base_z-9,cx+1.6,cy+1.6,base_z)
            else:   box(t,cx-1.6,cy-1.6,base_z,cx+1.6,cy+1.6,base_z+9)
    return t
write_stl("legendary-legacy-grinder-bottom.stl", grinder_part(False))
write_stl("legendary-legacy-grinder-top.stl", grinder_part(True))
print("Done ->", OUT)
