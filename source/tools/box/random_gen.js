window.TT = window.TT || {};
(function (TT) {
  function ri(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[ri(a.length)]; }
  function randStr(chars, len) { return Array.from({ length: len }, function () { return pick(chars.split('')); }).join(''); }
  function uuid() { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }

  var BANK = {
    password: function () { return randStr('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*', 12); },
    uuid: function () { return uuid(); },
    mac: function () { return Array.from({ length: 6 }, function () { return ri(256).toString(16).padStart(2, '0'); }).join(':').toUpperCase(); },
    ip: function () { return [ri(224) + 1, ri(256), ri(256), ri(254) + 1].join('.'); },
    number: function () { return String(Math.floor(Math.random() * 1000000)); },
    name: function () { return pick('王李张刘陈杨黄赵周吴徐孙马朱胡林郭何高罗'.split('')) + pick('伟芳娜秀英敏静丽强磊军洋勇艳杰娟涛明超秀霞平刚桂英'.split('')); },
    ancient: function () { return pick('苏沈清辞墨白景行云舒知微子衿青岚砚秋'.split('')) + pick('公子小姐先生姑娘道长居士'.split('')); },
    eat: function () { return pick(['米饭配番茄炒蛋', '牛肉面', '麻辣烫', '黄焖鸡米饭', '寿司', '炒菜配汤', '螺蛳粉', '煲仔饭', '饺子', '烤鱼', '轻食沙拉', '麦当劳', '热干面', '砂锅粥', '火锅', '自己做饭']); },
    todo: function () { return pick(['整理桌面', '读 20 页书', '散步 15 分钟', '清理收件箱', '写一段代码', '泡一杯茶', '给家人打电话', '备份重要文件', '拉伸放松', '复盘今天的任务']); },
    answer: function () { return pick(['去吧，别犹豫', '现在不是好时机', '顺势而为', '换个角度再看一次', '答案是肯定的', '先放一放', '相信直觉', '会有惊喜', '再准备一下', '大胆尝试']); },
    truth: function () { return pick(['你最近一次撒的小谎是什么？', '最想删掉的一段记忆？', '手机里最常打开的 App 是哪个？', '如果明天放假一周最想做什么？', '最不好意思告诉别人的爱好？']) + ' / ' + pick(['用方言唱一首歌', '模仿一种动物叫声', '给在场的人各夸一句', '做 10 个深蹲', '闭眼转三圈指方向']); },
    fortune: function () { return pick(['上上签 · 诸事顺遂', '上签 · 宜行宜进', '中签 · 稳中求进', '平签 · 静待时机', '吉 · 有贵人相助', '小吉 · 宜守不宜攻']); },
    blood: function () { return '孩子血型可能为：' + pick(['A 型', 'B 型', 'AB 型', 'O 型']) + '（仅娱乐参考，血型遗传请以医学检测为准）'; },
    eye: function () { return '宝宝眼睛颜色倾向：' + pick(['深棕色', '黑色', '棕色', '浅棕色（双亲均浅色时可能更浅）']) + '（仅娱乐参考）'; },
    qinggong: function () { return pick(['传统清宫表参考：男孩', '传统清宫表参考：女孩']) + '（仅娱乐，无科学依据）'; },
    omens: function () { return pick(['左眼跳：财/喜临门', '右眼跳：宜静不宜动', '耳热：有人在念叨你', '面热：近期有喜事或需留意人际']) + '（民俗娱乐参考）'; },
    lingsign: function () { return pick(['第一签 · 上上 · 开门见喜', '第十二签 · 上吉 · 云开月明', '第三十六签 · 中平 · 稳中求胜', '第四十九签 · 中吉 · 静待良机', '第七十二签 · 下平 · 谨慎行事']); },
    hexagram: function () { return pick(['乾为天 · 元亨利贞', '坤为地 · 厚德载物', '水雷屯 · 万事起始', '山水蒙 · 启蒙求索', '水天需 · 等待时机', '地天泰 · 通达安泰', '天地否 · 宜守正道']); },
    lucky: function () { return String(ri(10)); },
    dice: function () { return Array.from({ length: ri(3) + 1 }, function () { return ri(6) + 1; }).join('、'); },
    coin: function () { return Math.random() < 0.5 ? '正面（正）' : '反面（反）'; },
    pickname: function () { return TT.$('names') ? pick(TT.$('names').value.split(/[\n,，\s]+/).filter(Boolean)) : '请在输入框填写名单'; },
    lottery_ssq: function () {
      var red = []; while (red.length < 6) { var n = ri(33) + 1; if (red.indexOf(n) < 0) red.push(n); }
      return '红球：' + red.sort(function (a, b) { return a - b; }).map(function (x) { return String(x).padStart(2, '0'); }).join(' ') + '  蓝球：' + String(ri(16) + 1).padStart(2, '0');
    },
    lottery_dlt: function () {
      var f = [], b = []; while (f.length < 5) { var n = ri(35) + 1; if (f.indexOf(n) < 0) f.push(n); }
      while (b.length < 2) { var m = ri(12) + 1; if (b.indexOf(m) < 0) b.push(m); }
      return '前区：' + f.sort(function (a, b) { return a - b; }).join(' ') + '  后区：' + b.sort(function (a, b) { return a - b; }).join(' ');
    },
    lottery_qlc: function () {
      var a = []; while (a.length < 7) { var n = ri(30) + 1; if (a.indexOf(n) < 0) a.push(n); }
      return a.sort(function (x, y) { return x - y; }).join(' ');
    },
    lottery_22x5: function () {
      var a = []; while (a.length < 5) { var n = ri(22) + 1; if (a.indexOf(n) < 0) a.push(n); }
      return a.sort(function (x, y) { return x - y; }).join(' ');
    }
  };
  TT.renderers.random = function (tool, p) {
    var kind = p.kind || 'password';
    var extra = kind === 'pickname' ? TT.area('names', '名单（换行或逗号分隔）', '张三\n李四\n王五\n赵六', 4) : '';
    var count = ['password', 'uuid', 'mac', 'ip', 'number', 'name', 'ancient'].indexOf(kind) >= 0;
    TT.shell(tool, TT.panel('随机生成', extra +
      (count ? '<div class="row">' + TT.field('生成数量', 'cnt', '5', 'number') + '</div>' : '') +
      TT.btnRow([['go', '生成', 'primary'], ['cp', '复制']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var n = Math.max(1, Math.min(200, parseInt(TT.$('cnt') ? TT.$('cnt').value : 1, 10) || 1));
      var res = []; for (var i = 0; i < n; i++) res.push((BANK[kind] || BANK.fortune)());
      TT.$('out').textContent = res.join('\n');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    if (count) TT.$('go').onclick();
  };

  TT.renderers.qr_gen = function (tool) {
    TT.shell(tool, TT.panel('二维码生成（本地绘制）',
      TT.area('src', '内容 / 网址', 'https://www.daott.cn/', 3) +
      '<div class="row">' + TT.field('尺寸(px)', 'size', '240', 'number') + TT.select('ecc', [['M', '容错 M'], ['L', '容错 L'], ['Q', '容错 Q'], ['H', '容错 H']]) + '</div>' +
      TT.btnRow([['go', '生成', 'primary'], ['dl', '下载 PNG'], ['cp', '复制 DataURL']]) +
      '<div class="center mt10"><canvas id="cv"></canvas></div>'));
    function draw() {
      try {
        var s = TT.$('src').value || ' ', sz = parseInt(TT.$('size').value, 10) || 240;
        var qr = qrcode(0, TT.$('ecc').value); qr.addData(s); qr.make();
        var n = qr.getModuleCount(), cell = Math.max(2, Math.floor(sz / (n + 4)));
        var cv = TT.$('cv'), ctx = cv.getContext('2d'), real = (n + 4) * cell;
        cv.width = real; cv.height = real; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, real, real);
        ctx.fillStyle = '#000';
        for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect((c + 2) * cell, (r + 2) * cell, cell, cell);
      } catch (e) { TT.toast('内容过长：' + e.message); }
    }
    TT.$('go').onclick = draw;
    TT.$('dl').onclick = function () { TT.download(TT.$('cv').toDataURL('image/png'), 'qrcode.png'); };
    TT.$('cp').onclick = function () { TT.copy(TT.$('cv').toDataURL('image/png')); };
    draw();
  };

  TT.renderers.barcode_gen = function (tool) {
    TT.shell(tool, TT.panel('条形码生成（本地绘制）', '<div class="row">' + TT.field('内容', 'v', '690123456789') +
      TT.select('fmt', ['CODE128', 'EAN13', 'UPC', 'CODE39', 'ITF14']) + '</div>' +
      TT.btnRow([['go', '生成', 'primary'], ['dl', '下载 PNG']]) + '<div class="center mt10"><svg id="svg"></svg></div>'));
    function draw() {
      try { JsBarcode('#svg', TT.$('v').value, { format: TT.$('fmt').value, displayValue: true, margin: 10 }); }
      catch (e) { TT.toast('生成失败：' + e.message); }
    }
    TT.$('go').onclick = draw;
    TT.$('dl').onclick = function () {
      var svg = TT.$('svg').outerHTML, img = new Image();
      var blob = new Blob([svg], { type: 'image/svg+xml' }), url = URL.createObjectURL(blob);
      img.onload = function () {
        var cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
        cv.getContext('2d').drawImage(img, 0, 0); TT.download(cv.toDataURL('image/png'), 'barcode.png'); URL.revokeObjectURL(url);
      };
      img.src = url;
    };
    draw();
  };

  TT.renderers.css_gen = function (tool, p) {
    var kind = p.kind || 'glass';
    var gen = {
      glass: function (c) { return '.glass {\n  background: rgba(255,255,255,' + c[0] + ');\n  backdrop-filter: blur(' + c[1] + 'px);\n  border: 1px solid rgba(255,255,255,0.4);\n  border-radius: 16px;\n}'; },
      loading: function (c) { return '.loader {\n  width: ' + c[0] + 'px; height: ' + c[0] + 'px;\n  border: 4px solid #eee;\n  border-top-color: ' + c[1] + ';\n  border-radius: 50%;\n  animation: spin 0.8s linear infinite;\n}\n@keyframes spin { to { transform: rotate(360deg); } }'; },
      bubble: function (c) { return '.bubble {\n  position: relative; background: ' + c[1] + '; border-radius: 10px; padding: 12px 16px;\n}\n.bubble::after {\n  content: ""; position: absolute; left: 20px; bottom: -8px;\n  border: 8px solid transparent; border-top-color: ' + c[1] + ';\n}'; },
      stripe: function (c) { return '.stripes {\n  background: repeating-linear-gradient(45deg, ' + c[1] + ' 0 ' + c[0] + 'px, transparent ' + c[0] + 'px ' + (c[0] * 2) + 'px);\n}'; },
      neumorphism: function (c) { return '.neu {\n  background: ' + c[1] + ';\n  border-radius: 20px;\n  box-shadow: 8px 8px 16px #d1d5db, -8px -8px 16px #ffffff;\n}'; },
      radius: function (c) { return '.rounded { border-radius: ' + c[0] + 'px; }'; },
      textshadow: function (c) { return '.shadow-text { text-shadow: ' + c[0] + 'px ' + c[0] + 'px ' + (c[0] * 2) + 'px ' + c[1] + '; }'; },
      boxshadow: function (c) { return '.shadow-box { box-shadow: 0 ' + c[0] + 'px ' + (c[0] * 3) + 'px rgba(0,0,0,0.15); }'; },
      button: function (c) { return '.btn {\n  padding: 10px 22px; border: none; border-radius: ' + c[0] + 'px;\n  background: ' + c[1] + '; color: #fff; cursor: pointer;\n}\n.btn:hover { filter: brightness(1.08); }'; }
    };
    TT.shell(tool, TT.panel('参数', '<div class="row">' + TT.field('尺寸/强度', 'a', '12', 'number') + TT.field('颜色', 'c', '#c2913e') + '</div>' +
      TT.btnRow([['go', '生成 CSS', 'primary'], ['cp', '复制']])) +
      TT.panel('CSS 代码', '<div class="out" id="out"></div>') + TT.panel('预览', '<div id="prev" class="panel center"></div>'));
    function run() {
      var a = parseFloat(TT.$('a').value) || 12, c = TT.$('c').value, code = (gen[kind] || gen.glass)([a, c]);
      TT.$('out').textContent = code;
      var st = document.createElement('style'); st.id = 'cssgen'; st.textContent = code.replace(/\.glass|\.loader|\.bubble|\.bubble::after|\.stripes|\.neu|\.rounded|\.shadow-text|\.shadow-box|\.btn/g, '#prev > *');
      var old = TT.$('cssgen'); if (old) old.remove(); document.head.appendChild(st);
      TT.$('prev').innerHTML = '<div>预览效果 · PREVIEW · 工具箱</div>';
    }
    TT.$('go').onclick = run; TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); }; run();
  };

  TT.renderers.shield_badge = function (tool) {
    TT.shell(tool, TT.panel('Shield Badge 参数', '<div class="row">' + TT.field('左侧', 'l', 'build') + TT.field('右侧', 'r', 'passing') + TT.field('颜色', 'c', '#2e7d52') + '</div>' +
      TT.btnRow([['go', '生成', 'primary'], ['dl', '下载 SVG']]) + '<div class="mt10" id="prev"></div>'));
    function svg() {
      var l = TT.$('l').value, r = TT.$('r').value, c = TT.$('c').value, lw = l.length * 7 + 14, rw = r.length * 7 + 14;
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (lw + rw) + '" height="20"><rect width="' + lw + '" height="20" fill="#555"/><rect x="' + lw + '" width="' + rw + '" height="20" fill="' + TT.esc(c) + '"/><text x="' + (lw / 2) + '" y="14" fill="#fff" font-size="11" font-family="sans-serif" text-anchor="middle">' + TT.esc(l) + '</text><text x="' + (lw + rw / 2) + '" y="14" fill="#fff" font-size="11" font-family="sans-serif" text-anchor="middle">' + TT.esc(r) + '</text></svg>';
    }
    TT.$('go').onclick = function () { TT.$('prev').innerHTML = svg(); };
    TT.$('dl').onclick = function () { TT.download(svg(), 'badge.svg', 'image/svg+xml'); };
    TT.$('go').onclick();
  };

  TT.renderers.favicon = function (tool) {
    TT.shell(tool, TT.panel('Favicon 图标生成', '<div class="row">' + TT.field('文字', 'txt', '工') + TT.field('背景色', 'bg', '#c2913e') + TT.field('尺寸', 'sz', '64', 'number') + '</div>' +
      TT.btnRow([['go', '生成', 'primary'], ['dl', '下载 PNG']]) + '<div class="mt10"><img id="prev" class="preview" alt="favicon"></div>'));
    function draw() {
      var sz = parseInt(TT.$('sz').value, 10) || 64, cv = TT.$('cv2') || document.createElement('canvas');
      cv.id = 'cv2'; cv.width = sz; cv.height = sz; var ctx = cv.getContext('2d');
      ctx.fillStyle = TT.$('bg').value; ctx.fillRect(0, 0, sz, sz);
      ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.floor(sz * 0.62) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(TT.$('txt').value || '工', sz / 2, sz / 2 + 2);
      TT.$('prev').src = cv.toDataURL('image/png');
    }
    TT.$('go').onclick = draw;
    TT.$('dl').onclick = function () { TT.download(TT.$('prev').src, 'favicon.png'); };
    draw();
  };

  TT.renderers.url_batch = function (tool) {
    TT.shell(tool, TT.panel('按规则批量生成网址', TT.area('src', '模板（用 {1-100} 表示范围，{a,b,c} 表示枚举）', 'https://example.com/page/{1-10}\nhttps://example.com/?type={a,b,c}', 5) +
      TT.btnRow([['go', '生成', 'primary'], ['cp', '复制'], ['dl', '下载 TXT']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var lines = TT.$('src').value.split(/\r?\n/).filter(Boolean), res = [];
      lines.forEach(function (line) {
        var items = [line];
        var m = line.match(/\{(\d+)-(\d+)\}/);
        if (m) {
          var a = +m[1], b = +m[2], expanded = [];
          for (var i = a; i <= Math.min(b, a + 1000); i++) { var s = line.replace(m[0], i); expanded.push(s); }
          items = expanded;
        } else {
          var e = line.match(/\{([^{}]+,[^{}]+)\}/);
          if (e) items = e[1].split(',').map(function (v) { return line.replace(e[0], v.trim()); });
        }
        res = res.concat(items);
      });
      TT.$('out').textContent = res.join('\n');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('dl').onclick = function () { TT.download(TT.$('out').textContent, 'urls.txt', 'text/plain'); };
  };

  TT.renderers.hello_world = function (tool) {
    var list = [
      ['JavaScript', 'console.log("Hello, World!");'], ['Python', 'print("Hello, World!")'], ['C', '#include <stdio.h>\nint main(){printf("Hello, World!\\n");return 0;}'],
      ['Go', 'package main\nimport "fmt"\nfunc main(){fmt.Println("Hello, World!")}'], ['Rust', 'fn main(){println!("Hello, World!");}'],
      ['Java', 'class Main{public static void main(String[] a){System.out.println("Hello, World!");}}'],
      ['PHP', '<?php echo "Hello, World!";'], ['Bash', 'echo "Hello, World!"'], ['HTML', '<h1>Hello, World!</h1>'],
      ['SQL', 'SELECT "Hello, World!";'], ['Ruby', 'puts "Hello, World!"'], ['Swift', 'print("Hello, World!")'],
      ['TypeScript', 'console.log("Hello, World!");'], ['C#', 'Console.WriteLine("Hello, World!");'], ['PowerShell', 'Write-Output "Hello, World!"']
    ];
    TT.shell(tool, TT.panel('各语言 Hello World', TT.area('src', null, list.map(function (x) { return '// ' + x[0] + '\n' + x[1]; }).join('\n\n'), 18) + TT.btnRow([['cp', '复制全部']])));
    TT.$('cp').onclick = function () { TT.copy(TT.$('src').value); };
  };

  TT.renderers.utm_gen = function (tool) {
    TT.shell(tool, TT.panel('UTM 参数生成', '<div class="row">' + TT.field('网址', 'url', 'https://example.com/page') +
      TT.field('source', 's', 'newsletter') + TT.field('medium', 'm', 'email') + TT.field('campaign', 'c', 'spring') + TT.field('term', 't', '') + TT.field('content', 'ct', '') + '</div>' +
      TT.btnRow([['go', '生成', 'primary'], ['cp', '复制']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      try {
        var u = new URL(TT.$('url').value);
        [['utm_source', 's'], ['utm_medium', 'm'], ['utm_campaign', 'c'], ['utm_term', 't'], ['utm_content', 'ct']].forEach(function (p) {
          var v = TT.$(p[1]).value.trim(); if (v) u.searchParams.set(p[0], v);
        });
        TT.$('out').textContent = u.toString();
      } catch (e) { TT.$('out').textContent = '请输入完整 URL（含 https://）'; }
    };
  };

  TT.renderers.meta_gen = function (tool) {
    TT.shell(tool, TT.panel('Meta 标签生成', TT.field('页面标题', 't', '我的网站') + TT.field('描述', 'd', '简洁实用的在线工具') +
      TT.field('关键词', 'k', '工具,在线工具') + TT.field('作者', 'a', '') + TT.btnRow([['go', '生成', 'primary'], ['cp', '复制']])) +
      TT.panel('HTML', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      TT.$('out').textContent = '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
        '<title>' + TT.esc(TT.$('t').value) + '</title>\n<meta name="description" content="' + TT.esc(TT.$('d').value) + '">\n' +
        '<meta name="keywords" content="' + TT.esc(TT.$('k').value) + '">' + (TT.$('a').value ? '\n<meta name="author" content="' + TT.esc(TT.$('a').value) + '">' : '');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  TT.renderers.robots_gen = function (tool) {
    TT.shell(tool, TT.panel('robots.txt 生成', TT.field('站点网址', 'u', 'https://example.com') +
      TT.field('允许路径', 'a', '/') + TT.field('禁止路径', 'd', '/admin/, /private/') +
      TT.field('Sitemap', 's', 'https://example.com/sitemap.xml') + TT.btnRow([['go', '生成', 'primary'], ['cp', '复制'], ['dl', '下载']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = 'User-agent: *\n';
      TT.$('a').value.split(/[,，\s]+/).filter(Boolean).forEach(function (x) { s += 'Allow: ' + x + '\n'; });
      TT.$('d').value.split(/[,，\s]+/).filter(Boolean).forEach(function (x) { s += 'Disallow: ' + x + '\n'; });
      if (TT.$('s').value.trim()) s += 'Sitemap: ' + TT.$('s').value.trim() + '\n';
      TT.$('out').textContent = s;
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('dl').onclick = function () { TT.download(TT.$('out').textContent, 'robots.txt', 'text/plain'); };
  };

  TT.renderers.csr = function (tool) {
    var keys = null;
    TT.shell(tool, TT.panel('CSR / 私钥本地生成（Web Crypto RSA 2048）',
      TT.field('Common Name (域名)', 'cn', 'example.com') + TT.field('组织', 'o', 'My Org') +
      TT.btnRow([['gen', '生成 CSR 与私钥', 'primary'], ['cp', '复制 CSR']]) +
      '<div class="grid2 mt10"><div><h3>CSR (PEM)</h3><textarea id="csr" rows="7"></textarea></div><div><h3>私钥 (PKCS8 PEM)</h3><textarea id="key" rows="7"></textarea></div></div>'));
    function derToPem(buf, type) { return '-----BEGIN ' + type + '-----\r\n' + btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).match(/.{1,64}/g).join('\r\n') + '\r\n-----END ' + type + '-----'; }
    TT.$('gen').onclick = async function () {
      var kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
      var spki = new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey));
      var cn = TT.$('cn').value, o = TT.$('o').value;
      function tlv(tag, bytes) { var l = bytes.length, lb = l < 128 ? [l] : [0x82, (l >> 8) & 255, l & 255]; return new Uint8Array([tag].concat(lb, Array.from(bytes))); }
      function str(s) { return new TextEncoder().encode(s); }
      function oid(hexStr) { return Uint8Array.from(hexStr.match(/../g).map(function (x) { return parseInt(x, 16); })); }
      var attr = tlv(0x30, (function () { var a = Array.from(tlv(0x06, oid('550403'))); return tlv(0x31, tlv(0x30, a.concat(Array.from(tlv(0x0c, str(cn)))))); })());
      if (o) { var a2 = Array.from(tlv(0x06, oid('55040a'))); attr = tlv(0x30, (function () { return Array.from(attr.subarray(2 + (attr[1] & 127))).concat(Array.from(tlv(0x31, tlv(0x30, a2.concat(Array.from(tlv(0x0c, str(o)))))))); })()); }
      var info = tlv(0x30, (function () { return Array.from(tlv(0x02, new Uint8Array([0]))).concat(Array.from(attr), Array.from(spki)); })());
      var sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, info));
      var csr = tlv(0x30, (function () { return Array.from(info).concat(Array.from(tlv(0x03, new Uint8Array([0].concat(Array.from(sig)))))); })());
      TT.$('csr').value = derToPem(csr.buffer, 'CERTIFICATE REQUEST');
      TT.$('key').value = derToPem(await crypto.subtle.exportKey('pkcs8', kp.privateKey), 'PRIVATE KEY');
      TT.toast('CSR 已生成（浏览器生成的 ASN.1 CSR）');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('csr').value); };
  };

  TT.renderers.dir_tree = function (tool) {
    TT.shell(tool, TT.panel('文件目录树生成（从本地选择文件或粘贴路径）',
      '<div class="row"><button class="btn primary" id="pick">选择文件夹 / 文件</button><span class="note">也可直接在下方粘贴路径</span></div>' +
      TT.area('src', '路径列表', 'src/index.html\nsrc/js/app.js\nsrc/css/style.css\nREADME.md', 7) +
      TT.btnRow([['go', '生成目录树', 'primary'], ['cp', '复制'], ['swap', '结果移到输入']])) +
      TT.panel('目录树', '<div class="out" id="out"></div>'));
    TT.$('pick').onclick = function () {
      TT.pickFile('*', function (files) {
        TT.$('src').value = files.map(function (f) { return f.webkitRelativePath || f.name; }).join('\n');
      }, true);
    };
    TT.$('go').onclick = function () {
      var lines = TT.$('src').value.split(/\r?\n/).map(function (l) { return l.trim().replace(/^[\\/]+/, ''); }).filter(Boolean);
      var tree = {}, out = [];
      lines.forEach(function (p) { var parts = p.split(/[\\/]/), cur = tree; parts.forEach(function (seg, i) { cur[seg] = cur[seg] || (i === parts.length - 1 ? null : {}); cur = cur[seg]; }); });
      function walk(node, prefix) {
        Object.keys(node).forEach(function (k, i, arr) {
          var last = i === arr.length - 1;
          out.push(prefix + (last ? '└── ' : '├── ') + k);
          if (node[k]) walk(node[k], prefix + (last ? '    ' : '│   '));
        });
      }
      walk(tree, ''); TT.$('out').textContent = out.join('\n');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('swap').onclick = function () { TT.$('src').value = TT.$('out').textContent; };
  };

  TT.renderers.signature = function (tool) {
    TT.shell(tool, TT.panel('电子签名（鼠标/触控绘制）',
      '<canvas id="sig" width="700" height="220" style="touch-action:none;cursor:crosshair"></canvas>' +
      TT.btnRow([['clear', '清空', 'primary'], ['dl', '下载 PNG'], ['cp', '复制']])));
    var cv = TT.$('sig'), ctx = cv.getContext('2d'), drawing = false;
    ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#2c2823';
    function pos(e) { var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return { x: (t.clientX - r.left) * cv.width / r.width, y: (t.clientY - r.top) * cv.height / r.height }; }
    function start(e) { e.preventDefault(); drawing = true; var p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
    function move(e) { if (!drawing) return; e.preventDefault(); var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    function end() { drawing = false; }
    cv.addEventListener('mousedown', start); cv.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
    cv.addEventListener('touchstart', start, { passive: false }); cv.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', end);
    TT.$('clear').onclick = function () { ctx.clearRect(0, 0, cv.width, cv.height); };
    TT.$('dl').onclick = function () { TT.download(cv.toDataURL('image/png'), 'signature.png'); };
    TT.$('cp').onclick = function () { TT.copy(cv.toDataURL('image/png')); };
  };

  TT.renderers.waimai_redn = function (tool) {
    var KEY = 'daott_waimai_redn_local', state = {};
    try { state = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
    TT.shell(tool, '<div class="warn">源站该工具页已 404，本页为纯本地替代：自行上传美团 / 饿了么红包二维码与口令，数据只保存在本机浏览器。</div>' +
      '<div class="grid2">' + [['mt', '美团外卖红包', '#ffc300'], ['elm', '饿了么红包', '#0095ff']].map(function (x) {
        return TT.panel(x[1], '<div class="center"><div class="qr" data-key="' + x[0] + '" style="border:2px dashed var(--line-strong);border-radius:10px;min-height:180px;display:grid;place-items:center;cursor:pointer;background:#fcfaf6">' +
          (state[x[0] + '_qr'] ? '<img class="preview" src="' + state[x[0] + '_qr'] + '">' : '<span style="color:var(--muted)">点击上传二维码</span>') + '</div>' +
          '<div class="btns"><button class="btn" data-up="' + x[0] + '">上传图片</button><button class="btn" data-clr="' + x[0] + '">清除</button></div>' +
          '<div class="row mt10" style="margin-top:10px"><input class="flex1" id="code_' + x[0] + '" placeholder="红包口令" value="' + TT.esc(state[x[0] + '_code'] || '') + '"><button class="btn" data-copy="code_' + x[0] + '">复制</button></div></div>');
      }).join('') + '</div>');
    TT.qa('[data-up]').forEach(function (b) {
      var key = b.dataset.up;
      TT.q('.qr[data-key="' + key + '"]').onclick = function () { TT.pickFile('image/*', function (f) { TT.readFile(f, false).then(function (d) { state[key + '_qr'] = d; localStorage.setItem(KEY, JSON.stringify(state)); TT.q('.qr[data-key="' + key + '"]').innerHTML = '<img class="preview" src="' + d + '">'; }); }); };
      b.onclick = function () { TT.q('.qr[data-key="' + key + '"]').click(); };
    });
    TT.qa('[data-clr]').forEach(function (b) {
      b.onclick = function () { var k = b.dataset.clr; delete state[k + '_qr']; localStorage.setItem(KEY, JSON.stringify(state)); TT.q('.qr[data-key="' + k + '"]').innerHTML = '<span style="color:var(--muted)">点击上传二维码</span>'; };
    });
    TT.qa('[data-copy]').forEach(function (b) {
      b.onclick = function () { var id = b.dataset.copy; state[id + '_code'] = TT.$(id).value; localStorage.setItem(KEY, JSON.stringify(state)); TT.copy(TT.$(id).value); };
    });
  };
})(window.TT);
