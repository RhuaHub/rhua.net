# -*- coding: utf-8 -*-
"""将 daott_tools.json 的 515 个工具映射为纯本地可运行工具箱。"""
import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

SELF = Path(__file__).resolve().parent
sys.path.insert(0, str(SELF))
import mapping

parser = argparse.ArgumentParser()
parser.add_argument("--out", default=str(SELF / "toolbox"))
parser.add_argument("--data", default=str(SELF / "daott_tools.json"))
args = parser.parse_args()
OUT = Path(args.out)
(OUT / "tools").mkdir(parents=True, exist_ok=True)

raw = json.loads(Path(args.data).read_text(encoding="utf-8"))
tools = []
seen = set()
for x in raw:
    slug = x["slug"]
    if slug in seen:
        continue
    seen.add(slug)
    tools.append({
        "slug": slug,
        "name": x["name"],
        "desc": x["desc"].replace("（源站 404，已本地补建）", ""),
        "category": x["category"],
        "style": x["style"],
        "source_url": x["source_url"],
    })

# ---------------- 使用按名称的精确映射 ----------------
for x in tools:
    t, params = mapping.resolve(x['name'], x['category'])
    x['type'] = t
    x['params'] = params

# 为 calc 类型生成变量名并校验公式引用
ALIAS = [
    ('父身高', 'f'), ('母身高', 'm'), ('身高', 'h'), ('体重', 'w'), ('年龄', 'age'), ('性别', 'sex'), ('腰围', 'waist'),
    ('胸围', 'bust'), ('臀围', 'hip'), ('外半径', 'R'), ('内半径', 'r'), ('半径', 'r'),
    ('钢球直径', 'D'), ('压痕直径', 'd'), ('直径', 'd'), ('对角', 'd'), ('DPI', 'dpi'), ('圆心角', 'angle'),
    ('长半轴', 'a'), ('短半轴', 'b'), ('上底', 'a'), ('下底', 'b'), ('边长', 'a'),
    ('底数', 'x'), ('指数', 'n'), ('数值', 'x'), ('克数', 'g'), ('克重', 'g'),
    ('月薪', 'salary'), ('每月工作日', 'workdays'), ('每月工作天数', 'workdays'), ('每月存入', 'm'), ('复利次数', 'm'), ('月利率', 'r'), ('月数', 'n'), ('总价', 'total'), ('收缩压', 'sys'), ('舒张压', 'dia'),
    ('屏幕尺寸', 'size'), ('系数', 'k'), ('充电量', 'kwh'), ('单价', 'price'),
    ('服务费', 'fee'), ('MET', 'met'), ('运动时长', 'min'), ('饮酒量', 'ml'),
    ('酒精度', 'abv'), ('时长', 'hours'), ('宫高', 'fundus'), ('腹围', 'abdomen'),
    ('父身高', 'f'), ('母身高', 'm'), ('FEV1实测', 'actual'), ('FEV1预计', 'pred'),
    ('车价', 'car'), ('首付', 'down'), ('期数', 'n'), ('年限', 'y'), ('年数', 'y'),
    ('年利率', 'r'), ('贷款', 'loan'), ('月供', 'pay'), ('营业额', 'rev'),
    ('税率', 'tax'), ('面积', 'area'), ('单张面积', 'area'), ('买入价', 'buy'),
    ('卖出价', 'sell'), ('本金', 'p'), ('压力', 'p'), ('天数', 'd'), ('收益', 'gain'),
    ('每万元日息', 'day'), ('年化', 'rate'), ('面值', 'face'), ('年息', 'coupon'),
    ('票面利率', 'cr'), ('剩余年数', 'years'), ('加油量', 'fuel'), ('金额', 'amount'),
    ('钙', 'ca'), ('镁', 'mg'), ('质量', 'm'), ('体积', 'v'), ('壁厚', 't'), ('厚', 't'),
    ('外径', 'od'), ('每天支数', 'daily'), ('每包价格', 'price'), ('墙面宽', 'w'), ('壁纸宽', 'pw'),
    ('壁纸长', 'pl'), ('窗宽', 'w'), ('倍数', 'mult'), ('房间长', 'l'), ('房间宽', 'w'),
    ('损耗', 'loss'), ('周长', 'p'), ('涂刷遍数', 'coats'), ('每升覆盖', 'cover'),
    ('原宽', 'orig'), ('目标宽', 'target'), ('张数', 'n'), ('宽', 'w'), ('长', 'l'),
    ('高', 'h'), ('度', 'deg'), ('分', 'm'), ('秒', 's'),
]
def var_for(label):
    for kw, v in ALIAS:
        if kw in label:
            return v
    return 'v' + str(len(label))

