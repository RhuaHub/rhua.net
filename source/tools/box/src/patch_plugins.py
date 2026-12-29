# -*- coding: utf-8 -*-
"""给并入工具箱的截图管家与仪表盘数字模板加返回链接。"""
import sys
from pathlib import Path

box = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
link = '<a href="../../index.html" style="font-size:12px;color:var(--gold-deep,#96733d);text-decoration:none;border-bottom:1px solid rgba(150,115,61,.35);padding-bottom:1px">← 返回工具箱</a>'

p = box / 'plugins/th/index.html'
if p.exists():
    s = p.read_text(encoding='utf-8')
    s = s.replace('<span class="privacy"><i></i>免费使用 · 本地处理</span>',
                  '<span class="privacy"><i></i>免费使用 · 本地处理 &nbsp; ' + link + '</span>')
    p.write_text(s, encoding='utf-8')

p = box / 'plugins/yb/index.html'
if p.exists():
    s = p.read_text(encoding='utf-8')
    s = s.replace('<a class="btn" href="dashboard.html">打开编辑器 →</a>',
                  '<a class="btn" href="dashboard.html">打开编辑器 →</a> &nbsp; ' +
                  link.replace('var(--gold-deep,#96733d)', '#9fc4a8').replace('rgba(150,115,61,.35)', 'rgba(159,196,168,.4)'))
    p.write_text(s, encoding='utf-8')

p = box / 'plugins/yb/dashboard.html'
if p.exists():
    s = p.read_text(encoding='utf-8')
    if 'backbox' not in s:
        s = s.replace('  h1 { font-size: 16px; font-weight: 600; margin: 0 0 12px; }',
                      '  h1 { font-size: 16px; font-weight: 600; margin: 0 0 12px; }\n'
                      '  .backbox { width:100%; max-width:1773px; margin-bottom:10px; font-size:12px; }\n'
                      '  .backbox a { color:#c9a66b; text-decoration:none; border-bottom:1px solid rgba(201,166,107,.35); }')
        s = s.replace('<body>\n', '<body>\n  <div class="backbox"><a href="../../index.html">← 返回工具箱</a></div>\n', 1)
    p.write_text(s, encoding='utf-8')
print('patched plugins')
