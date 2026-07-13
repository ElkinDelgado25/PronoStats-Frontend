import re
import urllib.request

base = "https://pronostats-frontend-559765823664.us-south1.run.app"
html = urllib.request.urlopen(base + "/", timeout=30).read().decode("utf-8", "replace")
print("html_len", len(html))
assets = re.findall(r'src="(/assets/[^"]+)"', html)
print("assets", assets)
if not assets:
    raise SystemExit(0)
js_url = base + assets[0]
js = urllib.request.urlopen(js_url, timeout=60).read().decode("utf-8", "replace")
print("js_len", len(js))
for needle in [
    "pronostats-backend.onrender.com",
    "TU-BACKEND",
    "127.0.0.1:8000",
    "localhost:8000",
    "/api",
]:
    print(needle, needle in js)
# lazy chunk refs
chunks = sorted(set(re.findall(r"assets/[^\"']+\.js", js)))
print("chunk_refs", len(chunks))
print("\n".join(chunks[:30]))