for x in tools:
    if x['type'] == 'calc':
        p = x['params']
        p['vars'] = [var_for(label) for label, *_ in p['fields']]
        ids = set(re.findall(r'[A-Za-z_][A-Za-z0-9_]*', re.sub(r'Math\.\w+', '', p['formula'])))
        allowed = set(p['vars']) | {'Math', 'PI', 'true', 'false', 'if', 'else'}
        bad = ids - allowed
        if bad:
            print('FORMULA ISSUE:', x['name'], 'unknown', bad, 'vars', p['vars'], 'formula', p['formula'])

print('total', len(tools), 'types', len(set(x['type'] for x in tools)))
print('distribution:', dict(Counter(x['type'] for x in tools).most_common()))

# 写出完整数据文件（备查）与主页精简数据文件（只含列表，避免主页加载全量映射）
data_js = "window.TOOL_DATA=" + json.dumps({x["slug"]: x for x in tools}, ensure_ascii=False) + ";\n"
data_js += "window.TOOL_LIST=" + json.dumps(tools, ensure_ascii=False) + ";\n"
data_js += "window.TOOL_CATS=" + json.dumps(
    list(dict.fromkeys(x["category"] for x in tools)), ensure_ascii=False
) + ";\n"
(OUT / "data.js").write_text(data_js, encoding="utf-8")
FEATURED = [
    {
        "slug": "jietuguanjia", "name": "截图管家 · 退货截图生成器",
        "desc": "粘贴退货地址自动拆成姓名、电话、地区与详址，十余套平台模板直出 PNG",
        "category": "站内工具", "href": "plugins/th/index.html", "style": "",
        "featured": True,
    },
    {
        "slug": "yibiaopan", "name": "仪表盘数字模板",
        "desc": "底图叠 DSEG7 数码管数字，时间与里程双图层独立调字号与位置，直接导出",
        "category": "站内工具", "href": "plugins/yb/index.html", "style": "",
        "featured": True,
    },
]
public_tools = [{k: v for k, v in x.items() if k != "source_url"} for x in tools]
index_list = FEATURED + public_tools
index_data_js = "window.TOOL_LIST=" + json.dumps(index_list, ensure_ascii=False) + ";\n"
index_data_js += "window.TOOL_CATS=" + json.dumps(
    ["站内工具"] + list(dict.fromkeys(x["category"] for x in tools)), ensure_ascii=False
) + ";\n"
(OUT / "index_data.js").write_text(index_data_js, encoding="utf-8")

# 按类型自动归属引擎文件，按需注入依赖，避免所有工具页重复加载全部大库
ENGINE_FILES = ["data_tables.js", "text_crypto.js", "calc.js", "random_gen.js",
                "media.js", "games_pdf.js", "web.js"]
engine_of = {}
for ef in ENGINE_FILES:
    for t in re.findall(r"TT\.renderers\.(\w+)\s*=", (OUT / ef).read_text(encoding="utf-8")):
        engine_of[t] = ef
BASE_LIBS = {
    "data_tables.js": [],
    "text_crypto.js": ["crypto-js.min.js", "yaml.min.js"],
    "calc.js": ["crypto-js.min.js"],
    "random_gen.js": [],
    "media.js": [],
    "games_pdf.js": [],
    "web.js": [],
}
TYPE_LIBS = {
    "sm2": ["sm2.js", "sm3.js", "sm4.js"],
    "cipher": ["sm4.js"],
    "pinyin": ["pinyin-pro.min.js"],
    "qr_decode": ["jsQR.min.js"],
    "qr_gen": ["qrcode.min.js"],
    "barcode_gen": ["JsBarcode.min.js"],
    "zip_tool": ["jszip.min.js"],
    "pdf_tool": ["pdf-lib.min.js", "pdf.min.js"],
}

