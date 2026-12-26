"""Baut aus src/ die eine Datei dist/Sitzplan-Generator.html. Aufruf: python3 build.py"""
from pathlib import Path
hier = Path(__file__).parent
lies = lambda n: (hier / "src" / n).read_text(encoding="utf-8")
seite = lies("page.html").replace("/*FONTS*/", lies("schrift.css")).replace("<!--LOGO-->", lies("logo.svg")).replace("/*APP*/", lies("app.js"))
(hier / "dist").mkdir(exist_ok=True)
(hier / "dist" / "Sitzplan-Generator.html").write_text(seite, encoding="utf-8")
print("dist/Sitzplan-Generator.html", len(seite) // 1024, "KB")
