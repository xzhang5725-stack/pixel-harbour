"""把项目打包成 zip：排除 node_modules 与调试截图，保留源码、构建产物与数据。"""
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(ROOT), "pixelharbour-project.zip")

EXCLUDE_DIRS = {"node_modules", "shots-v3", ".git", ".vite", "tsconfig.tsbuildinfo"}
EXCLUDE_FILES = {".DS_Store", "Thumbs.db"}


def should_skip(path: str, name: str) -> bool:
    parts = path.replace("\\", "/").split("/")
    if any(p in EXCLUDE_DIRS for p in parts):
        return True
    if name in EXCLUDE_FILES:
        return True
    if name.endswith(".zip"):
        return True
    return False


count = 0
total = 0
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT)
            if should_skip(rel, fn):
                continue
            try:
                zf.write(full, os.path.join("hk-pixel-island", rel))
                count += 1
                total += os.path.getsize(full)
            except OSError:
                continue

print(f"files={count} raw={total/1024/1024:.1f}MB zip={os.path.getsize(OUT)/1024/1024:.1f}MB")
print(OUT)
