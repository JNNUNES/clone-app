#!/usr/bin/env python3
"""Gera tokens.css (claro, escuro e Tailwind v4) a partir de tokens.json."""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t = json.load(open("tokens.json", encoding="utf-8"))
def block(sel, colors):
    return sel + " {\n" + "".join(f"  --c-{k}: {v};\n" for k, v in colors.items()) + "}\n"
out = "/* Gerado por build.py. Nao editar a mao. */\n"
out += block(":root", t["color"]) + block('[data-theme="dark"]', t["colorDark"])
out += ":root {\n  --font-sans: %s;\n" % t["font"]["sans"]
for n, v in t["type"].items():
    out += f"  --fs-{n}: {v['size']/16}rem; --lh-{n}: {v['line']/16}rem; --fw-{n}: {v['weight']};\n"
for i, v in enumerate(t["space"]):
    out += f"  --sp-{i}: {v}px;\n"
for n, v in t["radius"].items():
    out += f"  --r-{n}: {v}px;\n"
for n, v in t["shadow"].items():
    out += f"  --sh-{n}: {v};\n"
for n, v in t["size"].items():
    out += f"  --size-{n}: {v}px;\n"
out += f"  --motion: {t['motion']['base']} {t['motion']['ease']};\n}}\n"
open("tokens.css", "w").write(out)
tw = "/* Gerado por build.py. Importar depois de tokens.css (Tailwind v4). */\n@theme inline {\n"
tw += "".join(f"  --color-{k}: var(--c-{k});\n" for k in t["color"])
tw += "".join(f"  --radius-{k}: {v}px;\n" for k, v in t["radius"].items())
tw += "  --font-sans: %s;\n}\n" % t["font"]["sans"]
open("tailwind.css", "w").write(tw)
