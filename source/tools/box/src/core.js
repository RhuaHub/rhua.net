window.TT = window.TT || {};
(function (TT) {
  TT.renderers = {};
  TT.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  TT.$ = function (id, root) { return (root || document).getElementById(id); };
  TT.q = function (sel, root) { return (root || document).querySelector(sel); };
  TT.qa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  TT.debounce = function (fn, ms) {
    var t = null;
    return function () {
      var ctx = this, args = arguments;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms || 200);
    };
  };
  TT.toast = function (msg) {
    var t = TT.$('tt_toast');
    if (!t) { t = document.createElement('div'); t.id = 'tt_toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer); t._timer = setTimeout(function () { t.classList.remove('show'); }, 2000);
  };
  TT.copy = async function (text) {
    try { await navigator.clipboard.writeText(text); TT.toast('已复制'); }
    catch (e) {
      var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
      ta.select(); document.execCommand('copy'); ta.remove(); TT.toast('已复制');
    }
  };
  TT.download = function (data, name, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  };
  TT.readFile = function (file, asText) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = rej;
      if (asText) r.readAsText(file, 'utf-8'); else r.readAsDataURL(file);
    });
  };
  TT.blobToDataURL = function (blob) {
    return new Promise(function (res) {
      var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(blob);
    });
  };
  TT.pickFile = function (accept, cb, multiple) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept || ''; inp.multiple = !!multiple;
    inp.onchange = function () { if (inp.files.length) cb(multiple ? Array.from(inp.files) : inp.files[0], inp.files); };
    inp.click();
  };
  TT.loadImage = function (src) {
    return new Promise(function (res, rej) {
      var img = new Image(); img.onload = function () { res(img); }; img.onerror = rej; img.src = src;
    });
  };
  TT.canvasToBlob = function (canvas, type, quality) {
    return new Promise(function (res) { canvas.toBlob(res, type || 'image/png', quality); });
  };
  TT.initTheme = function () {
    var saved = null;
    try { saved = localStorage.getItem('rh_tools_theme'); } catch (e) {}
    var dark = saved ? saved === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  };
  TT.toggleTheme = function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('rh_tools_theme', next); } catch (e) {}
    return next;
  };
  TT.themeBtn = function () {
    return '<button class="btn sm theme-btn" type="button" title="切换明暗主题" aria-label="切换明暗主题">◐</button>';
  };
  TT.bindThemeBtn = function () {
    var b = TT.q('.theme-btn');
    if (b) b.onclick = function () { TT.toggleTheme(); };
  };
  TT.initTheme();
  TT.shell = function (tool, body) {
    var app = TT.$('app');
    app.innerHTML =
      '<div class="wrap">' +
      '<div class="top">' +
        '<div class="ico" style="' + TT.esc(tool.style || '') + '">' + TT.esc(tool.name.slice(0, 1)) + '</div>' +
        '<div><h1>' + TT.esc(tool.name) + '</h1><p class="sub">' + TT.esc(tool.desc || '本地离线工具') + ' · ' + TT.esc(tool.category) + '</p></div>' +
        TT.themeBtn() + '<a class="back" href="../index.html">← 全部工具</a>' +
      '</div>' + body + '</div>';
    TT.bindThemeBtn();
    return app;
  };
  TT.panel = function (title, body) {
    return '<div class="panel">' + (title ? '<h3>' + title + '</h3>' : '') + body + '</div>';
  };
  TT.area = function (id, label, val, rows) {
    return (label ? '<label>' + TT.esc(label) + '</label>' : '') +
      '<textarea id="' + id + '" rows="' + (rows || 6) + '" placeholder="在此输入或粘贴内容…">' + TT.esc(val || '') + '</textarea>';
  };
  TT.field = function (label, id, val, type) {
    return '<label>' + TT.esc(label) + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + TT.esc(val == null ? '' : val) + '">';
  };
  TT.select = function (id, options, chosen) {
    return '<select id="' + id + '">' + options.map(function (o) {
      var v = typeof o === 'string' ? o : o[0], t = typeof o === 'string' ? o : o[1];
      return '<option value="' + TT.esc(v) + '"' + (String(v) === String(chosen) ? ' selected' : '') + '>' + TT.esc(t) + '</option>';
    }).join('') + '</select>';
  };
  TT.btnRow = function (buttons) {
    return '<div class="btns">' + buttons.map(function (b) {
      var id = b[0], text = b[1], cls = b[2] || '';
      return '<button class="btn ' + cls + '" id="' + id + '">' + TT.esc(text) + '</button>';
    }).join('') + '</div>';
  };
  TT.boot = function () {
    var slug = document.body.getAttribute('data-slug');
    var tool = window.TOOL_DATA && window.TOOL_DATA[slug];
    if (!tool) { document.getElementById('app').innerHTML = '<div class="wrap"><div class="panel">未找到工具：' + TT.esc(slug) + '</div></div>'; return; }
    var fn = TT.renderers[tool.type];
    if (!fn) { TT.shell(tool, '<div class="panel warn">该工具类型尚未实现：' + TT.esc(tool.type) + '</div>'); return; }
    try { fn(tool, tool.params || {}); }
    catch (e) {
      TT.shell(tool, '<div class="panel warn">加载出错：' + TT.esc(e.message) + '</div>');
      console.error(e);
    }
  };
  document.addEventListener('DOMContentLoaded', TT.boot);
})(window.TT);
