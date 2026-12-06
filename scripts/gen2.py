import json
import math

W = H = 48

def blank():
    return [["." for _ in range(W)] for _ in range(H)]

def put(g, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        g[y][x] = c

def ring(g, cx, cy, r, c, w):
    pts = [(x, y) for y in range(H) for x in range(W) if abs(math.hypot(x - cx, y - cy) - r) <= w / 2.0]
    for x, y in pts:
        put(g, x, y, c)

def disc(g, cx, cy, r, c):
    pts = [(x, y) for y in range(H) for x in range(W) if math.hypot(x - cx, y - cy) <= r]
    for x, y in pts:
        put(g, x, y, c)

def rows(g):
    return ["".join(r) for r in g]

g = blank()
ring(g, 24, 19, 15, "#", 2.2)
for k in range(8):
    for t in range(16):
 put(g, int(round(24 + math.cos(k * math.pi / 4) * t)), int(round(19 + math.sin(k * math.pi / 4) * t)), "o")
for k in range(8):
    cx = int(round(24 + math.cos(k * math.pi / 4) * 15))
    cy = int(round(19 + math.sin(k * math.pi / 4) * 15))
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
     put(g, cx + dx, cy + dy, "*")
for y in range(34, 46):
    put(g, 24, y, "#")
    put(g, 24 - (y - 34) // 2, y, "o")
    put(g, 24 + (y - 34) // 2, y, "o")
for x in range(12, 37):
    put(g, x, 46, "o")
ferris = rows(g)

g = blank()
for y in range(30, 40):
    for x in range(24 - (9 + y - 30), 24 + (9 + y - 30) + 1):
 put(g, x, y, "#")
for x in range(13, 36):
    put(g, x, 29, "o")
for y in range(21, 29):
    for x in range(17, 31):
 put(g, x, y, "+")
for x in range(16, 32):
    put(g, x, 20, "o")
for y in (23, 25, 27):
    for x in range(19, 30, 2):
        put(g, x, y, "o")
for y in range(14, 20):
    for x in range(21, 26):
        put(g, x, y, "*")
for x in range(7, 41):
    put(g, x, 42, "+")
for x in range(5, 43, 2):
    put(g, x, 43, "+")
ferry = rows(g)

g = blank()
ring(g, 24, 20, 18, "o", 2.2)
disc(g, 24, 12, 5, "#")
for x in range(19, 30):
    put(g, x, 17, "#")
for y in range(18, 28):
    half = 6 + (y - 18) // 2
    for x in range(24 - half, 24 + half + 1):
        put(g, x, y, "#")
for y in range(22, 25):
    for x in range(15, 20):
 put(g, x, y, "+")
    for x in range(29, 34):
        put(g, x, y, "+")
for x in range(14, 35):
    put(g, x, 28, "+")
for x in range(12, 37):
    put(g, x, 29, "o")
for x in range(10, 39):
    put(g, x, 30, "+")
for x in range(8, 41):
    put(g, x, 31, "o")
bigbudda = rows(g)

out = {"ferris": ferris, "bigbudda": bigbudda, "ferry": ferry}
with open("lm-out.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False)

for name in ("ferris", "ferry", "bigbudda"):
    print("--- " + name)
    for r in out[name][10:47]:
        print(r)
print("ok")
