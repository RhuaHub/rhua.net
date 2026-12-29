window.TT = window.TT || {};
(function (TT) {
  /* ---------- 图片处理（Canvas 本地执行） ---------- */
  TT.renderers.image_op = function (tool, p) {
    var op = p.op || 'generic';
    var needsFile = ['to_base64', 'compress', 'grid', 'splice', 'rotate', 'flip', 'avatar_flag', 'rand_avatar',
      'poster', 'avatar_pendant', 'watermark', 'leica', 'format', 'exif_read', 'exif_write', 'dpi', 'exif_strip',
      'filter', 'gif_frames', 'gif_scale', 'gif_make', 'grayscale', 'to_svg', 'svg2png'].indexOf(op) >= 0;
    var body = '';
    if (op === 'from_base64') body = TT.area('src', 'Base64（可含 data:image/... 前缀）', '', 5) + TT.btnRow([['go', '生成图片', 'primary'], ['dl', '下载']]);
    else if (op === 'placeholder') body = '<div class="row">' + TT.field('宽', 'w', '600', 'number') + TT.field('高', 'h', '400', 'number') + TT.field('文字', 't', 'Placeholder') + TT.field('背景', 'bg', '#e9e2d4') + '</div>' + TT.btnRow([['go', '生成', 'primary'], ['dl', '下载 PNG']]);
    else if (op === 'code2img') body = TT.area('src', '文字内容', 'Hello 本地工具箱', 4) + '<div class="row">' + TT.field('字号', 'fs', '36', 'number') + TT.field('颜色', 'fg', '#9c6f22') + TT.field('背景', 'bg', '#fbf3e4') + '</div>' + TT.btnRow([['go', '生成', 'primary'], ['dl', '下载 PNG']]);
    else if (op === 'svg2png') body = TT.area('src', 'SVG 代码', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#c2913e"/><text x="100" y="55" fill="#fff" font-size="20" text-anchor="middle">SVG</text></svg>', 6) + TT.btnRow([['go', '转 PNG', 'primary'], ['dl', '下载 PNG']]);
    else if (needsFile) body = '<div class="drop" id="drop"><b>点击选择图片文件</b>本地处理，不上传任何服务器</div>' +
      (['compress', 'rotate', 'flip', 'watermark', 'leica', 'format', 'filter', 'grid', 'splice', 'dpi', 'poster', 'avatar_flag', 'avatar_pendant', 'gif_scale', 'gif_frames', 'gif_make'].indexOf(op) >= 0 ?
        '<div class="row mt10">' + TT.field('质量/参数', 'q', op === 'compress' ? '0.6' : (op === 'rotate' ? '90' : (op === 'grid' ? '3' : (op === 'format' ? 'image/webp' : '10')))) + '</div>' : '') +
      (['watermark', 'leica', 'poster', 'avatar_flag', 'avatar_pendant'].indexOf(op) >= 0 ? '<div class="row">' + TT.field('文字/水印', 'txt', '本地工具箱') + '</div>' : '');
    else body = TT.area('src', '文本内容', '', 5) + TT.btnRow([['go', '处理', 'primary']]);
    TT.shell(tool, TT.panel('图片处理 · ' + op, body) +
      '<div id="prev" class="mt10"></div><div class="out mt10" id="out"></div>');

    function showCanvas(cv) { TT.$('prev').innerHTML = '<img class="preview" src="' + cv.toDataURL('image/png') + '" id="resultimg">'; }
    function finish(cv, type, quality, name) {
      showCanvas(cv);
      var b = cv.toDataURL(type || 'image/png', quality);
      TT.$('out').textContent = '处理完成，尺寸 ' + cv.width + ' × ' + cv.height;
      TT.$('dl').onclick = function () {
        var a = document.createElement('a'); a.href = b; a.download = name || ('result.' + (type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : 'png'));
        document.body.appendChild(a); a.click(); a.remove();
      };
    }
    if (op === 'from_base64') {
      TT.$('go').onclick = function () {
        var v = TT.$('src').value.trim(), img = new Image();
        img.onload = function () { var c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); finish(c); };
        img.onerror = function () { TT.$('out').textContent = 'Base64 无效'; };
        img.src = v.indexOf('data:') === 0 ? v : 'data:image/png;base64,' + v;
      };
    } else if (op === 'placeholder') {
      TT.$('go').onclick = function () {
        var w = +TT.$('w').value || 600, h = +TT.$('h').value || 400, c = document.createElement('canvas');
        c.width = w; c.height = h; var x = c.getContext('2d');
        x.fillStyle = TT.$('bg').value; x.fillRect(0, 0, w, h);
        x.fillStyle = '#8b7d65'; x.font = 'bold ' + Math.floor(Math.min(w, h) / 10) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(TT.$('t').value, w / 2, h / 2); finish(c);
      };
    } else if (op === 'code2img') {
      TT.$('go').onclick = function () {
        var lines = TT.$('src').value.split(/\r?\n/), fs = +TT.$('fs').value || 36, bg = TT.$('bg').value, fg = TT.$('fg').value;
        var c = document.createElement('canvas'), x = c.getContext('2d');
        x.font = 'bold ' + fs + 'px sans-serif';
        var max = Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; }));
        c.width = Math.ceil(max + 60); c.height = lines.length * (fs * 1.5) + 60;
        x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
        x.fillStyle = fg; x.font = 'bold ' + fs + 'px sans-serif'; x.textBaseline = 'top';
        lines.forEach(function (l, i) { x.fillText(l, 30, 30 + i * fs * 1.5); });
        finish(c);
      };
    } else if (op === 'svg2png') {
      TT.$('go').onclick = function () {
        var blob = new Blob([TT.$('src').value], { type: 'image/svg+xml' }), url = URL.createObjectURL(blob);
        TT.loadImage(url).then(function (img) {
          var c = document.createElement('canvas'); c.width = img.width || 300; c.height = img.height || 150;
          c.getContext('2d').drawImage(img, 0, 0); finish(c); URL.revokeObjectURL(url);
        }).catch(function () { TT.$('out').textContent = 'SVG 解析失败'; });
      };
    } else if (needsFile) {
      function handle(file) {
        var reader = new FileReader();
        reader.onload = function () {
          var dataUrl = reader.result;
          if (op === 'to_base64') { TT.$('out').textContent = dataUrl; TT.$('dl').onclick = function () { TT.copy(dataUrl); }; return; }
          if (op === 'exif_read') {
            var bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), function (c) { return c.charCodeAt(0); });
            var dv = new DataView(bytes.buffer), txt = '文件：' + file.name + '（' + file.size + ' 字节）\n';
            if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
              var off = 2;
              while (off < bytes.length - 4) {
                if (bytes[off] !== 0xFF) break;
                var marker = bytes[off + 1], len = dv.getUint16(off + 2);
                if (marker === 0xE1) {
                  txt += 'EXIF 段长度：' + len + ' 字节\n' + Array.from(bytes.slice(off + 4, Math.min(off + 4 + 64, off + len))).map(function (b) { return String.fromCharCode(b); }).join('').replace(/[^\x20-\x7e]/g, '.');
                  break;
                }
                off += 2 + len;
              }
            } else txt += '非 JPEG 文件，无 EXIF 段';
            TT.$('out').textContent = txt; return;
          }
          if (op === 'gif_frames' || op === 'gif_make') {
            if (typeof ImageDecoder === 'undefined') { TT.$('out').textContent = '当前浏览器不支持 ImageDecoder，请将 GIF 分解改用逐帧工具'; return; }
            fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (b) {
              return new ImageDecoder({ data: b, type: 'image/gif' });
            }).then(function (dec) {
              TT.$('out').textContent = 'GIF 帧数：' + dec.tracks.selectedTrack.frameCount;
              dec.tracks.selectedTrack;
            }).catch(function (e) { TT.$('out').textContent = '解析失败：' + e.message; });
            return;
          }
          TT.loadImage(dataUrl).then(function (img) {
            var c = document.createElement('canvas'), x = c.getContext('2d');
            c.width = img.naturalWidth; c.height = img.naturalHeight; x.drawImage(img, 0, 0);
            var q = parseFloat(TT.$('q') ? TT.$('q').value : 0.8), txt = TT.$('txt') ? TT.$('txt').value : '本地工具箱';
            switch (op) {
              case 'compress': finish(c, 'image/jpeg', isNaN(q) ? 0.6 : q, 'compressed.jpg'); break;
              case 'format': {
                var fmt = TT.$('q').value || 'image/webp';
                finish(c, fmt.indexOf('/') ? fmt : 'image/' + fmt, 0.9, 'converted.' + fmt.split('/')[1]); break;
              }
              case 'rotate': {
                var deg = (parseFloat(TT.$('q').value) || 90) % 360, c2 = document.createElement('canvas');
                var rad = deg * Math.PI / 180, w = Math.abs(c.width * Math.cos(rad)) + Math.abs(c.height * Math.sin(rad));
                var h = Math.abs(c.width * Math.sin(rad)) + Math.abs(c.height * Math.cos(rad));
                c2.width = w; c2.height = h; var x2 = c2.getContext('2d');
                x2.translate(w / 2, h / 2); x2.rotate(rad); x2.drawImage(c, -c.width / 2, -c.height / 2);
                finish(c2); break;
              }
              case 'flip': {
                var c3 = document.createElement('canvas'); c3.width = c.width; c3.height = c.height;
                var x3 = c3.getContext('2d'); x3.translate(c.width, 0); x3.scale(-1, 1); x3.drawImage(c, 0, 0);
                finish(c3); break;
              }
              case 'grayscale': {
                var d = x.getImageData(0, 0, c.width, c.height), a = d.data;
                for (var i = 0; i < a.length; i += 4) { var g = a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114; a[i] = a[i + 1] = a[i + 2] = g; }
                x.putImageData(d, 0, 0); finish(c); break;
              }
              case 'filter': {
                var v = parseFloat(TT.$('q').value) || 10;
                x.filter = 'brightness(' + (100 + v) + '%) contrast(' + (100 + v) + '%) saturate(' + (100 + v * 2) + '%)';
                x.drawImage(img, 0, 0); x.filter = 'none'; finish(c); break;
              }
              case 'watermark': case 'leica': case 'poster': case 'avatar_flag': case 'avatar_pendant': {
                x.font = 'bold ' + Math.max(16, Math.floor(c.width / 10)) + 'px sans-serif';
                if (op === 'leica') { x.fillStyle = 'rgba(0,0,0,0.65)'; x.fillRect(12, c.height - 54, 220, 42); x.fillStyle = '#fff'; x.fillText('LEICA · ' + txt, 22, c.height - 26); }
                else if (op === 'avatar_flag' || op === 'avatar_pendant') { x.fillStyle = '#de2910'; x.fillRect(0, 0, c.width, 28); x.fillStyle = '#ffde00'; x.font = 'bold 18px sans-serif'; x.fillText('★ ' + txt, 10, 21); }
                else { x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(c.width - 220, c.height - 46, 210, 34); x.fillStyle = '#c0392b'; x.fillText(txt, c.width - 210, c.height - 22); }
                finish(c); break;
              }
              case 'grid': {
                var n = Math.max(2, Math.min(9, parseInt(TT.$('q').value, 10) || 3)), cw = Math.ceil(c.width / n), ch = Math.ceil(c.height / n), c4 = document.createElement('canvas');
                c4.width = cw; c4.height = ch; c4.getContext('2d').drawImage(c, 0, 0, cw, ch, 0, 0, cw, ch);
                TT.$('out').textContent = '九宫格/多格切图：' + n + ' × ' + n + '，共 ' + (n * n) + ' 块，逐块下载：';
                TT.$('dl').onclick = function () {
                  for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) {
                    var tile = document.createElement('canvas'); tile.width = cw; tile.height = ch;
                    tile.getContext('2d').drawImage(c, col * cw, r * ch, cw, ch, 0, 0, cw, ch);
                    var a = document.createElement('a'); a.href = tile.toDataURL('image/png'); a.download = 'tile_' + (r + 1) + '_' + (col + 1) + '.png'; a.click();
                  }
                };
                showCanvas(c4); break;
              }
              case 'splice': {
                var k = Math.max(2, parseInt(TT.$('q').value, 10) || 2), c5 = document.createElement('canvas');
                c5.width = c.width * k; c5.height = c.height; var x5 = c5.getContext('2d');
                for (var j = 0; j < k; j++) x5.drawImage(c, j * c.width, 0);
                finish(c5); break;
              }
              case 'dpi': {
                TT.$('out').textContent = '像素：' + c.width + ' × ' + c.height + '\n300 DPI 打印尺寸：' + (c.width / 300 * 2.54).toFixed(2) + ' × ' + (c.height / 300 * 2.54).toFixed(2) + ' cm\n150 DPI 打印尺寸：' + (c.width / 150 * 2.54).toFixed(2) + ' × ' + (c.height / 150 * 2.54).toFixed(2) + ' cm';
                showCanvas(c); TT.$('dl').onclick = function () { TT.download(c.toDataURL('image/png'), 'image.png'); }; break;
              }
              case 'exif_write': case 'exif_strip': {
                TT.$('out').textContent = '已通过 Canvas 重绘图片（移除原始 EXIF 元数据）' + (op === 'exif_write' ? '；可在下方下载后自行写入新元数据' : '');
                showCanvas(c); TT.$('dl').onclick = function () { TT.download(c.toDataURL('image/png'), 'clean.png'); }; break;
              }
              case 'to_svg': {
                var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + c.width + '" height="' + c.height + '"><image href="' + c.toDataURL('image/png') + '" width="100%" height="100%"/></svg>';
                TT.$('out').textContent = svg; TT.$('dl').onclick = function () { TT.download(svg, 'image.svg', 'image/svg+xml'); }; break;
              }
              case 'gif_scale': case 'rand_avatar': default: {
                var scale = parseFloat(TT.$('q').value) || 1;
                var c6 = document.createElement('canvas'); c6.width = Math.round(c.width * scale); c6.height = Math.round(c.height * scale);
                c6.getContext('2d').drawImage(c, 0, 0, c6.width, c6.height); finish(c6);
              }
            }
          });
        };
        reader.readAsDataURL(file);
      }
      TT.$('drop').onclick = function () { TT.pickFile('image/*', handle); };
      TT.$('drop').ondragover = function (e) { e.preventDefault(); this.classList.add('over'); };
      TT.$('drop').ondrop = function (e) { e.preventDefault(); this.classList.remove('over'); if (e.dataTransfer.files[0]) handle(e.dataTransfer.files[0]); };
      if (TT.$('go')) TT.$('go').onclick = function () { TT.pickFile('image/*', handle); };
    }
  };

  /* ---------- 颜色工具 ---------- */
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function rgb2hex(r, g, b) { return '#' + [r, g, b].map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join('').toUpperCase(); }
  function rgb2hsv(r, g, b) {
    r /= 255; g /= 255; b /= 255; var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0, s = max ? d / max : 0, v = max;
    if (d) { if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60; else if (max === g) h = ((b - r) / d + 2) * 60; else h = ((r - g) / d + 4) * 60; }
    return [h, s * 100, v * 100];
  }
  function hsv2rgb(h, s, v) {
    s /= 100; v /= 100; var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }
  function rgb2cmyk(r, g, b) {
    r /= 255; g /= 255; b /= 255; var k = 1 - Math.max(r, g, b);
    if (k === 1) return [0, 0, 0, 100];
    return [(1 - r - k) / (1 - k) * 100, (1 - g - k) / (1 - k) * 100, (1 - b - k) / (1 - k) * 100, k * 100];
  }
  function cmyk2rgb(c, m, y, k) {
    c /= 100; m /= 100; y /= 100; k /= 100;
    return [255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k)];
  }
  TT.renderers.color_tool = function (tool, p) {
    var op = p.op || 'convert';
    var inputs = op === 'mix' || op === 'middle' || op === 'match' ?
      '<div class="row">' + TT.field('颜色 1', 'c1', '#c2913e') + '<input type="color" id="p1" value="#c2913e">' +
      TT.field('颜色 2', 'c2', '#376af6') + '<input type="color" id="p2" value="#376af6"></div>' :
      '<div class="row">' + TT.field('HEX 颜色', 'c1', '#c2913e') + '<input type="color" id="p1" value="#c2913e">' +
      (op === 'convert' ? TT.field('R', 'r', '194', 'number') + TT.field('G', 'g', '145', 'number') + TT.field('B', 'b', '62', 'number') +
        TT.field('H', 'h', '35', 'number') + TT.field('S', 's', '68', 'number') + TT.field('V', 'v', '76', 'number') +
        TT.field('C', 'cc', '0', 'number') + TT.field('M', 'mm', '25', 'number') + TT.field('Y', 'yy', '68', 'number') + TT.field('K', 'kk', '24', 'number') : '') + '</div>';
    TT.shell(tool, TT.panel('颜色计算', inputs + TT.btnRow([['go', '计算', 'primary'], ['cp', '复制']]) +
      '<div class="mt10"><span class="colorbox" id="sw1"></span> <span class="colorbox" id="sw2"></span></div>' +
      '<div class="out mt10" id="out"></div>'));
    function run() {
      if (op === 'mix' || op === 'middle' || op === 'match') {
        var a = hex2rgb(TT.$('c1').value), b = hex2rgb(TT.$('c2').value);
        var mix = a.map(function (v, i) { return (v + b[i]) / 2; });
        TT.$('sw1').style.background = TT.$('c1').value; TT.$('sw2').style.background = TT.$('c2').value;
        var dist = Math.sqrt(a.reduce(function (s, v, i) { return s + (v - b[i]) ** 2; }, 0));
        TT.$('out').textContent = '中间色 / 混合色：' + rgb2hex.apply(null, mix) + '  RGB(' + mix.map(Math.round).join(', ') + ')\n色差(欧氏距离)：' + dist.toFixed(1) + ' / 441.7\n匹配度：' + (100 - dist / 441.7 * 100).toFixed(1) + '%';
      } else {
        var hex = TT.$('c1').value.trim(), rgb = hex2rgb(hex), hsv = rgb2hsv.apply(null, rgb), cmyk = rgb2cmyk.apply(null, rgb);
        TT.$('sw1').style.background = hex; TT.$('sw2').style.background = rgb2hex(rgb[0], rgb[1], rgb[2]);
        var out = 'HEX：' + hex.toUpperCase() + '\nRGB：' + rgb.join(', ') + '\nHSV：' + hsv.map(function (v) { return v.toFixed(1); }).join(', ') +
          '\nCMYK：' + cmyk.map(function (v) { return v.toFixed(1); }).join(', ') + '\n相反色：' + rgb2hex(255 - rgb[0], 255 - rgb[1], 255 - rgb[2]);
        if (op === 'opposite') out = '相反色（互补色）：' + rgb2hex(255 - rgb[0], 255 - rgb[1], 255 - rgb[2]);
        TT.$('out').textContent = out;
      }
    }
    TT.qa('input').forEach(function (el) { el.addEventListener('input', function () {
      if (el.id === 'p1') TT.$('c1').value = el.value; if (el.id === 'p2') TT.$('c2').value = el.value; run();
    }); });
    TT.$('go').onclick = run;
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    run();
  };

  TT.renderers.screen_color = function (tool) {
    TT.shell(tool, TT.panel('屏幕颜色拾取',
      '<div class="row"><button class="btn primary" id="pick">' + (window.EyeDropper ? '调用系统取色器 (EyeDropper)' : '使用 Canvas 模拟取色') + '</button>' +
      TT.field('HEX', 'hex', '#c2913e') + '<input type="color" id="c" value="#c2913e"></div>' +
      '<div class="mt10"><span class="colorbox" id="sw" style="width:90px;height:90px"></span></div>' +
      '<div class="out mt10" id="out"></div>'));
    function set(h) { TT.$('hex').value = h; TT.$('c').value = h; TT.$('sw').style.background = h; var r = hex2rgb(h); TT.$('out').textContent = 'HEX：' + h.toUpperCase() + '\nRGB：' + r.join(', ') + '\nHSV：' + rgb2hsv.apply(null, r).map(function (v) { return v.toFixed(1); }).join(', '); }
    TT.$('pick').onclick = async function () {
      if (window.EyeDropper) { try { var r = await new EyeDropper().open(); set(r.sRGBHex); } catch (e) {} }
      else { var c = TT.$('c'); c.click(); }
    };
    TT.$('c').oninput = function () { set(this.value); };
    set('#c2913e');
  };

  TT.renderers.screen_test = function (tool) {
    TT.shell(tool, TT.panel('屏幕检测（纯色 / 灰阶 / 网格）',
      '<div id="screenwrap"><div class="chips" id="cols">' + ['#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#808080', '#ffff00', '#00ffff', '#ff00ff'].map(function (c) {
        return '<button class="chip" data-c="' + c + '" style="background:' + c + ';min-width:50px;height:30px;border:1px solid #ccc"></button>';
      }).join('') + '</div><div class="btns"><button class="btn" id="full">全屏显示</button><button class="btn" id="grid">灰阶/网格</button></div>' +
      '<div id="stage" style="height:300px;margin-top:12px;border:1px solid var(--line);border-radius:8px;background:#808080"></div></div>'));
    var applyColor = TT.debounce(function (c) { TT.$('stage').style.background = c; }, 150);
    TT.$('cols').onclick = function (e) { var b = e.target.closest('[data-c]'); if (b) applyColor(b.dataset.c); };
    TT.$('grid').onclick = TT.debounce(function () {
      TT.$('stage').style.background = 'linear-gradient(90deg,#000,#fff), repeating-linear-gradient(0deg,rgba(255,0,0,.2) 0 1px,transparent 1px 20px)';
    }, 200);
    TT.$('full').onclick = TT.debounce(function () {
      if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
      var el = TT.$('screenwrap');
      if (el.requestFullscreen) el.requestFullscreen().catch(function () { TT.toast('全屏失败，请按 Esc 退出'); });
      else TT.toast('浏览器不支持全屏');
    }, 200);
  };

  TT.renderers.camera_test = function (tool) {
    TT.shell(tool, TT.panel('摄像头测试（本地权限）', TT.btnRow([['start', '开启摄像头', 'primary'], ['snap', '拍照'], ['stop', '关闭']]) +
      '<div class="center mt10"><video id="vid" autoplay playsinline style="max-width:100%;border-radius:8px"></video></div><div id="shot" class="mt10"></div>'));
    var stream;
    TT.$('start').onclick = async function () {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: true }); TT.$('vid').srcObject = stream; }
      catch (e) { TT.toast('无法访问摄像头：' + e.message); }
    };
    TT.$('snap').onclick = function () {
      var v = TT.$('vid'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0); TT.$('shot').innerHTML = '<img class="preview" src="' + c.toDataURL('image/png') + '">';
    };
    TT.$('stop').onclick = function () { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); TT.$('vid').srcObject = null; };
  };

  TT.renderers.mic_test = function (tool) {
    TT.shell(tool, TT.panel('麦克风音量测试', TT.btnRow([['start', '开启麦克风', 'primary'], ['stop', '关闭']]) +
      '<div class="progress mt10"><div id="bar"></div></div><div class="out" id="out">静音</div>'));
    var ctx, stream, raf;
    TT.$('start').onclick = async function () {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        var src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
        var arr = new Uint8Array(an.frequencyBinCount);
        (function loop() { an.getByteTimeDomainData(arr); var s = 0; arr.forEach(function (v) { s += (v - 128) ** 2; }); var rms = Math.sqrt(s / arr.length);
          TT.$('bar').style.width = Math.min(100, rms * 5) + '%'; TT.$('out').textContent = '实时电平：' + rms.toFixed(2);
          raf = requestAnimationFrame(loop); })();
      } catch (e) { TT.toast('无法访问麦克风：' + e.message); }
    };
    TT.$('stop').onclick = function () { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); if (ctx) ctx.close(); TT.$('bar').style.width = '0'; };
  };

  TT.renderers.keyboard_test = function (tool) {
    TT.shell(tool, TT.panel('键盘按键测试', '<div class="result center" id="last">请按下任意键</div>' +
      '<div class="chips mt10" id="history"></div>'));
    var hist = [];
    document.addEventListener('keydown', function (e) {
      TT.$('last').textContent = e.key + '  (' + e.code + ')';
      hist.unshift(e.key === ' ' ? 'Space' : e.key); hist = hist.slice(0, 40);
      TT.$('history').innerHTML = hist.map(function (k) { return '<span class="chip">' + TT.esc(k) + '</span>'; }).join('');
    });
  };

  TT.renderers.marquee = function (tool) {
    TT.shell(tool, TT.panel('手持弹幕', '<div id="screenwrap">' + TT.field('弹幕文字', 'txt', '欢迎使用本地工具箱 👋') +
      '<div class="row mt10">' + TT.field('字号(px)', 'fs', '56', 'number') + TT.field('速度(秒)', 'sp', '8', 'number') + TT.field('颜色', 'col', '#c2913e') + '</div>' +
      TT.btnRow([['go', '开始', 'primary'], ['full', '全屏展示']]) +
      '<div id="stage" style="overflow:hidden;white-space:nowrap;background:#1d1b18;border-radius:10px;height:180px;margin-top:12px;display:flex;align-items:center">' +
      '<div id="mv" style="color:#c2913e;font-weight:700;padding-left:100%">欢迎使用本地工具箱 👋</div></div></div>'));
    function run() {
      var el = TT.$('mv'); el.textContent = TT.$('txt').value; el.style.fontSize = (parseFloat(TT.$('fs').value) || 56) + 'px';
      el.style.color = TT.$('col').value; el.style.animation = 'none'; void el.offsetWidth;
      el.style.animation = 'ttmarquee ' + (parseFloat(TT.$('sp').value) || 8) + 's linear infinite';
      var st = TT.$('st_marquee'); if (st) st.remove();
      st = document.createElement('style'); st.id = 'st_marquee';
      st.textContent = '@keyframes ttmarquee{from{transform:translateX(0)}to{transform:translateX(-200%)}}';
      document.head.appendChild(st);
    }
    TT.$('go').onclick = TT.debounce(run, 200);
    TT.$('full').onclick = TT.debounce(function () {
      if (document.fullscreenElement) { document.exitFullscreen().catch(function () {}); return; }
      var el = TT.$('screenwrap');
      if (el.requestFullscreen) el.requestFullscreen().catch(function () { TT.toast('全屏失败，请按 Esc 退出'); });
      else TT.toast('浏览器不支持全屏');
    }, 200);
    run();
  };

  TT.renderers.whiteboard = function (tool, p) {
    TT.shell(tool, TT.panel('在线白板（本地绘制）',
      '<div class="row">' + TT.field('画笔颜色', 'col', '#c2913e') + TT.field('粗细', 'lw', '3', 'number') +
      TT.btnRow([['clear', '清空'], ['dl', '下载 PNG']]) + '</div>' +
      '<canvas id="wb" width="960" height="480" style="touch-action:none;cursor:crosshair;background:#fff"></canvas>'));
    var cv = TT.$('wb'), ctx = cv.getContext('2d'), on = false;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function pos(e) { var r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return { x: (t.clientX - r.left) * cv.width / r.width, y: (t.clientY - r.top) * cv.height / r.height }; }
    function down(e) { e.preventDefault(); on = true; var p = pos(e); ctx.strokeStyle = TT.$('col').value; ctx.lineWidth = +TT.$('lw').value || 3; ctx.beginPath(); ctx.moveTo(p.x, p.y); }
    function move(e) { if (!on) return; e.preventDefault(); var p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); }
    cv.addEventListener('mousedown', down); cv.addEventListener('mousemove', move); window.addEventListener('mouseup', function () { on = false; });
    cv.addEventListener('touchstart', down, { passive: false }); cv.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', function () { on = false; });
    TT.$('clear').onclick = function () { ctx.clearRect(0, 0, cv.width, cv.height); };
    TT.$('dl').onclick = function () { TT.download(cv.toDataURL('image/png'), 'whiteboard.png'); };
  };

  TT.renderers.mindmap = function (tool) {
    TT.shell(tool, TT.panel('思维导图（本地树形绘制）',
      TT.area('src', '每行一个节点，用缩进表示层级', '中心主题\n  分支一\n    子项 1\n    子项 2\n  分支二\n    子项 3', 7) +
      TT.btnRow([['go', '绘制', 'primary'], ['dl', '下载 PNG']]) + '<div id="prev" class="mt10"></div>'));
    TT.$('go').onclick = function () {
      var lines = TT.$('src').value.split(/\r?\n/).filter(function (l) { return l.trim(); });
      var nodes = lines.map(function (l) { return { depth: (l.match(/^\s*/)[0].length / 2) | 0, text: l.trim() }; });
      var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), y = 40;
      ctx.font = '14px sans-serif'; ctx.textBaseline = 'middle';
      var maxW = Math.max.apply(null, nodes.map(function (n) { return ctx.measureText(n.text).width + n.depth * 40 + 80; }));
      cv.width = Math.ceil(maxW + 40); cv.height = nodes.length * 36 + 40;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      nodes.forEach(function (n, i) {
        var x = 20 + n.depth * 36, yy = 20 + i * 36;
        ctx.fillStyle = n.depth === 0 ? '#c2913e' : (n.depth === 1 ? '#fbf3e4' : '#faf8f4');
        ctx.strokeStyle = '#dccaa8';
        var w = ctx.measureText(n.text).width + 24;
        ctx.beginPath(); ctx.roundRect(x, yy, w, 28, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = n.depth === 0 ? '#fff' : '#2c2823'; ctx.fillText(n.text, x + 12, yy + 14);
        if (n.depth > 0) { ctx.strokeStyle = '#dccaa8'; ctx.beginPath(); ctx.moveTo(x - 12, yy + 14); ctx.lineTo(x, yy + 14); ctx.stroke(); }
      });
      TT.$('prev').innerHTML = '<img class="preview" src="' + cv.toDataURL() + '">';
      TT.$('dl').onclick = function () { TT.download(cv.toDataURL('image/png'), 'mindmap.png'); };
    };
    TT.$('go').onclick();
  };

  TT.renderers.wakelock = function (tool) {
    var sentinel;
    TT.shell(tool, TT.panel('屏幕常亮（Wake Lock API）',
      '<div class="result" id="st">未开启</div>' + TT.btnRow([['on', '保持屏幕常亮', 'primary'], ['off', '停止']]) +
      '<p class="note">仅在支持 Wake Lock 的浏览器中生效，切换标签页可能需要重新点击。</p>'));
    TT.$('on').onclick = async function () {
      if (!navigator.wakeLock) { TT.$('st').textContent = '当前浏览器不支持 Wake Lock'; return; }
      try { sentinel = await navigator.wakeLock.request('screen'); TT.$('st').textContent = '屏幕常亮中…'; }
      catch (e) { TT.$('st').textContent = '开启失败：' + e.message; }
    };
    TT.$('off').onclick = function () { if (sentinel) sentinel.release(); sentinel = null; TT.$('st').textContent = '已停止'; };
  };

  TT.renderers.display_capture = function (tool, p) {
    TT.shell(tool, TT.panel(p.mode === 'camera' ? '摄像头录像（本地录制）' : '屏幕录制（本地录制）',
      TT.btnRow([['start', '开始录制', 'primary'], ['stop', '停止并下载']]) +
      '<div class="center mt10"><video id="cv" autoplay muted playsinline style="max-width:100%"></video></div><div class="out mt10" id="out"></div>'));
    var rec, chunks = [], stream;
    TT.$('start').onclick = async function () {
      try {
        stream = p.mode === 'camera' ? await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
          : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        TT.$('cv').srcObject = stream; chunks = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
        rec.onstop = function () { TT.download(new Blob(chunks, { type: rec.mimeType || 'video/webm' }), 'record.webm'); };
        rec.start(); TT.$('out').textContent = '录制中…';
      } catch (e) { TT.$('out').textContent = '无法录制：' + e.message; }
    };
    TT.$('stop').onclick = function () { if (rec && rec.state !== 'inactive') rec.stop(); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); TT.$('out').textContent = '已停止并下载'; };
  };

  TT.renderers.audio_fx = function (tool, p) {
    var kind = p.kind || 'clean';
    TT.shell(tool, TT.panel('音频合成（Web Audio 本地播放）',
      '<div class="row">' + TT.field('金额/时长参数', 'amt', kind === 'alipay' ? '88.88' : '30', kind === 'alipay' ? 'text' : 'number') + '</div>' +
      TT.btnRow([['play', '播放', 'primary'], ['dl', '下载 WAV']]) + '<div class="out mt10" id="out">纯本地合成，无外部音频文件</div>'));
    function makeBuffer(ctx) {
      var rate = ctx.sampleRate, dur = kind === 'clean' ? 12 : (kind === 'fart' ? 1.2 : 1.6), len = Math.floor(rate * dur);
      var buf = ctx.createBuffer(1, len, rate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / rate, s = 0;
        if (kind === 'clean') s = Math.sin(2 * Math.PI * (kind === 'clean' ? (42 + 18 * Math.sin(t * 0.5)) : 0) * t) * 0.5 * Math.min(1, t, dur - t);
        else if (kind === 'fart') s = Math.sin(2 * Math.PI * (55 + 30 * Math.sin(t * 14)) * t) * (0.4 + Math.sin(t * 40) * 0.2) * Math.exp(-t * 2);
        else s = (Math.sin(2 * Math.PI * 880 * t) + Math.sin(2 * Math.PI * 1318 * t)) * 0.25 * Math.exp(-t * 2);
        d[i] = Math.max(-1, Math.min(1, s));
      }
      return buf;
    }
    function wav(buf) {
      var len = buf.length, ab = new ArrayBuffer(44 + len * 2), v = new DataView(ab);
      function str(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
      str(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
      v.setUint16(22, 1, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true);
      v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, len * 2, true);
      var ch = buf.getChannelData(0); for (var i = 0; i < len; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, ch[i])) * 32767, true);
      return new Blob([ab], { type: 'audio/wav' });
    }
    var last;
    TT.$('play').onclick = function () {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      last = makeBuffer(ctx); var src = ctx.createBufferSource(); src.buffer = last; src.connect(ctx.destination); src.start();
      TT.$('out').textContent = kind === 'alipay' ? '模拟到账音效：' + TT.$('amt').value + ' 元' : '播放中…';
    };
    TT.$('dl').onclick = function () {
      var ctx = new (window.AudioContext || window.webkitAudioContext)(); TT.download(wav(makeBuffer(ctx)), kind + '.wav', 'audio/wav');
    };
  };

  TT.renderers.fake_update = function (tool) {
    TT.shell(tool, TT.panel('模拟系统升级（摸鱼）',
      '<div class="row">' + TT.field('提示文字', 'txt', '正在配置更新 27%') + '</div>' +
      TT.btnRow([['go', '进入伪装界面', 'primary']]) + '<p class="note">按 Esc 或点击右上角退出。</p>'));
    TT.$('go').onclick = function () {
      var ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;background:#0078d4;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:"Segoe UI",sans-serif;z-index:9999';
      ov.innerHTML = '<div style="font-size:120px;margin-bottom:20px">↻</div><div id="futxt" style="font-size:28px"></div><div style="margin-top:30px;font-size:16px;opacity:.8">请勿关闭计算机</div><button style="position:absolute;right:16px;top:16px;background:transparent;border:1px solid #fff;color:#fff;padding:4px 10px;border-radius:4px;cursor:pointer">退出</button>';
      var n = 0;
      function tick() { var el = ov.querySelector('#futxt'); if (el) el.textContent = TT.$('txt').value + ' ' + (n = (n + 1) % 100) + '%'; }
      tick(); var t = setInterval(tick, 1500);
      function close() { clearInterval(t); ov.remove(); document.removeEventListener('keydown', esc); }
      function esc(e) { if (e.key === 'Escape') close(); }
      ov.querySelector('button').onclick = close; document.addEventListener('keydown', esc);
      document.body.appendChild(ov);
    };
  };

  TT.renderers.zip_tool = function (tool, p) {
    var mode = p.op || 'zip';
    TT.shell(tool, TT.panel(mode === 'zip' ? '本地打包 ZIP' : '本地解压 ZIP',
      '<div class="drop" id="drop"><b>点击选择' + (mode === 'zip' ? '多个文件' : 'ZIP 文件') + '</b>全程本地处理，不上传</div>' +
      '<div class="out mt10" id="out"></div>'));
    TT.$('drop').onclick = function () {
      TT.pickFile(mode === 'zip' ? '*' : '.zip', async function (files) {
        try {
          if (mode === 'zip') {
            var z = new JSZip(); files.forEach(function (f) { z.file(f.name, f); });
            var blob = await z.generateAsync({ type: 'blob' }); TT.download(blob, 'archive.zip'); TT.$('out').textContent = '已打包 ' + files.length + ' 个文件';
          } else {
            var z2 = await JSZip.loadAsync(files[0]), names = Object.keys(z2.files).filter(function (n) { return !z2.files[n].dir; });
            TT.$('out').textContent = 'ZIP 内含 ' + names.length + ' 个文件：\n' + names.slice(0, 60).join('\n');
            TT.$('dl').onclick = async function () {
              for (var i = 0; i < names.length; i++) {
                var blob2 = await z2.files[names[i]].async('blob'); TT.download(blob2, names[i].split('/').pop());
              }
            };
          }
        } catch (e) { TT.$('out').textContent = '处理失败：' + e.message; }
      }, mode === 'zip');
    };
  };

  TT.renderers.scoreboard = function (tool) {
    TT.shell(tool, TT.panel('比赛记分板', '<div class="grid2">' + ['主队', '客队'].map(function (n, i) {
      return '<div class="panel center"><h2 id="nm' + i + '">' + n + '</h2><div class="result" id="sc' + i + '">0</div>' +
        TT.btnRow([['b' + i + '1', '+1', 'primary'], ['b' + i + '2', '+2'], ['m' + i, '-1']]) + '</div>';
    }).join('') + '</div><div class="row mt10">' + TT.field('主队名', 'n0', '主队') + TT.field('客队名', 'n1', '客队') + TT.btnRow([['rst', '重置比分']]) + '</div>'));
    [0, 1].forEach(function (i) {
      TT.$('b' + i + '1').onclick = function () { TT.$('sc' + i).textContent = +TT.$('sc' + i).textContent + 1; };
      TT.$('b' + i + '2').onclick = function () { TT.$('sc' + i).textContent = +TT.$('sc' + i).textContent + 2; };
      TT.$('m' + i).onclick = function () { TT.$('sc' + i).textContent = Math.max(0, +TT.$('sc' + i).textContent - 1); };
      TT.$('n' + i).oninput = function () { TT.$('nm' + i).textContent = this.value; };
    });
    TT.$('rst').onclick = function () { TT.$('sc0').textContent = TT.$('sc1').textContent = '0'; };
  };

  TT.renderers.timer = function (tool, p) {
    var kind = p.kind || 'countdown';
    var body = kind === 'pomodoro' ? '<div class="row">' + TT.field('专注(分钟)', 'a', '25', 'number') + TT.field('休息(分钟)', 'b', '5', 'number') + '</div>' :
      (kind === 'countdown' || kind === 'sit' ? '<div class="row">' + TT.field('分钟', 'a', '5', 'number') + '</div>' : '');
    TT.shell(tool, TT.panel('计时器', body +
      '<div class="result center mt10" id="disp">' + (kind === 'clock' ? new Date().toLocaleTimeString('zh-CN') : (kind === 'stopwatch' ? '00:00.0' : '00:00')) + '</div>' +
      TT.btnRow([['start', '开始', 'primary'], ['pause', '暂停'], ['reset', '重置']]) +
      '<div class="out mt10" id="out"></div>'));
    var t = 0, timer = null, running = false, base = kind === 'countdown' || kind === 'sit' ? (parseFloat(TT.$('a') ? TT.$('a').value : 5) || 5) * 60 : 0;
    function fmt2(sec) {
      var m = Math.floor(Math.abs(sec) / 60), s = Math.floor(Math.abs(sec) % 60);
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + (kind === 'stopwatch' ? '.' + Math.floor((Math.abs(sec) % 1) * 10) : '');
    }
    function tick() {
      if (kind === 'clock') TT.$('disp').textContent = new Date().toLocaleTimeString('zh-CN');
      else {
        t += 0.1;
        TT.$('disp').textContent = fmt2(kind === 'stopwatch' ? t : Math.max(0, base - t));
        if (kind !== 'stopwatch' && t >= base) { clearInterval(timer); running = false; TT.toast('时间到！'); TT.$('out').textContent = '计时结束'; }
      }
    }
    if (kind === 'clock') timer = setInterval(tick, 250);
    TT.$('start').onclick = function () {
      if (kind === 'countdown' || kind === 'sit') base = (parseFloat(TT.$('a').value) || 5) * 60;
      if (running) return; running = true; timer = setInterval(tick, 100);
    };
    TT.$('pause').onclick = function () { running = false; clearInterval(timer); };
    TT.$('reset').onclick = function () { running = false; clearInterval(timer); t = 0; tick(); TT.$('out').textContent = ''; };
  };
})(window.TT);
