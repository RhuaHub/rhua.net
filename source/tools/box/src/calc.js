window.TT = window.TT || {};
(function (TT) {
  var C = window.CryptoJS;
  function fmt(n) {
    if (!isFinite(n)) return '—';
    return Number(n.toPrecision(12)).toLocaleString('zh-CN', { maximumFractionDigits: 10 });
  }
  function safeEval(expr, scope) {
    var keys = Object.keys(scope), vals = keys.map(function (k) { return scope[k]; });
    return Function.apply(null, keys.concat(['"use strict";return (' + expr + ');'])).apply(null, vals);
  }

  TT.renderers.calc = function (tool, p) {
    var fields = p.fields || [], vars = p.vars || [];
    var body = '<div class="row">' + fields.map(function (f, i) {
      var val = f[1], label = f[0];
      var inp = typeof val === 'string'
        ? TT.select('f' + i, [['男', '男'], ['女', '女']], val)
        : '<input id="f' + i + '" type="number" step="any" value="' + val + '">';
      return '<label>' + TT.esc(label) + '</label>' + inp;
    }).join('') + '</div>' +
      TT.btnRow([['go', '计算', 'primary'], ['cp', '复制结果']]) +
      '<div class="panel mt10 center"><div class="result" id="res">—</div><div class="note" id="note"></div></div>';
    TT.shell(tool, TT.panel('输入参数', body));
    function run() {
      var scope = {};
      fields.forEach(function (f, i) {
        var el = TT.$('f' + i), v = el.value;
        scope[vars[i] || ('v' + i)] = typeof f[1] === 'string' ? v : parseFloat(v) || 0;
      });
      try {
        var r = safeEval(p.formula, scope);
        TT.$('res').innerHTML = fmt(r) + (p.unit ? ' <small>' + TT.esc(p.unit) + '</small>' : '');
        TT.$('note').textContent = '结果仅供参考，公式在本地执行';
      } catch (e) { TT.$('res').textContent = '计算出错：' + e.message; }
    }
    TT.$('go').onclick = run;
    TT.$('cp').onclick = function () { TT.copy(TT.$('res').textContent); };
    fields.forEach(function (_, i) { TT.$('f' + i).addEventListener('input', run); });
    run();
  };

  TT.renderers.calc_basic = function (tool) {
    var expr = '';
    TT.shell(tool, TT.panel('本地计算器（支持 + - * / ( ) % sqrt pow sin cos log 等）',
      '<input id="expr" type="text" class="flex1" style="width:100%;font-size:18px" placeholder="输入算式，如 (10+5)*2">' +
      TT.btnRow([['go', '计算', 'primary'], ['cp', '复制']]) +
      '<div class="chips mt10">' + ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '(', ')', '+', 'sqrt(', 'sin(', 'cos(', 'log(', 'pow(', 'C', '⌫'].map(function (k) {
        return '<button class="chip" data-k="' + k + '">' + k + '</button>';
      }).join('') + '</div>' +
      '<div class="result mt10" id="res">0</div>'));
    function run() {
      var s = TT.$('expr').value.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
      try { TT.$('res').textContent = fmt(safeEval(s, { Math: Math, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log, pow: Math.pow, abs: Math.abs })); }
      catch (e) { TT.$('res').textContent = '表达式有误'; }
    }
    TT.$('go').onclick = run;
    TT.$('expr').addEventListener('input', run);
    TT.$('cp').onclick = function () { TT.copy(TT.$('res').textContent); };
    TT.qa('[data-k]').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k, el = TT.$('expr');
        if (k === 'C') el.value = ''; else if (k === '⌫') el.value = el.value.slice(0, -1); else el.value += k;
        run(); el.focus();
      };
    });
  };

  /* ---------- 单位换算 ---------- */
  var UNITS = {
    'data': { 'base': 'B', 'units': { 'B': 1, 'KB': 1024, 'MB': 1024 ** 2, 'GB': 1024 ** 3, 'TB': 1024 ** 4, 'PB': 1024 ** 5, 'bit': 1 / 8, 'Kbit': 128, 'Mbit': 131072 } },
    'weight': { 'base': 'kg', 'units': { 'kg': 1, 'g': 0.001, 'mg': 1e-6, '吨': 1000, '斤': 0.5, '两': 0.05, 'lb': 0.45359237, 'oz': 0.0283495 } },
    'force': { 'base': 'N', 'units': { 'N': 1, 'kN': 1000, 'kgf': 9.80665, 'lbf': 4.44822, 'dyn': 1e-5 } },
    'length': { 'base': 'm', 'units': { 'm': 1, 'km': 1000, 'cm': 0.01, 'mm': 0.001, 'μm': 1e-6, '里': 500, '尺': 1 / 3, '寸': 1 / 30, 'in': 0.0254, 'ft': 0.3048, 'yd': 0.9144, 'mi': 1609.344, '海里': 1852 } },
    'power': { 'base': 'W', 'units': { 'W': 1, 'kW': 1000, 'MW': 1e6, 'hp': 735.5, 'PS': 735.5, '马力': 735.5, 'BTU/h': 0.293071 } },
    'knot': { 'base': 'm/s', 'units': { 'm/s': 1, 'km/h': 1 / 3.6, '节(kn)': 0.514444, 'mph': 0.44704, '马赫(海平面)': 340.3 } },
    'sound': { 'base': 'm/s', 'units': { 'm/s': 1, 'km/h': 1 / 3.6, 'mph': 0.44704, '节': 0.514444 } },
    'angle': { 'base': 'rad', 'units': { 'rad': 1, '°': Math.PI / 180, '度': Math.PI / 180, '分': Math.PI / 10800, '秒': Math.PI / 648000, '圈': 2 * Math.PI } },
    'volume': { 'base': 'L', 'units': { 'L': 1, 'mL': 0.001, 'm³': 1000, 'cm³': 0.001, '加仑(美)': 3.78541, '加仑(英)': 4.54609, '杯(美)': 0.236588 } },
    'pressure': { 'base': 'Pa', 'units': { 'Pa': 1, 'kPa': 1000, 'MPa': 1e6, 'bar': 1e5, 'atm': 101325, 'mmHg': 133.322, 'psi': 6894.76, 'kgf/cm²': 98066.5 } },
    'density': { 'base': 'kg/m³', 'units': { 'kg/m³': 1, 'g/cm³': 1000, 'g/mL': 1000, 'lb/ft³': 16.0185 } },
    'area': { 'base': 'm²', 'units': { 'm²': 1, 'km²': 1e6, 'cm²': 1e-4, 'mm²': 1e-6, '公顷': 10000, '亩': 666.6667, '平方英尺': 0.092903, '英亩': 4046.86 } },
    'speed': { 'base': 'm/s', 'units': { 'm/s': 1, 'km/h': 1 / 3.6, 'mph': 0.44704, '节': 0.514444, 'ft/s': 0.3048 } },
    'heat': { 'base': 'J', 'units': { 'J': 1, 'kJ': 1000, 'MJ': 1e6, 'cal': 4.184, 'kcal': 4184, 'Wh': 3600, 'kWh': 3.6e6, 'BTU': 1055.06 } },
    'temperature': { 'special': true, 'units': ['℃', '℉', 'K'] },
    'time': { 'base': 's', 'units': { '秒': 1, '分': 60, '小时': 3600, '天': 86400, '周': 604800, '月': 2592000, '年': 31536000, 'ms': 0.001, 'μs': 1e-6 } },
    'px_cm': { 'base': 'cm', 'units': { 'cm': 1, '英寸': 2.54, 'mm': 0.1, 'px(96dpi)': 2.54 / 96, 'px(72dpi)': 2.54 / 72 } }
  };
  TT.renderers.convert = function (tool, p) {
    var g = UNITS[p.group] || UNITS.length;
    var names = Object.keys(g.units);
    TT.shell(tool, TT.panel('本地单位换算',
      '<div class="row">' + TT.field('数值', 'v', '1', 'number') + TT.select('from', names) + '<span>→</span>' + TT.select('to', names) + '</div>' +
      TT.btnRow([['go', '换算', 'primary'], ['cp', '复制']]) + '<div class="result mt10" id="res">—</div>'));
    function run() {
      var v = parseFloat(TT.$('v').value) || 0, f = TT.$('from').value, t = TT.$('to').value, r;
      if (g.special) {
        var c = f === '℃' ? v : (f === '℉' ? (v - 32) * 5 / 9 : v - 273.15);
        r = t === '℃' ? c : (t === '℉' ? c * 9 / 5 + 32 : c + 273.15);
      } else r = v * g.units[f] / g.units[t];
      TT.$('res').innerHTML = fmt(r) + ' <small>' + TT.esc(t) + '</small>';
    }
    TT.$('go').onclick = run; TT.$('v').oninput = run; TT.$('from').onchange = run; TT.$('to').onchange = run;
    TT.$('cp').onclick = function () { TT.copy(TT.$('res').textContent); };
    run();
  };

  /* ---------- 日期计算 ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function dstr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  TT.renderers.datecalc = function (tool, p) {
    var m = p.mode || 'age';
    var html = '';
    if (m === 'retire') html = TT.field('出生日期', 'd1', '1990-01-01', 'date') + TT.select('sex', [['男', '男（60 岁）'], ['女', '女（55 岁）']]);
    else if (m === 'safe_period' || m === 'pregnancy' || m === 'baby100' || m === 'shelf_life') html = TT.field('起始日期', 'd1', dstr(new Date()), 'date') + (m === 'shelf_life' ? TT.field('保质天数', 'n', '180', 'number') : '');
    else if (m === 'time_add' || m === 'time_diff') html = TT.field('日期 A', 'd1', dstr(new Date()), 'date') + TT.field('日期 B / 天数', 'd2', m === 'time_add' ? '30' : '2025-01-01', m === 'time_add' ? 'number' : 'date');
    else if (m === 'gaokao') html = TT.field('目标年份', 'n', String(new Date().getFullYear() + 1), 'number');
    else if (m === 'time12') html = TT.field('时间', 't1', '14:30', 'time');
    else if (m === 'date_en') html = TT.field('日期', 'd1', dstr(new Date()), 'date');
    else if (m === 'worldtime' || m === 'sleep') html = TT.field('基准时间', 't1', '07:00', 'time');
    else html = TT.field('出生/起始日期', 'd1', '1995-06-15', 'date');
    TT.shell(tool, TT.panel('日期参数', '<div class="row">' + html + '</div>' + TT.btnRow([['go', '计算', 'primary'], ['cp', '复制']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    function run() {
      var d1 = TT.$('d1') ? new Date(TT.$('d1').value) : new Date(), out = '';
      try {
        if (m === 'age') {
          var now = new Date(), y = now.getFullYear() - d1.getFullYear(), mo = now.getMonth() - d1.getMonth(), dd = now.getDate() - d1.getDate();
          if (dd < 0) { mo--; dd += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
          if (mo < 0) { y--; mo += 12; }
          out = '周岁：' + y + ' 岁 ' + mo + ' 个月 ' + dd + ' 天\n已存活：' + Math.floor((now - d1) / 86400000) + ' 天';
        } else if (m === 'retire') {
          var age = TT.$('sex').value === '男' ? 60 : 55, r = new Date(d1.getFullYear() + age, d1.getMonth(), d1.getDate());
          out = '预计退休日期：' + dstr(r) + '\n距今约 ' + Math.floor((r - new Date()) / 86400000) + ' 天';
        } else if (m === 'pregnancy') out = '预产期（+280 天）：' + dstr(new Date(+d1 + 280 * 86400000));
        else if (m === 'baby100') out = '百日：' + dstr(new Date(+d1 + 99 * 86400000)) + '\n周岁：' + dstr(new Date(d1.getFullYear() + 1, d1.getMonth(), d1.getDate()));
        else if (m === 'baby_months') { var n2 = new Date(); out = '宝宝月龄：' + ((n2.getFullYear() - d1.getFullYear()) * 12 + n2.getMonth() - d1.getMonth()) + ' 个月'; }
        else if (m === 'shelf_life') out = '到期日期：' + dstr(new Date(+d1 + (parseInt(TT.$('n').value, 10) || 0) * 86400000));
        else if (m === 'time_add') out = '结果日期：' + dstr(new Date(+d1 + (parseFloat(TT.$('d2').value) || 0) * 86400000));
        else if (m === 'time_diff') { var d2 = new Date(TT.$('d2').value); out = '相差：' + Math.round((d2 - d1) / 86400000) + ' 天'; }
        else if (m === 'gaokao') { var g = new Date((parseInt(TT.$('n').value, 10) || 2027) + '-06-07'); out = '距离高考：' + Math.ceil((g - new Date()) / 86400000) + ' 天（' + dstr(g) + '）'; }
        else if (m === 'time12') { var t = TT.$('t1').value.split(':'), h = +t[0]; out = (h >= 12 ? '下午 ' : '上午 ') + (h % 12 || 12) + ':' + t[1]; }
        else if (m === 'date_en') { var mo = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; out = mo[d1.getMonth()] + ' ' + d1.getDate() + ', ' + d1.getFullYear() + '\n' + d1.toDateString(); }
        else if (m === 'safe_period') out = '排卵日约：' + dstr(new Date(+d1 + 14 * 86400000)) + '\n易孕期：' + dstr(new Date(+d1 + 9 * 86400000)) + ' ~ ' + dstr(new Date(+d1 + 18 * 86400000)) + '\n（粗略估算，不作医学依据）';
        else if (m === 'sleep') { var st = TT.$('t1').value.split(':'), mins = (+st[0]) * 60 + (+st[1]), r = []; [1.5, 3, 4.5, 6].forEach(function (h) { var a = mins + h * 60; r.push('睡 ' + h + ' 小时 → ' + pad(Math.floor(a / 60) % 24) + ':' + pad(Math.floor(a % 60))); }); out = r.join('\n'); }
        else if (m === 'worldtime') {
          var zones = [['北京', 8], ['东京', 9], ['伦敦', 0], ['纽约', -5], ['洛杉矶', -8], ['悉尼', 10]];
          var t2 = TT.$('t1').value.split(':'), base = (+t2[0]) * 60 + (+t2[1]) - 8 * 60;
          out = zones.map(function (z) { var a = ((base + z[1] * 60) % 1440 + 1440) % 1440; return z[0] + '：' + pad(Math.floor(a / 60)) + ':' + pad(a % 60); }).join('\n');
        }
      } catch (e) { out = '日期无效'; }
      TT.$('out').textContent = out;
    }
    TT.$('go').onclick = run;
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.qa('input,select').forEach(function (el) { el.addEventListener('input', run); el.addEventListener('change', run); });
    run();
  };

  TT.renderers.calendar = function (tool, p) {
    var mode = p.mode || 'calendar';
    var body = '<div class="row">' + TT.field('年份', 'y', String(new Date().getFullYear()), 'number') +
      (mode !== 'leap' ? TT.field('月份', 'm', String(new Date().getMonth() + 1), 'number') : '') +
      (mode === 'zodiac' || mode === 'zodiac_pair' ? TT.field('生日(月-日)', 'md', '08-15') : '') + '</div>' +
      TT.btnRow([['go', '查询', 'primary']]) + '<div class="out mt10" id="out"></div>';
    TT.shell(tool, TT.panel('日历 / 历法查询', body));
    var stars = ['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座'];
    var animals = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
    var stems = '甲乙丙丁戊己庚辛壬癸', branches = '子丑寅卯辰巳午未申酉戌亥';
    var jieqi = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
    TT.$('go').onclick = function () {
      var y = parseInt(TT.$('y').value, 10) || 2026, m = parseInt(TT.$('m') ? TT.$('m').value : 1, 10) || 1, out = '';
      var leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      if (mode === 'calendar' || mode === 'almanac') {
        var first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate();
        out = y + ' 年 ' + m + ' 月（' + (leap ? '闰年' : '平年') + '）\n日 一 二 三 四 五 六\n' + '   '.repeat(first);
        for (var d = 1; d <= days; d++) out += String(d).padStart(2, ' ') + ' ' + ((first + d) % 7 === 0 ? '\n' : '');
        if (mode === 'almanac') out += '\n\n六十甲子：' + stems[(y - 4) % 10] + branches[(y - 4) % 12] + '年\n节气参考：' + jieqi[(m - 1) * 2] + '、' + jieqi[(m - 1) * 2 + 1];
      } else if (mode === 'leap') out = y + ' 年是' + (leap ? '闰年（366 天，2 月 29 天）' : '平年（365 天）');
      else if (mode === 'jieqi') out = y + ' 年二十四节气（约略日期）：\n' + jieqi.map(function (q, i) { return q + '：' + (i < 2 ? 1 : Math.floor(i / 2) + 1) + '月 ' + (i % 2 === 0 ? '5/6' : '20/21') + ' 日'; }).join('\n');
      else if (mode === 'shichen') out = '子 23-1 · 丑 1-3 · 寅 3-5 · 卯 5-7 · 辰 7-9 · 巳 9-11\n午 11-13 · 未 13-15 · 申 15-17 · 酉 17-19 · 戌 19-21 · 亥 21-23';
      else if (mode === 'bazi') out = '干支年：' + stems[(y - 4) % 10] + branches[(y - 4) % 12] + ' · 生肖：' + animals[(y - 4) % 12] + '\n（完整四柱需精确出生年月日时与节气，此处提供年份干支参考）';
      else if (mode === 'zodiac' || mode === 'zodiac_pair') {
        var md = TT.$('md').value.split('-'), mm = +md[0], dd = +md[1];
        var idx = (mm === 1 ? (dd < 20 ? 11 : 0) : (mm === 2 ? (dd < 19 ? 0 : 1) : (mm <= 12 ? Math.min(11, mm - 1 + (dd < 21 ? -1 : 0)) : 11)));
        var sign = stars[(idx + 12) % 12], animal = animals[(y - 4) % 12];
        out = '星座：' + sign + '\n生肖：' + animal + '（按年份 ' + y + '）';
        if (mode === 'zodiac_pair') out += '\n配对参考：与火象（白羊/狮子/射手）通常热情主动，与土象（金牛/处女/摩羯）偏稳重务实';
      } else if (mode === 'history') {
        var hist = { '01-01': '元旦', '10-01': '国庆节', '12-25': '圣诞节', '05-01': '劳动节', '07-01': '建党节', '08-01': '建军节' };
        out = (m + '月' + ' 日历史参考：' + (hist[pad(m) + '-01'] || '可使用内置节日表查询')) + '\n本地节日数据见「节日大全」工具。';
      }
      TT.$('out').textContent = out;
    };
    TT.$('go').onclick();
  };

  TT.renderers.unix_time = function (tool) {
    TT.shell(tool, TT.panel('Unix 时间戳 ↔ 日期', '<div class="row">' + TT.field('时间戳(秒)', 'ts', String(Math.floor(Date.now() / 1000))) +
      TT.field('日期时间', 'dt', '') + '</div>' + TT.btnRow([['now', '当前时间', 'primary'], ['t2d', '时间戳 → 日期'], ['d2t', '日期 → 时间戳']]) +
      '<div class="out mt10" id="out"></div>'));
    TT.$('now').onclick = function () { TT.$('ts').value = Math.floor(Date.now() / 1000); TT.$('dt').value = new Date().toLocaleString('zh-CN'); TT.$('out').textContent = TT.$('ts').value + '\n' + TT.$('dt').value; };
    TT.$('t2d').onclick = function () { var v = parseFloat(TT.$('ts').value); var d = new Date(v < 1e12 ? v * 1000 : v); TT.$('out').textContent = d.toLocaleString('zh-CN') + '\nISO: ' + d.toISOString(); };
    TT.$('d2t').onclick = function () { var d = new Date(TT.$('dt').value); TT.$('out').textContent = String(Math.floor(d.getTime() / 1000)); };
    TT.$('now').onclick();
  };

  TT.renderers.radix = function (tool) {
    TT.shell(tool, TT.panel('进制转换', '<div class="row">' + TT.field('数值', 'v', '255') + TT.field('原进制', 'from', '10', 'number') +
      TT.field('目标进制', 'to', '16', 'number') + '</div>' + TT.btnRow([['go', '转换', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () {
      var v = parseInt(TT.$('v').value, parseInt(TT.$('from').value, 10) || 10), to = parseInt(TT.$('to').value, 10) || 16;
      TT.$('out').textContent = isNaN(v) ? '输入无效' : v.toString(to).toUpperCase() + '\n二进制：' + v.toString(2) + ' · 八进制：' + v.toString(8) + ' · 十进制：' + v + ' · 十六进制：' + v.toString(16).toUpperCase();
    };
  };

  TT.renderers.checksum = function (tool, p) {
    var alg = p.alg || 'BCC';
    TT.shell(tool, TT.panel(alg + ' 校验（HEX 字节，空格分隔）', TT.area('src', null, '01 03 00 00 00 02', 4) +
      TT.btnRow([['go', '计算', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () {
      try {
        var bytes = TT.$('src').value.split(/[\s,]+/).filter(Boolean).map(function (x) { return parseInt(x, 16); });
        var r = alg === 'BCC' ? bytes.reduce(function (a, b) { return a ^ b; }, 0) : (256 - bytes.reduce(function (a, b) { return (a + b) % 256; }, 0)) % 256;
        TT.$('out').textContent = alg + ' = ' + hex(r) + ' (0x' + hex(r).toUpperCase() + ')';
      } catch (e) { TT.$('out').textContent = '输入格式错误'; }
    };
  };

  TT.renderers.file_hash = function (tool, p) {
    var alg = p.alg || 'ALL';
    TT.shell(tool, TT.panel('本地文件哈希（不上传）', '<div class="drop" id="drop"><b>点击选择文件</b>本地计算 MD5 / SHA1 / SHA256 / SHA512</div>' +
      '<div class="out mt10" id="out"></div>'));
    function calc(file) {
      TT.readFile(file, false).then(function (dataUrl) {
        var b64 = dataUrl.split(',')[1], bytes = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); });
        var words = []; for (var i = 0; i < bytes.length; i++) words.push((bytes[i] >> 24) & 255, (bytes[i] >> 16) & 255, (bytes[i] >> 8) & 255, bytes[i] & 255);
        var w = C.lib.WordArray.create(words, bytes.length);
        var out = '文件：' + file.name + '（' + file.size + ' 字节）\n';
        ['MD5', 'SHA1', 'SHA256', 'SHA512'].forEach(function (a) { if (alg === 'ALL' || alg === a) out += a + '：' + C[a](w).toString() + '\n'; });
        TT.$('out').textContent = out;
      });
    }
    TT.$('drop').onclick = function () { TT.pickFile('*', calc); };
  };

  TT.renderers.numtheory = function (tool, p) {
    var op = p.op || 'prime';
    TT.shell(tool, TT.panel(op === 'prime' ? '生成质数' : (op === 'factor' ? '质因数分解' : (op === 'gcd' ? '最大公约数' : '最小公倍数')),
      '<div class="row">' + (op === 'prime' || op === 'factor' ? TT.field('数值', 'n', op === 'prime' ? '100' : '360', 'number') :
        TT.field('数字 1', 'a', '12', 'number') + TT.field('数字 2', 'b', '18', 'number') + TT.field('更多数字（逗号分隔）', 'c', '')) + '</div>' +
      TT.btnRow([['go', '计算', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
    TT.$('go').onclick = function () {
      var out = '', n = parseInt(TT.$('n') ? TT.$('n').value : 0, 10) || 0;
      if (op === 'prime') {
        var arr = []; for (var i = 2; i <= Math.min(n, 100000); i++) { var ok = true; for (var j = 2; j * j <= i; j++) if (i % j === 0) { ok = false; break; } if (ok) arr.push(i); }
        out = arr.join(', ');
      } else if (op === 'factor') {
        var x = n, fs = []; for (var d = 2; d * d <= x; d++) while (x % d === 0) { fs.push(d); x /= d; } if (x > 1) fs.push(x);
        out = n + ' = ' + fs.join(' × ');
      } else {
        var nums = [parseInt(TT.$('a').value, 10), parseInt(TT.$('b').value, 10)].concat((TT.$('c').value || '').split(/[,，\s]+/).filter(Boolean).map(Number));
        nums = nums.filter(function (v) { return v > 0; });
        var g = nums.reduce(gcd);
        var l = nums.reduce(function (a, b) { return a / gcd(a, b) * b; });
        out = (op === 'gcd' ? '最大公约数：' + g : '最小公倍数：' + l);
      }
      TT.$('out').textContent = out;
    };
  };

  TT.renderers.chmod = function (tool) {
    TT.shell(tool, TT.panel('Linux chmod 权限计算', '<div class="row">' +
      ['所属用户', '所属组', '其他用户'].map(function (l, i) { return '<label>' + l + '</label>' + TT.select('p' + i, [[7, '7 rwx'], [6, '6 rw-'], [5, '5 r-x'], [4, '4 r--'], [3, '3 -wx'], [2, '2 -w-'], [1, '1 --x'], [0, '0 ---']], [7, 5, 5][i]); }).join('') +
      '</div><div class="result mt10" id="res"></div>'));
    function run() {
      var a = +TT.$('p0').value, b = +TT.$('p1').value, c = +TT.$('p2').value;
      TT.$('res').textContent = '' + a + b + c + '  ' + [a, b, c].map(function (n) { return (n & 4 ? 'r' : '-') + (n & 2 ? 'w' : '-') + (n & 1 ? 'x' : '-'); }).join('') + '   chmod ' + a + b + c + ' <file>';
    }
    TT.qa('select').forEach(function (s) { s.onchange = run; }); run();
  };

  TT.renderers.subnet = function (tool, p) {
    var v6 = p.ipv6;
    TT.shell(tool, TT.panel(v6 ? 'IPv6 地址本地解析' : 'IPv4 子网掩码计算',
      '<div class="row">' + TT.field(v6 ? 'IPv6 地址' : 'IP 地址', 'ip', v6 ? '2001:db8::1/64' : '192.168.1.10/24') + '</div>' +
      TT.btnRow([['go', '计算', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = TT.$('ip').value.trim(), out = '';
      try {
        if (v6) {
          var parts = s.split('/'), addr = parts[0], prefix = +(parts[1] || 64);
          out = '地址：' + addr + '\n前缀长度：/' + prefix + '\n地址类型：' + (addr === '::1' ? '回环地址' : (/^fe80/i.test(addr) ? '链路本地' : (/^fc|^fd/i.test(addr) ? '唯一本地' : '全局单播/其他')));
        } else {
          var m = s.match(/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/); if (!m) throw new Error('格式应为 192.168.1.10/24');
          var ip = m[1].split('.').map(Number), bits = m[2] == null ? 24 : +m[2];
          if (ip.some(function (x) { return x > 255; }) || bits < 0 || bits > 32) throw new Error('数值越界');
          var mask = [];
          for (var i = 0; i < 4; i++) { var n = Math.max(0, Math.min(8, bits - i * 8)); mask.push((0xFF << (8 - n)) & 0xFF); }
          var net = ip.map(function (x, i) { return x & mask[i]; });
          var bcast = net.map(function (x, i) { return x | (~mask[i] & 255); });
          out = 'IP：' + ip.join('.') + '\n子网掩码：' + mask.join('.') + ' (/' + bits + ')\n网络地址：' + net.join('.') + '\n广播地址：' + bcast.join('.') + '\n可用主机数：' + Math.max(0, Math.pow(2, 32 - bits) - 2) + '\n地址类别：' + (ip[0] < 128 ? 'A' : ip[0] < 192 ? 'B' : ip[0] < 224 ? 'C' : ip[0] < 240 ? 'D(组播)' : 'E(保留)');
        }
      } catch (e) { out = '出错：' + e.message; }
      TT.$('out').textContent = out;
    };
  };

  TT.renderers.ip_conv = function (tool) {
    TT.shell(tool, TT.panel('IPv4 ↔ 32 位整数', '<div class="row">' + TT.field('IPv4 或整数', 'v', '192.168.1.1') + '</div>' +
      TT.btnRow([['go', '转换', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = TT.$('v').value.trim(), out;
      if (s.indexOf('.') >= 0) {
        var p = s.split('.').map(Number);
        out = '整数（无符号）：' + (((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0);
      } else { var n = parseInt(s, 10) >>> 0; out = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
      TT.$('out').textContent = out;
    };
  };

  TT.renderers.game24 = function (tool) {
    TT.shell(tool, TT.panel('24 点求解器（输入 4 个 1~13 的数字）', '<div class="row">' +
      [0, 1, 2, 3].map(function (i) { return TT.field('数字 ' + (i + 1), 'n' + i, [3, 4, 6, 8][i], 'number'); }).join('') + '</div>' +
      TT.btnRow([['go', '求解', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () {
      var nums = [0, 1, 2, 3].map(function (i) { return parseFloat(TT.$('n' + i).value); });
      function solve(list) {
        if (list.length === 1) return Math.abs(list[0].v - 24) < 1e-6 ? list[0].e : null;
        for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
          var a = list[i], b = list[j], rest = list.filter(function (_, k) { return k !== i && k !== j; });
          var ops = [['+', a.v + b.v], ['-', a.v - b.v], ['-', b.v - a.v], ['*', a.v * b.v]];
          if (Math.abs(b.v) > 1e-9) ops.push(['/', a.v / b.v]);
          if (Math.abs(a.v) > 1e-9) ops.push(['/', b.v / a.v]);
          for (var k = 0; k < ops.length; k++) {
            var r = solve(rest.concat([{ v: ops[k][1], e: '(' + a.e + ops[k][0] + b.e + ')' }]));
            if (r) return r;
          }
        }
        return null;
      }
      var res = solve(nums.map(function (n) { return { v: n, e: String(n) }; }));
      TT.$('out').textContent = res ? res.replace(/^\((.*)\)$/, '$1') + ' = 24' : '无解（可换一组数字）';
    };
  };

  TT.renderers.planet = function (tool) {
    var g = { 水星: 0.38, 金星: 0.91, 地球: 1, 火星: 0.38, 木星: 2.53, 土星: 1.07, 天王星: 0.89, 海王星: 1.14, 月球: 0.17 };
    TT.shell(tool, TT.panel('地球体重 → 各行星体重', '<div class="row">' + TT.field('地球体重(kg)', 'w', '60', 'number') + '</div>' + TT.btnRow([['go', '计算', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () { var w = parseFloat(TT.$('w').value) || 0; TT.$('out').textContent = Object.keys(g).map(function (k) { return k + '：' + (w * g[k]).toFixed(2) + ' kg'; }).join('\n'); };
  };

  TT.renderers.kinship = function (tool) {
    TT.shell(tool, TT.panel('亲戚称呼计算器', '<div class="row">' + TT.select('who', ['爸爸', '妈妈', '爷爷', '奶奶', '外公', '外婆', '哥哥', '姐姐', '弟弟', '妹妹']) +
      TT.select('rel', ['的爸爸', '的妈妈', '的哥哥', '的姐姐', '的弟弟', '的妹妹', '的儿子', '的女儿', '的老公', '的老婆']) + '</div>' +
      TT.btnRow([['go', '称呼', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    var M = {
      '爸爸的爸爸': '爷爷', '爸爸的妈妈': '奶奶', '爸爸的哥哥': '伯伯', '爸爸的弟弟': '叔叔', '爸爸的姐姐': '姑妈', '爸爸的妹妹': '姑妈',
      '妈妈的爸爸': '外公', '妈妈的妈妈': '外婆', '妈妈的哥哥': '舅舅', '妈妈的弟弟': '舅舅', '妈妈的姐姐': '姨妈', '妈妈的妹妹': '姨妈',
      '爷爷的爸爸': '曾祖父', '爷爷的妈妈': '曾祖母', '奶奶的爸爸': '曾外祖父', '奶奶的妈妈': '曾外祖母',
      '哥哥的爸爸': '爸爸', '姐姐的妈妈': '妈妈', '弟弟的爸爸': '爸爸', '妹妹的妈妈': '妈妈',
      '爸爸的儿子': '自己/兄弟', '爸爸的女儿': '自己/姐妹', '妈妈的儿子': '自己/兄弟', '妈妈的女儿': '自己/姐妹',
      '爸爸的老婆': '妈妈', '妈妈的老公': '爸爸'
    };
    TT.$('go').onclick = function () { var k = TT.$('who').value + TT.$('rel').value; TT.$('out').textContent = M[k] || '可拆分逐级称呼（如「爸爸的爸爸」→ 爷爷）'; };
  };

  TT.renderers.idcard = function (tool) {
    TT.shell(tool, TT.panel('中国居民身份证号本地解析（仅格式与公开编码Rules）',
      TT.field('18 位身份证号', 'id', '110101199001011234') + TT.btnRow([['go', '解析', 'primary']]) + '<div class="out mt10" id="out"></div>'));
    var prov = { 11: '北京', 12: '天津', 13: '河北', 14: '山西', 15: '内蒙古', 21: '辽宁', 22: '吉林', 23: '黑龙江', 31: '上海', 32: '江苏', 33: '浙江', 34: '安徽', 35: '福建', 36: '江西', 37: '山东', 41: '河南', 42: '湖北', 43: '湖南', 44: '广东', 45: '广西', 46: '海南', 50: '重庆', 51: '四川', 52: '贵州', 53: '云南', 54: '西藏', 61: '陕西', 62: '甘肃', 63: '青海', 64: '宁夏', 65: '新疆', 71: '中国台湾', 81: '中国香港', 82: '中国澳门' };
    TT.$('go').onclick = function () {
      var s = TT.$('id').value.trim();
      if (!/^\d{17}[\dXx]$/.test(s)) { TT.$('out').textContent = '格式不正确（需 18 位）'; return; }
      var w = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2], chk = '10X98765432';
      var sum = 0; for (var i = 0; i < 17; i++) sum += (+s[i]) * w[i];
      var valid = chk[sum % 11] === s[17].toUpperCase();
      var birth = s.slice(6, 10) + '-' + s.slice(10, 12) + '-' + s.slice(12, 14);
      TT.$('out').textContent = '校验位：' + (valid ? '通过' : '不通过') + '\n省级编码：' + (prov[s.slice(0, 2)] || '未知') + '\n出生日期：' + birth + '\n顺序码：' + s.slice(14, 17) + '（第 17 位' + (+s[16] % 2 ? '男' : '女') + '）';
    };
  };

  TT.renderers.keycode = function (tool) {
    TT.shell(tool, TT.panel('按下任意键查看 key / code / keyCode',
      '<div class="result center" id="key">请按键…</div><div class="out mt10" id="out"></div>'));
    document.addEventListener('keydown', function (e) {
      TT.$('key').textContent = e.key;
      TT.$('out').textContent = 'key：' + e.key + '\ncode：' + e.code + '\nkeyCode：' + e.keyCode + '\nctrlKey：' + e.ctrlKey + ' · shiftKey：' + e.shiftKey + ' · altKey：' + e.altKey;
    });
  };
})(window.TT);