tool_tpl = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__NAME__ - 本地工具箱</title>
<link rel="stylesheet" href="../style.css">
</head>
<body data-slug="__SLUG__">
<div id="app"></div>
<script>window.TOOL_DATA=__DATA__;</script>
__SCRIPTS__
</body>
</html>
"""
for idx, x in enumerate(tools):
    ef = engine_of.get(x["type"])
    libs = list(BASE_LIBS.get(ef, [])) + [l for l in TYPE_LIBS.get(x["type"], [])
                                          if l not in BASE_LIBS.get(ef, [])]
    if x["params"].get("mode") == "gzip" and "pako.min.js" not in libs:
        libs.append("pako.min.js")
    tags = [f'<script src="../lib/{l}"></script>' for l in libs]
    tags.append('<script src="../core.js"></script>')
    if ef:
        tags.append(f'<script src="../{ef}"></script>')
    html = (tool_tpl
            .replace("__NAME__", x["name"].replace("<", "&lt;").replace(">", "&gt;"))
            .replace("__SLUG__", x["slug"])
            .replace("__DATA__", json.dumps({x["slug"]: public_tools[idx]}, ensure_ascii=False))
            .replace("__SCRIPTS__", "\n".join(tags))
            )
    (OUT / "tools" / (x["slug"] + ".html")).write_text(html, encoding="utf-8")

# 生成本地主页
index_html = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>工具箱 · NAS 折腾笔记</title>
<meta name="description" content="515 个本地浏览器工具，打开即用，文件不离开设备。含截图管家与仪表盘数字模板。">
<script>
try{var t=localStorage.getItem('rh_tools_theme');document.documentElement.setAttribute('data-theme',t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));}catch(e){document.documentElement.setAttribute('data-theme','light');}
</script>
<link rel="stylesheet" href="style.css">
<style>
.wrap{max-width:1280px;margin:0 auto;padding:30px 24px 72px}
.site-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px;padding-bottom:22px;border-bottom:1px solid var(--line)}
.eyebrow{font-size:11px;letter-spacing:.22em;color:var(--gold);text-transform:uppercase;margin-bottom:8px}
.site-head h1{font-size:30px;letter-spacing:.06em}
.site-head .sub{margin-top:6px;font-size:13px;color:var(--ink-soft)}
.head-right{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.stats{display:flex;gap:0}
.stat{padding:0 18px;border-right:1px solid var(--line)}
.stat:first-child{padding-left:0}.stat:last-child{border-right:0;padding-right:0}
.stat b{display:block;font-family:var(--serif);font-size:20px;color:var(--gold-deep);line-height:1.3}
.stat span{font-size:11px;color:var(--muted);letter-spacing:.08em}
.sec-title{display:flex;align-items:baseline;gap:12px;margin:26px 0 12px}
.sec-title span{font-family:var(--serif);font-size:15px;font-weight:600;letter-spacing:.08em}
.sec-title small{font-size:12px;color:var(--muted)}
.feature-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.feature{display:flex;flex-direction:column;gap:8px;background:var(--card);border:1px solid var(--line);
  border-left:2px solid var(--gold);border-radius:5px;padding:18px 20px;transition:.18s}
.feature:hover{border-color:var(--gold);background:var(--gold-soft)}
.feature .ftop{display:flex;align-items:center;gap:8px}
.feature .label{font-size:11px;letter-spacing:.12em;color:var(--gold)}
.feature h3{font-family:var(--serif);font-size:17px;margin:0;color:var(--text)}
.feature p{margin:0;font-size:12px;color:var(--ink-soft);line-height:1.6}
.feature .sample{margin-top:2px;font-family:var(--mono);font-size:12px;color:var(--gold-deep);letter-spacing:.04em}
.bar{position:sticky;top:0;z-index:10;display:flex;gap:12px;align-items:center;flex-wrap:wrap;
  background:var(--bg);border-bottom:1px solid var(--line);padding:14px 0 12px;margin-top:26px}
.search{position:relative;flex:1;min-width:240px}
.search input{width:100%;padding:9px 38px 9px 14px;border:1px solid var(--line-strong);border-radius:5px;
  background:var(--card);color:var(--text);font-size:14px;outline:none}
.search input:focus{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-soft)}
.kbd{position:absolute;right:12px;top:50%;transform:translateY(-50%);font:11px var(--mono);
  color:var(--muted);border:1px solid var(--line);border-radius:3px;padding:0 5px}
.fav-toggle{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--ink-soft);cursor:pointer;white-space:nowrap}
.fav-toggle input{accent-color:var(--gold)}
.fav-toggle b{font-weight:500;color:var(--gold-deep)}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:16px 0 0}
.chip{border:1px solid transparent;background:transparent;border-radius:4px;padding:4px 11px;cursor:pointer;
  font-size:13px;color:var(--muted);transition:.15s}
.chip:hover{color:var(--gold-deep)}
.chip.on{background:var(--gold-soft);border-color:var(--gold-line);color:var(--gold-deep);font-weight:600}
.chip em{font-style:normal;opacity:.6;margin-left:4px;font-size:11px}
.meta{margin:14px 0 12px;font-size:12px;color:var(--muted);letter-spacing:.04em}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:10px}
.card{position:relative;background:var(--card);border:1px solid var(--line);border-radius:5px;
  padding:13px 14px;display:flex;gap:12px;transition:.16s}
.card:hover{border-color:var(--gold);background:var(--gold-soft)}
.ico{flex:0 0 34px;height:34px;border-radius:5px}
.card .title{font-family:var(--serif);font-size:14px;font-weight:600;line-height:1.35;padding-right:22px}
.card .desc{margin:3px 0 6px;font-size:12px;color:var(--muted);line-height:1.45;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tag{font-size:11px;color:var(--gold-deep);border:1px solid var(--gold-line);border-radius:3px;padding:0 5px}
.star{position:absolute;right:8px;top:7px;width:22px;height:22px;border:0;background:transparent;cursor:pointer;color:var(--line-strong);font-size:16px;line-height:1}
.star.on{color:var(--gold)}
.empty{text-align:center;padding:60px 20px;color:var(--muted)}
footer{margin-top:40px;padding-top:16px;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}
footer a{color:var(--gold-deep);border-bottom:1px solid var(--gold-line)}
@media(max-width:700px){.feature-grid{grid-template-columns:1fr}.stat{padding:0 10px}}
@media(max-width:600px){.wrap{padding:20px 14px 44px}.site-head h1{font-size:24px}.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="wrap">
<header class="site-head">
  <div>
    <div class="eyebrow">RHUA.NET · 工具栏</div>
    <h1>工具箱</h1>
    <p class="sub">打开浏览器就能用，文件留在自己设备上 · 不注册、不弹会员、无外部请求</p>
  </div>
  <div class="head-right">
    <div class="stats"><div class="stat"><b>__N__</b><span>本地工具</span></div>
      <div class="stat"><b>__C__</b><span>分类</span></div><div class="stat"><b>0</b><span>外部请求</span></div></div>
    <button class="btn sm theme-btn" type="button" title="切换明暗主题" aria-label="切换明暗主题">◐</button>
    <a class="back" href="../index.html">← 返回工具栏</a>
  </div>
</header>

<section class="featured">
  <div class="sec-title"><span>站内精选</span><small>自己做的两个工具，已并入工具箱</small></div>
  <div class="feature-grid">
    <a class="feature" href="plugins/th/index.html">
      <div class="ftop"><span class="label">01 / 退货截图</span></div>
      <h3>截图管家 · 退货截图生成器</h3>
      <p>粘贴一整段退货地址，自动拆成姓名、电话、地区与详址，选好平台直接下载 PNG。历史记录只留当前浏览器。</p>
      <div class="sample">抖音 / 淘宝 / 拼多多 / 京东 / 唯品会 / 小红书 …</div>
    </a>
    <a class="feature" href="plugins/yb/index.html">
      <div class="ftop"><span class="label">02 / 图片合成</span></div>
      <h3>仪表盘数字模板</h3>
      <p>底图叠 DSEG7 数码管数字，时间与里程两个图层独立调字号和位置，改完数字直接导出。</p>
      <div class="sample">16:36 &nbsp;&nbsp; 74237 &nbsp;→ PNG</div>
    </a>
  </div>
</section>

<div class="bar">
  <div class="search"><input id="q" type="search" placeholder="搜索工具名称、描述…" autocomplete="off"><span class="kbd">/</span></div>
  <label class="fav-toggle"><input type="checkbox" id="fav"> 只看收藏 <b id="favcount">0</b></label>
</div>
<div class="chips" id="chips"></div>
<div class="meta" id="count"></div>
<div class="grid" id="grid"></div>
<div class="empty" id="empty" hidden>没有匹配的工具</div>
<footer>纯本地静态文件，功能在本机浏览器运行；收藏与主题设置保存在浏览器本地。 · <a href="../index.html">工具栏</a> · <a href="/">NAS 折腾笔记</a></footer>
</div>
<script src="index_data.js"></script>
<script>
const DATA = window.TOOL_LIST, CATS = window.TOOL_CATS;
let active = '全部', favorites = new Set();
try { favorites = new Set(JSON.parse(localStorage.getItem('local_toolbox_favs') || '[]')); } catch(e) {}
const $ = id => document.getElementById(id);
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function renderChips(){
  $('chips').innerHTML = ['全部',...CATS].map(c=>`<button class="chip ${active===c?'on':''}" data-cat="${esc(c)}">${esc(c)}<em>${c==='全部'?DATA.length:DATA.filter(x=>x.category===c).length}</em></button>`).join('');
}
function render(){
  const q = $('q').value.trim().toLowerCase(), onlyFav = $('fav').checked;
  const rows = DATA.filter(x => (active==='全部'||x.category===active) && (!onlyFav||favorites.has(x.slug)) && (!q||`${x.name} ${x.desc} ${x.category}`.toLowerCase().includes(q)));
  $('count').textContent = `显示 ${rows.length} / ${DATA.length} 个本地工具` + (onlyFav ? '（仅收藏）' : '');
  $('favcount').textContent = favorites.size;
  $('empty').hidden = rows.length>0;
  $('grid').innerHTML = rows.map(x=>`
    <a class="card" href="${esc(x.href || ('tools/' + x.slug + '.html'))}" title="${esc(x.name)}">
      <div class="ico" style="${esc(x.style||'')}">${esc(x.name.slice(0,1))}</div>
      <div class="body"><div class="title">${esc(x.name)}</div><div class="desc">${esc(x.desc||'—')}</div><span class="tag">${esc(x.category)}</span></div>
      <button class="star ${favorites.has(x.slug)?'on':''}" data-slug="${esc(x.slug)}" title="收藏">${favorites.has(x.slug)?'★':'☆'}</button>
    </a>`).join('');
}
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;active=b.dataset.cat;renderChips();render();});
$('grid').addEventListener('click',e=>{const b=e.target.closest('.star');if(!b)return;e.preventDefault();e.stopPropagation();
  const s=b.dataset.slug;if(favorites.has(s))favorites.delete(s);else favorites.add(s);
  try{localStorage.setItem('local_toolbox_favs',JSON.stringify([...favorites]));}catch(err){}render();});
['q','fav'].forEach(id=>$(id).addEventListener('input',render));
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==$('q')){e.preventDefault();$('q').focus();}});
document.querySelectorAll('.theme-btn').forEach(b=>b.addEventListener('click',()=>{
  const cur=document.documentElement.getAttribute('data-theme'), next=cur==='dark'?'light':'dark';
  document.documentElement.setAttribute('data-theme',next);
  try{localStorage.setItem('rh_tools_theme',next);}catch(e){}
}));
renderChips();render();
</script>
</body>
</html>
""".replace("__N__", str(len(tools) + len(FEATURED))).replace("__C__", str(len(set(x["category"] for x in tools)) + 1))
(OUT / "index.html").write_text(index_html, encoding="utf-8")
print("generated", len(tools), "local tool pages + index.html + data.js")
