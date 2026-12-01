"""Rebuild public/playbook/index.html from docs/playbook.md.
Usage: pip install markdown && python3 scripts/build-playbook.py"""
import html, re, pathlib, markdown
root = pathlib.Path(__file__).resolve().parent.parent
md = (root / "docs/playbook.md").read_text(encoding="utf-8")
body = markdown.markdown(md, extensions=["tables", "toc", "sane_lists"])
body = body.replace("<li>[ ] ", '<li class="task"><span class="box" aria-hidden="true"></span>')
body = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', body)
body = re.sub(r"<table>", '<div class="scroll"><table>', body).replace("</table>", "</table></div>")
heads = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body)
nav = "".join(f'<a href="#{i}">{re.sub("<[^>]+>", "", t).split(":")[0]}</a>' for i, t in heads)
page = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Traffic playbook · NEF2JPG</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
:root{{color-scheme:light;--mint:#f6f0fa;--mint2:#ecdff5;--peach:#fde9e3;--salmon:#f08f7a;--deep:#5b3f7a;--ink:#2e2140;--mute:#86719b;--line:#efe6f5}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:#fff;color:var(--ink);font:17px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:clip}}
header{{position:sticky;top:0;z-index:5;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}}
.bar{{max-width:1100px;margin:0 auto;padding:12px max(4vw,16px);display:flex;align-items:center;gap:20px;flex-wrap:wrap}}
.logo{{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--deep);font:800 21px/1 system-ui,sans-serif;letter-spacing:-.03em}}
.logo svg{{width:32px;height:32px}}.logo b{{color:var(--salmon)}}
nav{{display:flex;gap:6px;overflow-x:auto;flex:1;scrollbar-width:none}}
nav a{{flex:none;font-size:14px;font-weight:600;color:var(--deep);text-decoration:none;padding:7px 12px;border-radius:999px;background:var(--mint)}}
nav a:hover{{background:var(--peach)}}
main{{max-width:780px;margin:0 auto;padding:clamp(28px,5vw,56px) max(4vw,16px) 80px}}
h1{{font-size:clamp(32px,5vw,46px);line-height:1.08;color:var(--deep);margin:0 0 10px;letter-spacing:-.02em;text-wrap:balance}}
h1+p{{color:var(--mute);font-size:15px;margin:0 0 8px}}
h2{{font-size:clamp(22px,3vw,27px);line-height:1.2;color:var(--deep);margin:56px 0 14px;padding-top:24px;border-top:1px solid var(--line);scroll-margin-top:90px}}
p strong:only-child{{color:var(--deep)}}
a{{color:var(--deep);text-decoration-color:var(--salmon);text-underline-offset:3px}}
code{{background:var(--mint);padding:1px 6px;border-radius:6px;font-size:.88em;overflow-wrap:anywhere}}
ul,ol{{padding-left:1.3em}}li{{margin:6px 0}}
li.task{{list-style:none;margin-left:-1.3em;display:flex;gap:10px}}
.box{{flex:none;width:18px;height:18px;margin-top:5px;border:2px solid var(--salmon);border-radius:5px}}
.scroll{{overflow-x:auto;margin:16px 0}}
table{{border-collapse:collapse;width:100%;font-size:15px}}
th,td{{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}}
th{{background:var(--mint);color:var(--deep);font-weight:700;white-space:nowrap}}
td:first-child{{font-weight:600;color:var(--deep)}}
.foot{{margin-top:56px;font-size:14px;color:var(--mute)}}
@media(max-width:600px){{body{{font-size:16px}}nav{{flex-basis:100%}}table{{font-size:14px}}}}
</style>
</head>
<body>
<header><div class="bar">
<a class="logo" href="/" aria-label="NEF2JPG home"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#ecdff5"/><rect x="12" y="16" width="40" height="32" rx="5" fill="none" stroke="#5b3f7a" stroke-width="4"/><circle cx="25" cy="27" r="4" fill="#f08f7a"/><path d="M14 44l12-11 8 7 6-5 10 9" fill="none" stroke="#5b3f7a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg><span>NEF<b>2</b>JPG</span></a>
<nav aria-label="Sections">{nav}<a href="/stats/">Stats →</a></nav>
</div></header>
<main>
{body}
<p class="foot">Source: <code>docs/playbook.md</code> in the repo. Rebuild with <code>python3 scripts/build-playbook.py</code>.</p>
</main>
</body>
</html>
"""
out = root / "sites/nef2jpg/playbook/index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, encoding="utf-8")
print("wrote", out)
