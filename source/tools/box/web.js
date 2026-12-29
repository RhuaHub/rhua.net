window.TT = window.TT || {};
(function (TT) {
  function localIP() {
    return new Promise(function (res) {
      if (!window.RTCPeerConnection) return res('—');
      var pc = new RTCPeerConnection({ iceServers: [] }), found = false;
      pc.createDataChannel('');
      pc.onicecandidate = function (e) {
        if (!e.candidate || found) return;
        var m = e.candidate.candidate.match(/([0-9]{1,3}(?:\.[0-9]{1,3}){3})/);
        if (m && !/^127\./.test(m[1])) { found = true; res(m[1]); pc.close(); }
      };
      pc.createOffer().then(function (o) { pc.setLocalDescription(o); }).catch(function () { res('—'); });
      setTimeout(function () { if (!found) res('—'); }, 1200);
    });
  }
  var SPIDERS = [
    ['Baiduspider', '百度 spider'], ['Googlebot', 'Google 爬虫'], ['bingbot', 'Bing 爬虫'],
    ['Sogou', '搜狗 spider'], ['360Spider', '360 爬虫'], ['YisouSpider', '神马/宜搜爬虫'],
    ['Bytespider', '字节跳动爬虫'], ['YandexBot', 'Yandex 爬虫'], ['Facebot', 'Facebook 爬虫'],
    ['Twitterbot', 'Twitter 爬虫'], ['AhrefsBot', 'Ahrefs SEO 爬虫'], ['SemrushBot', 'Semrush 爬虫']
  ];

  TT.renderers.web_info = function (tool) {
    TT.shell(tool, TT.panel('浏览器与本机环境（只读，不联网）', '<div class="out" id="out"></div>' +
      TT.btnRow([['ip', '获取本机局域网 IP'], ['cp', '复制']])));
    function info(ip) {
      var s = [
        'User-Agent：' + navigator.userAgent,
        '语言：' + navigator.language + ' / ' + navigator.languages.join(', '),
        '平台：' + navigator.platform + ' · 硬件并发：' + navigator.hardwareConcurrency + ' 核',
        '内存：' + (navigator.deviceMemory || '—') + ' GB',
        '屏幕：' + screen.width + ' × ' + screen.height + '（可用 ' + screen.availWidth + ' × ' + screen.availHeight + '），DPR ' + devicePixelRatio,
        '视口：' + innerWidth + ' × ' + innerHeight,
        '时区：' + Intl.DateTimeFormat().resolvedOptions().timeZone,
        'Cookie 开启：' + navigator.cookieEnabled + ' · 在线：' + navigator.onLine,
        '本机局域网 IP：' + (ip || '—'),
        '页面地址：' + location.href
      ];
      TT.$('out').textContent = s.join('\n');
    }
    TT.$('ip').onclick = function () { localIP().then(info); };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    info('检测中…'); localIP().then(info);
  };

  TT.renderers.ua_parse = function (tool) {
    TT.shell(tool, TT.panel('User-Agent 解析', TT.area('src', null, navigator.userAgent, 4) +
      TT.btnRow([['go', '解析', 'primary'], ['cp', '复制']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var ua = TT.$('src').value;
      var browser = '未知';
      if (/Edg\//.test(ua)) browser = 'Microsoft Edge ' + (ua.match(/Edg\/([\d.]+)/) || [])[1];
      else if (/Chrome\//.test(ua) && !/Chromium/.test(ua)) browser = 'Chrome ' + (ua.match(/Chrome\/([\d.]+)/) || [])[1];
      else if (/Firefox\//.test(ua)) browser = 'Firefox ' + (ua.match(/Firefox\/([\d.]+)/) || [])[1];
      else if (/Safari\//.test(ua)) browser = 'Safari ' + (ua.match(/Version\/([\d.]+)/) || [])[1];
      var os = /Windows NT 10/.test(ua) ? 'Windows 10/11' : /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '未知';
      var bot = SPIDERS.filter(function (s) { return ua.toLowerCase().indexOf(s[0].toLowerCase()) >= 0; }).map(function (s) { return s[0] + '（' + s[1] + '）'; });
      TT.$('out').textContent = '浏览器：' + browser + '\n操作系统：' + os + '\n设备类型：' + (/Mobile|iPhone|Android/.test(ua) ? '移动设备' : '桌面设备') +
        '\n爬虫识别：' + (bot.length ? bot.join(', ') : '否') + '\n引擎：' + (ua.match(/(AppleWebKit|Gecko|Presto)\/[\d.]+/) || ['—'])[0];
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('go').onclick();
  };

  TT.renderers.ua_sim = function (tool) {
    TT.shell(tool, TT.panel('模拟蜘蛛 UA 查看本地页面', TT.field('User-Agent', 'ua', 'Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)') +
      TT.area('src', '本地测试 HTML', '<h1>UA 测试</h1><p id="u"></p>', 4) +
      TT.btnRow([['go', '在沙箱中模拟', 'primary']]) + '<iframe id="fr" style="width:100%;height:180px;border:1px solid var(--line);border-radius:8px;margin-top:10px"></iframe>'));
    TT.$('go').onclick = function () {
      var html = TT.$('src').value, ua = TT.$('ua').value.replace(/"/g, '\\"');
      var inject = '<script>try{Object.defineProperty(navigator,"userAgent",{get:function(){return "' + ua + '"}});document.getElementById("u").textContent=navigator.userAgent;}catch(e){}<\/script>';
      TT.$('fr').srcdoc = html.replace(/<\/body>/i, inject + '</body>');
    };
    TT.$('go').onclick();
  };

  TT.renderers.local_dns = function (tool, p) {
    var kind = p.kind || 'dns';
    var conf = {
      dns: ['域名解析记录查询（生成本地命令）', 'example.com', 'dig example.com A +short\nnslookup example.com'],
      whois: ['WHOIS 查询（生成本地命令）', 'example.com', 'whois example.com'],
      ssl: ['SSL 证书检测（生成本地命令）', 'example.com', 'echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -dates -issuer -subject'],
      ftp: ['FTP 连接辅助', 'ftp.example.com', 'ftp ftp.example.com'],
      myip: ['本机网络信息', '', ''],
      spider_check: ['IP / UA 蜘蛛识别（本地日志解析）', '', '']
    }[kind] || ['本地网络工具', '', ''];
    var body = '';
    if (kind === 'spider_check') body = TT.area('src', '粘贴访问日志或 User-Agent（每行一条）', '66.249.66.1 - - [29/Dec/2026] "GET /" "Mozilla/5.0 (compatible; Googlebot/2.1)"', 6) +
      TT.btnRow([['go', '识别蜘蛛', 'primary'], ['cp', '复制结果']]);
    else if (kind === 'myip') body = '<div class="out" id="out">检测中…</div>';
    else body = '<div class="row">' + TT.field('目标域名/主机', 'host', conf[1]) + '</div>' +
      TT.btnRow([['go', '生成命令', 'primary'], ['cp', '复制']]) + '<div class="out mt10" id="out"></div>' +
      '<p class="note">浏览器沙箱不能直接发起 DNS/WHOIS/SSL 探测；此处生成本机可直接执行的命令，避免依赖第三方查询 API。</p>';
    if (kind !== 'myip') body += '<div class="out mt10" id="res"></div>';
    TT.shell(tool, TT.panel(conf[0], body));
    if (kind === 'myip') {
      localIP().then(function (ip) { TT.$('out').textContent = '本机局域网 IP：' + ip + '\n（公网 IP 需在终端执行 curl ifconfig.me 查看，本工具不请求外部服务）'; });
      return;
    }
    if (kind === 'spider_check') {
      TT.$('go').onclick = function () {
        var lines = TT.$('src').value.split(/\r?\n/).filter(Boolean);
        TT.$('res').textContent = lines.map(function (l, i) {
          var hit = SPIDERS.filter(function (s) { return l.toLowerCase().indexOf(s[0].toLowerCase()) >= 0; });
          return '第 ' + (i + 1) + ' 条：' + (hit.length ? '识别为 ' + hit.map(function (x) { return x[0] + '(' + x[1] + ')'; }).join('、') : '普通访问 / 未识别蜘蛛');
        }).join('\n');
      };
      TT.$('cp').onclick = function () { TT.copy(TT.$('res').textContent); };
      TT.$('go').onclick(); return;
    }
    TT.$('go').onclick = function () {
      var h = TT.$('host').value.trim();
      TT.$('out').textContent = conf[2].replace(/example\.com/g, h || 'example.com');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('go').onclick();
  };

  TT.renderers.html_preview = function (tool) {
    TT.shell(tool, TT.panel('HTML 实时预览（沙箱 iframe）', TT.area('src', null, '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:20px"><h1 style="color:#c2913e">Hello 本地预览</h1><p>改动即时生效</p></body></html>', 10) +
      TT.btnRow([['go', '刷新预览', 'primary'], ['dl', '下载 HTML']]) +
      '<iframe id="fr" sandbox="allow-scripts" style="width:100%;height:260px;border:1px solid var(--line);border-radius:8px;margin-top:10px"></iframe>'));
    function run() { TT.$('fr').srcdoc = TT.$('src').value; }
    TT.$('go').onclick = run;
    TT.$('src').addEventListener('input', run);
    TT.$('dl').onclick = function () { TT.download(TT.$('src').value, 'preview.html', 'text/html'); };
    run();
  };

  TT.renderers.js_run = function (tool) {
    TT.shell(tool, TT.panel('JS 代码调试（iframe 沙箱执行，捕获 console / error）',
      TT.area('src', null, 'console.log("Hello 本地工具箱");\nconsole.log(1 + 2);', 9) +
      TT.btnRow([['go', '运行', 'primary'], ['clear', '清空日志']]) +
      '<div class="out mt10" id="out"></div>'));
    TT.$('go').onclick = function () {
      var code = TT.$('src').value.replace(/<\/script>/gi, '<\\/script>');
      TT.$('fr').srcdoc = '<script>[' +
        '["log","info","warn","error"]' +
        '].forEach(function(k){var o=console[k];console[k]=function(){parent.postMessage({type:"console",level:k,text:Array.from(arguments).map(String).join(" ")},"*");o.apply(console,arguments);}});' +
        'window.onerror=function(m){parent.postMessage({type:"console",level:"error",text:String(m)},"*");};' +
        'try{' + code + '}catch(e){parent.postMessage({type:"console",level:"error",text:e.toString()},"*");}' +
        '<\/script>';
    };
    window.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'console') TT.$('out').textContent += '[' + e.data.level + '] ' + e.data.text + '\n';
    });
    TT.$('clear').onclick = function () { TT.$('out').textContent = ''; };
    var fr = document.createElement('iframe'); fr.id = 'fr'; fr.style.cssText = 'display:none'; document.body.appendChild(fr);
    TT.$('go').onclick();
  };

  TT.renderers.cookie_tool = function (tool) {
    TT.shell(tool, TT.panel('Cookie 字符串处理', TT.area('src', '粘贴 document.cookie 字符串', 'a=1; b=hello%20world; token=abc123', 5) +
      TT.btnRow([['parse', '解析为 JSON', 'primary'], ['js', '生成写入代码'], ['cp', '复制']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    function obj() { var o = {}; TT.$('src').value.split(/;\s*/).filter(Boolean).forEach(function (p) { var i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }); return o; }
    TT.$('parse').onclick = function () { TT.$('out').textContent = JSON.stringify(obj(), null, 2); };
    TT.$('js').onclick = function () { var o = obj(); TT.$('out').textContent = Object.keys(o).map(function (k) { return 'document.cookie = ' + JSON.stringify(k + '=' + o[k] + '; path=/; SameSite=Lax'); }).join('\n'); };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  TT.renderers.refresh_page = function (tool) {
    TT.shell(tool, TT.panel('网页定时刷新预览', '<div class="row">' + TT.field('目标网址', 'url', '', 'url') +
      TT.field('间隔(秒)', 'sec', '10', 'number') + '</div>' + TT.btnRow([['start', '开始', 'primary'], ['stop', '停止']]) +
      '<div class="out mt10" id="out">请输入目标网址后点击开始</div><iframe id="fr" style="width:100%;height:320px;border:1px solid var(--line);border-radius:8px;margin-top:10px"></iframe>'));
    var t;
    TT.$('start').onclick = function () {
      var u = TT.$('url').value.trim();
      if (!u) { TT.$('out').textContent = '请先输入目标网址'; return; }
      clearInterval(t); var s = Math.max(1, +TT.$('sec').value || 10);
      TT.$('fr').src = u; TT.$('out').textContent = '每 ' + s + ' 秒刷新';
      t = setInterval(function () { TT.$('fr').src = u; }, s * 1000);
    };
    TT.$('stop').onclick = function () { clearInterval(t); TT.$('out').textContent = '已停止'; };
  };

  TT.renderers.responsive_check = function (tool) {
    var demo = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>' +
      'body{margin:0;font:14px/1.6 sans-serif;padding:16px;background:#faf8f4;color:#2c2823}' +
      '.box{background:#fff;border:1px solid #e8e0d2;border-radius:8px;padding:12px;margin-bottom:10px}' +
      '@media(min-width:600px){.wrap{display:flex;gap:10px}.box{flex:1;margin-bottom:0}}</style></head>' +
      '<body><div class="wrap"><div class="box"><h3>本地示例</h3><p>输入你自己的网址后加载目标页面；留空则显示此本地响应式示例。</p></div>' +
      '<div class="box"><h3>多断点预览</h3><p>375 / 768 / 1280px 三档宽度同步对比。</p></div></div></body></html>';
    TT.shell(tool, TT.panel('网站自适应多分辨率预览', '<div class="row">' + TT.field('目标网址（留空显示本地示例）', 'url', '', 'url') + '</div>' +
      TT.btnRow([['go', '加载', 'primary']]) +
      '<div class="grid2 mt10">' + [375, 768, 1280].map(function (w) {
        return '<div><b>' + w + 'px</b><iframe style="width:100%;height:280px;border:1px solid var(--line);border-radius:8px" id="f' + w + '"></iframe></div>';
      }).join('') + '</div>'));
    function load() {
      var u = TT.$('url').value.trim();
      [375, 768, 1280].forEach(function (w) {
        var fr = TT.$('f' + w);
        if (u) { fr.srcdoc = ''; fr.src = u; }
        else { fr.removeAttribute('src'); fr.srcdoc = demo; }
      });
    }
    TT.$('go').onclick = load;
    load();
  };

  TT.renderers.htaccess = function (tool) {
    TT.shell(tool, TT.panel('Apache .htaccess → Nginx 规则转换', TT.area('src', null, 'RewriteEngine On\nRewriteRule ^old/(.*)$ /new/$1 [R=301,L]\nRedirect 301 /about /about-us', 7) +
      TT.btnRow([['go', '转换', 'primary'], ['cp', '复制']])) + TT.panel('Nginx 配置', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var out = [];
      TT.$('src').value.split(/\r?\n/).forEach(function (l) {
        l = l.trim();
        var rw = l.match(/^RewriteRule\s+(\S+)\s+(\S+)(?:\s+\[(.*)\])?/i);
        if (rw) {
          var pat = rw[1].replace(/^\^/, '').replace(/\$$/, ''), to = rw[2], fl = (rw[3] || '').toUpperCase();
          out.push('rewrite ^/' + pat + '$ ' + to.replace(/^\//, '/') + (fl.indexOf('R=301') >= 0 ? ' permanent;' : ' last;'));
        } else {
          var rd = l.match(/^Redirect\s+(\d+)?\s*(\S+)\s+(\S+)/i);
          if (rd) out.push('location ' + rd[2] + ' { return ' + (rd[1] || '301') + ' ' + rd[3] + '; }');
        }
      });
      TT.$('out').textContent = out.length ? out.join('\n') : '未识别到 RewriteRule / Redirect 规则';
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  TT.renderers.ws_test = function (tool) {
    TT.shell(tool, TT.panel('WebSocket 本地调试客户端', '<div class="row">' + TT.field('WebSocket 地址', 'url', 'ws://127.0.0.1:8080') + '</div>' +
      TT.btnRow([['conn', '连接', 'primary'], ['close', '断开']]) +
      '<div class="row mt10">' + TT.field('发送消息', 'msg', 'Hello') + '<button class="btn" id="send">发送</button></div>' +
      '<div class="out mt10" id="out"></div>'));
    var ws;
    function log(s) { TT.$('out').textContent += s + '\n'; }
    TT.$('conn').onclick = function () {
      try {
        ws = new WebSocket(TT.$('url').value);
        ws.onopen = function () { log('[open] 已连接'); };
        ws.onmessage = function (e) { log('[recv] ' + e.data); };
        ws.onerror = function () { log('[error] 连接失败'); };
        ws.onclose = function () { log('[close] 已断开'); };
      } catch (e) { log('出错：' + e.message); }
    };
    TT.$('send').onclick = function () { if (ws && ws.readyState === 1) { ws.send(TT.$('msg').value); log('[send] ' + TT.$('msg').value); } else log('请先连接'); };
    TT.$('close').onclick = function () { if (ws) ws.close(); };
  };
})(window.TT);
