window.TT = window.TT || {};
(function (TT) {
  /* ================= PDF 工具（pdf-lib + pdf.js 全本地） ================= */
  function parsePages(s, max) {
    if (!s) return null;
    var out = [];
    s.split(/[,，\s]+/).filter(Boolean).forEach(function (part) {
      if (part.indexOf('-') > 0) {
        var a = part.split('-').map(Number);
        for (var i = a[0]; i <= Math.min(a[1], a[0] + 200); i++) if (i >= 1) out.push(i);
      } else { var n = parseInt(part, 10); if (n >= 1) out.push(n); }
    });
    out = Array.from(new Set(out));
    if (max) out = out.filter(function (n) { return n <= max; });
    return out.length ? out : null;
  }
  function renderPdfPage(file, pageNum, scale) {
    return file.arrayBuffer().then(function (buf) {
      if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = '';
      return pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(function (doc) {
      return doc.getPage(pageNum).then(function (page) {
        var vp = page.getViewport({ scale: scale || 1.5 });
        var cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
        return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () { return cv; });
      });
    });
  }
  TT.renderers.pdf_tool = function (tool, p) {
    var op = p.op || 'merge';
    var multi = ['merge', 'img2pdf'].indexOf(op) >= 0;
    var pageSel = ['extract_page', 'del_page', 'split', 'reorder', 'rotate', 'pdf2img', 'extract_img', 'tooneimg', 'mergepage'].indexOf(op) >= 0;
    var opts = '';
    if (pageSel) opts += TT.field('页码（如 1,3-5）', 'pages', '1');
    if (op === 'split') opts += TT.field('每份页数', 'n', '2', 'number');
    if (op === 'watermark') opts += TT.field('水印文字', 'txt', '本地工具箱');
    if (op === 'pagenum') opts += TT.field('起始页码', 'start', '1', 'number');
    if (op === 'setmeta') opts += TT.field('标题', 'title', '我的 PDF') + TT.field('作者', 'author', '本地工具箱');
    if (op === 'resize') opts += TT.field('缩放比例', 'scale', '0.8', 'number');
    if (op === 'rotate') opts += TT.field('旋转角度', 'deg', '90', 'number');
    TT.shell(tool, TT.panel('PDF 操作 · ' + op,
      '<div class="drop" id="drop"><b>点击选择' + (multi ? '一个或多个 PDF / 图片文件' : 'PDF 文件') + '</b>全部在浏览器本地处理，不上传</div>' +
      '<div class="row mt10">' + opts + '</div>' +
      TT.btnRow([['go', '执行', 'primary']]) + '<div class="out mt10" id="out"></div><div id="prev" class="mt10"></div>'));
    function run(files, manual) {
      if (!files || !files.length) { TT.toast('请先选择文件'); return; }
      try {
        var text = '', imgs = [];
        switch (op) {
          case 'merge': case 'img2pdf': {
            (async function () {
              var out = await PDFLib.PDFDocument.create();
              for (var i = 0; i < files.length; i++) {
                var f = files[i];
                if (/\.pdf$/i.test(f.name)) {
                  var src = await PDFLib.PDFDocument.load(await f.arrayBuffer());
                  var pages = await out.copyPages(src, src.getPageIndices());
                  pages.forEach(function (pg) { out.addPage(pg); });
                } else {
                  var d = await TT.readFile(f, false), img = await TT.loadImage(d);
                  var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
                  c.getContext('2d').drawImage(img, 0, 0);
                  var jpg = await TT.canvasToBlob(c, 'image/jpeg', 0.92);
                  var embedded = await out.embedJpg(await jpg.arrayBuffer());
                  var pg2 = out.addPage([img.naturalWidth, img.naturalHeight]);
                  pg2.drawImage(embedded, { x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight });
                }
              }
              var bytes = await out.save(); TT.download(new Blob([bytes], { type: 'application/pdf' }), 'output.pdf');
              TT.$('out').textContent = '已生成 PDF，共 ' + out.getPageCount() + ' 页，' + (bytes.length / 1024).toFixed(1) + ' KB';
            })().catch(function (e) { TT.$('out').textContent = '出错：' + e.message; });
            return;
          }
          case 'getmeta': {
            (async function () {
              var d = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());
              TT.$('out').textContent = '页数：' + d.getPageCount() + '\n标题：' + (d.getTitle() || '—') + '\n作者：' + (d.getAuthor() || '—') +
                '\n创建时间：' + (d.getCreationDate() || '—') + '\n生产者：' + (d.getProducer() || '—');
            })().catch(function (e) { TT.$('out').textContent = '出错：' + e.message; });
            return;
          }
          case 'setmeta': {
            (async function () {
              var d = await PDFLib.PDFDocument.load(await files[0].arrayBuffer());
              d.setTitle(TT.$('title').value); d.setAuthor(TT.$('author').value);
              TT.download(new Blob([await d.save()], { type: 'application/pdf' }), 'metadata.pdf');
              TT.$('out').textContent = '元数据已设置并下载';
            })().catch(function (e) { TT.$('out').textContent = '出错：' + e.message; });
            return;
          }
          case 'pdf2img': case 'extract_img': case 'delimg': case 'tooneimg': case 'mergepage': case 'pdf_page2img': {
            (async function () {
              var buf = await files[0].arrayBuffer(), d = await PDFLib.PDFDocument.load(buf);
              var pages = parsePages(TT.$('pages') ? TT.$('pages').value : '', d.getPageCount()) || d.getPageIndices().map(function (i) { return i + 1; });
              var html = '', urls = [];
              for (var i = 0; i < pages.length; i++) {
                var cv = await renderPdfPage(files[0], pages[i], 1.5);
                var u = cv.toDataURL('image/png'); urls.push(u);
                html += '<img class="preview mb10" src="' + u + '">';
              }
              TT.$('prev').innerHTML = html;
              TT.$('out').textContent = '已渲染 ' + pages.length + ' 页为图片';
              TT.$('dl').onclick = function () { urls.forEach(function (u, i) { var a = document.createElement('a'); a.href = u; a.download = 'page_' + pages[i] + '.png'; a.click(); }); };
              if (op === 'tooneimg' || op === 'mergepage') {
                var tall = document.createElement('canvas'), w = Math.max.apply(null, urls.map(function (u) { return u.length; }));
                var cvs = [];
                for (var j = 0; j < pages.length; j++) cvs.push(await renderPdfPage(files[0], pages[j], 1.5));
                tall.width = cvs[0].width; tall.height = cvs.reduce(function (s, c) { return s + c.height; }, 0);
                var yy = 0, ctx = tall.getContext('2d');
                cvs.forEach(function (c) { ctx.drawImage(c, 0, yy); yy += c.height; });
                TT.$('prev').innerHTML = '<img class="preview" src="' + tall.toDataURL('image/png') + '">';
                TT.$('dl').onclick = function () { TT.download(tall.toDataURL('image/png'), 'long.png'); };
              }
            })().catch(function (e) { TT.$('out').textContent = '出错：' + e.message; });
            return;
          }
          default: {
            (async function () {
              var d = await PDFLib.PDFDocument.load(await files[0].arrayBuffer()), n = d.getPageCount();
              var sel = parsePages(TT.$('pages') ? TT.$('pages').value : '', n) || d.getPageIndices().map(function (i) { return i + 1; });
              if (op === 'split') {
                var per = Math.max(1, parseInt(TT.$('n').value, 10) || 2);
                for (var st = 0; st < n; st += per) {
                  var nd = await PDFLib.PDFDocument.create(), idx = [];
                  for (var k = st; k < Math.min(n, st + per); k++) idx.push(k);
                  var cp = await nd.copyPages(d, idx); cp.forEach(function (pg) { nd.addPage(pg); });
                  TT.download(new Blob([await nd.save()], { type: 'application/pdf' }), 'split_' + (st + 1) + '-' + Math.min(n, st + per) + '.pdf');
                }
                TT.$('out').textContent = '已按每 ' + per + ' 页拆分并下载';
                return;
              }
              if (op === 'extract_page') {
                var nd2 = await PDFLib.PDFDocument.create(), cp2 = await nd2.copyPages(d, sel.map(function (x) { return x - 1; }));
                cp2.forEach(function (pg) { nd2.addPage(pg); });
                TT.download(new Blob([await nd2.save()], { type: 'application/pdf' }), 'extracted.pdf');
                TT.$('out').textContent = '已提取 ' + sel.length + ' 页';
                return;
              }
              if (op === 'del_page') {
                for (var idx2 = sel.length - 1; idx2 >= 0; idx2--) d.removePage(sel[idx2] - 1);
                TT.download(new Blob([await d.save()], { type: 'application/pdf' }), 'deleted.pdf');
                TT.$('out').textContent = '已删除 ' + sel.length + ' 页，剩余 ' + d.getPageCount() + ' 页';
                return;
              }
              if (op === 'reorder') {
                var nd3 = await PDFLib.PDFDocument.create(), cp3 = await nd3.copyPages(d, sel.map(function (x) { return x - 1; }));
                cp3.forEach(function (pg) { nd3.addPage(pg); });
                TT.download(new Blob([await nd3.save()], { type: 'application/pdf' }), 'reordered.pdf');
                TT.$('out').textContent = '已按 ' + sel.join(',') + ' 顺序重排';
                return;
              }
              if (op === 'rotate') {
                var deg = parseFloat(TT.$('deg').value) || 90;
                d.getPages().forEach(function (pg) { pg.setRotation((pg.getRotation().angle + deg) % 360); });
                TT.download(new Blob([await d.save()], { type: 'application/pdf' }), 'rotated.pdf');
                TT.$('out').textContent = '已旋转 ' + deg + '°';
                return;
              }
              if (op === 'resize') {
                var sc = parseFloat(TT.$('scale').value) || 0.8;
                d.getPages().forEach(function (pg) { var b = pg.getSize(); pg.setSize(b.width * sc, b.height * sc); });
                TT.download(new Blob([await d.save()], { type: 'application/pdf' }), 'resized.pdf');
                TT.$('out').textContent = '已按 ' + sc + ' 倍调整页面尺寸';
                return;
              }
              if (op === 'watermark') {
                var font = await d.embedFont(PDFLib.StandardFonts.HelveticaBold), txt = TT.$('txt').value;
                d.getPages().forEach(function (pg) { var b = pg.getSize(); pg.drawText(txt, { x: b.width / 4, y: b.height / 2, size: 36, font: font, opacity: 0.25, rotate: PDFLib.degrees(30) }); });
                TT.download(new Blob([await d.save()], { type: 'application/pdf' }), 'watermarked.pdf');
                TT.$('out').textContent = '已添加水印';
                return;
              }
              if (op === 'pagenum') {
                var f2 = await d.embedFont(PDFLib.StandardFonts.Helvetica), start = parseInt(TT.$('start').value, 10) || 1;
                d.getPages().forEach(function (pg, i) { var b = pg.getSize(); pg.drawText(String(start + i), { x: b.width / 2 - 8, y: 20, size: 11, font: f2 }); });
                TT.download(new Blob([await d.save()], { type: 'application/pdf' }), 'numbered.pdf');
                TT.$('out').textContent = '已添加页码';
              }
            })().catch(function (e) { TT.$('out').textContent = '出错：' + e.message; });
          }
        }
      } catch (e) { TT.$('out').textContent = '出错：' + e.message; }
    }
    TT.$('drop').onclick = function () { TT.pickFile(multi ? '.pdf,image/*' : '.pdf', function (files) { run(multi ? files : [files]); }, multi); };
    TT.$('go').onclick = function () { TT.pickFile(multi ? '.pdf,image/*' : '.pdf', function (files) { run(multi ? files : [files]); }, multi); };
  };

  /* ================= 小游戏 ================= */
  TT.renderers.game = function (tool, p) {
    var kind = p.kind || '2048';
    TT.shell(tool, TT.panel('本地小游戏 · ' + kind + '<span class="note" style="margin-left:8px">以下游戏均可离线运行</span>',
      '<div id="garea"></div>'));
    var box = TT.$('garea');

    if (kind === '2048') {
      var g = [], score = 0;
      function add() { var e = []; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (!g[r][c]) e.push([r, c]); if (e.length) { var p2 = e[Math.floor(Math.random() * e.length)]; g[p2[0]][p2[1]] = Math.random() < 0.9 ? 2 : 4; } }
      function draw() {
        box.innerHTML = '<div class="row"><b>分数：' + score + '</b><button class="btn sm" id="restart">重开</button></div>' +
          '<div style="display:grid;grid-template-columns:repeat(4,70px);gap:6px;background:#ece4d6;padding:8px;border-radius:10px">' +
          g.map(function (row) { return row.map(function (v) { return '<div style="height:70px;display:grid;place-items:center;border-radius:7px;font-weight:700;font-size:20px;background:' + (v ? (v >= 2048 ? '#b4832c' : v >= 128 ? '#d8ab56' : '#fbf3e4') : '#fff') + ';color:' + (v >= 128 ? '#fff' : '#2c2823') + '">' + (v || '') + '</div>'; }).join(''); }).join('') + '</div>' +
          '<p class="note">用方向键移动合并</p>';
        TT.$('restart').onclick = start;
      }
      function move(dir) {
        var old = JSON.stringify(g);
        for (var i = 0; i < 4; i++) {
          var line = [];
          for (var j = 0; j < 4; j++) {
            var r = dir === 'up' ? j : dir === 'down' ? 3 - j : i, c = dir === 'left' ? j : dir === 'right' ? 3 - j : i;
            if (g[r][c]) line.push(g[r][c]);
          }
          var n = [];
          for (var k = 0; k < line.length; k++) { if (line[k] === line[k + 1]) { n.push(line[k] * 2); score += line[k] * 2; k++; } else n.push(line[k]); }
          while (n.length < 4) n.push(0);
          for (var m = 0; m < 4; m++) {
            var rr = dir === 'up' ? m : dir === 'down' ? 3 - m : i, cc = dir === 'left' ? m : dir === 'right' ? 3 - m : i;
            g[rr][cc] = n[m];
          }
        }
        if (JSON.stringify(g) !== old) { add(); draw(); }
      }
      var keyHandler = function (e) { var d = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' })[e.key]; if (d) { e.preventDefault(); move(d); } };
      document.addEventListener('keydown', keyHandler);
      function start() { g = Array.from({ length: 4 }, function () { return [0, 0, 0, 0]; }); score = 0; add(); add(); draw(); }
      start(); return;
    }

    if (kind === 'gomoku' || kind === 'xiangqi') {
      var board = Array.from({ length: 15 }, function () { return Array(15).fill(''); }), turn = 'X';
      var size = kind === 'xiangqi' ? 9 : 15;
      function drawB() {
        box.innerHTML = '<div class="row"><b>轮到：' + (turn === 'X' ? '黑方' : '白方') + '</b><button class="btn sm" id="r">重开</button></div>' +
          '<canvas id="board" width="450" height="450" style="background:#e3c98e;cursor:pointer"></canvas>';
        TT.$('r').onclick = function () { board = Array.from({ length: size }, function () { return Array(size).fill(''); }); turn = 'X'; drawB(); };
        var cv = TT.$('board'), ctx = cv.getContext('2d'), gap = 420 / (size - 1);
        for (var i = 0; i < size; i++) {
          ctx.strokeStyle = '#6b4e2e'; ctx.beginPath(); ctx.moveTo(15, 15 + i * gap); ctx.lineTo(15 + 420, 15 + i * gap); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(15 + i * gap, 15); ctx.lineTo(15 + i * gap, 15 + 420); ctx.stroke();
        }
        board.forEach(function (row, r) { row.forEach(function (v, c) { if (!v) return; ctx.beginPath(); ctx.arc(15 + c * gap, 15 + r * gap, gap * 0.42, 0, 7); ctx.fillStyle = v === 'X' ? '#222' : '#fff'; ctx.fill(); ctx.strokeStyle = '#222'; ctx.stroke(); }); });
        cv.onclick = function (e) {
          var rect = cv.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
          var c = Math.round((x - 15) / gap), r = Math.round((y - 15) / gap);
          if (r < 0 || c < 0 || r >= size || c >= size || board[r][c]) return;
          board[r][c] = turn; turn = turn === 'X' ? 'O' : 'X'; drawB();
        };
      }
      drawB(); return;
    }

    if (kind === 'minesweeper') {
      var W = 9, H = 9, M = 10, cells = [], over = false;
      function init() {
        cells = Array.from({ length: H }, function () { return Array.from({ length: W }, function () { return { mine: false, open: false, n: 0 }; }); });
        var k = 0; while (k < M) { var r = Math.floor(Math.random() * H), c = Math.floor(Math.random() * W); if (!cells[r][c].mine) { cells[r][c].mine = true; k++; } }
        for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) {
          var n = 0; for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { var rr = r + dr, cc = c + dc; if (rr >= 0 && rr < H && cc >= 0 && cc < W && cells[rr][cc].mine) n++; }
          cells[r][c].n = n;
        }
        over = false; draw();
      }
      function draw() {
        box.innerHTML = '<div class="row"><b>' + (over ? '游戏结束' : '扫雷 9×9 · 10 雷') + '</b><button class="btn sm" id="r">重开</button></div>' +
          '<div style="display:grid;grid-template-columns:repeat(' + W + ',34px);gap:2px">' +
          cells.map(function (row, r) { return row.map(function (c, i) {
            return '<button class="btn sm" data-r="' + r + '" data-c="' + i + '" style="width:34px;height:34px;padding:0;background:' + (c.open ? '#fbf3e4' : '#fff') + '">' + (c.open ? (c.mine ? '💥' : (c.n || '')) : '') + '</button>';
          }).join(''); }).join('') + '</div>';
        TT.$('r').onclick = init;
        TT.qa('[data-r]', box).forEach(function (b) { b.onclick = function () {
          var r = +b.dataset.r, c = +b.dataset.c, cell = cells[r][c];
          if (cell.mine) { over = true; cells.forEach(function (row) { row.forEach(function (x) { if (x.mine) x.open = true; }); }); }
          else cell.open = true; draw();
        }; });
      }
      init(); return;
    }

    if (kind === 'maze') {
      var N = 12, maze = Array.from({ length: N }, function () { return Array(N).fill(1); });
      function gen(x, y) {
        maze[y][x] = 0;
        [[0, -2], [2, 0], [0, 2], [-2, 0]].sort(function () { return Math.random() - 0.5; }).forEach(function (d) {
          var nx = x + d[0], ny = y + d[1];
          if (nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && maze[ny][nx] === 1) { maze[y + d[1] / 2][x + d[0] / 2] = 0; gen(nx, ny); }
        });
      }
      gen(1, 1); maze[N - 2][N - 2] = 0;
      var px = 1, py = 1;
      function drawM() {
        box.innerHTML = '<div class="row"><b>方向键移动，走到右下角出口</b><button class="btn sm" id="r">新迷宫</button></div>' +
          '<div style="display:grid;grid-template-columns:repeat(' + N + ',28px);gap:1px">' +
          maze.map(function (row, r) { return row.map(function (v, c) {
            return '<div style="width:28px;height:28px;background:' + (r === py && c === px ? '#c2913e' : (v ? '#3b352c' : '#fbf3e4')) + '"></div>';
          }).join(''); }).join('') + '</div>';
        TT.$('r').onclick = function () { TT.renderers.game(tool, p); };
      }
      var kh = function (e) {
        var d = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] })[e.key];
        if (!d) return; e.preventDefault();
        var nx = px + d[0], ny = py + d[1];
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && !maze[ny][nx]) { px = nx; py = ny; drawM(); if (px === N - 2 && py === N - 2) TT.toast('通关！'); }
      };
      document.addEventListener('keydown', kh); drawM(); return;
    }

    if (kind === 'reaction' || kind === 'click_speed') {
      var st = 'ready', t0 = 0, times = [], timer;
      function drawR() {
        box.innerHTML = '<div id="rbox" style="height:220px;display:grid;place-items:center;border-radius:10px;font-size:24px;font-weight:700;cursor:pointer;background:' +
          (st === 'go' ? '#2e7d52' : st === 'wait' ? '#c0392b' : '#fbf3e4') + ';color:' + (st === 'go' || st === 'wait' ? '#fff' : '#2c2823') + '">' +
          (st === 'ready' ? (kind === 'reaction' ? '点击开始，变绿时立刻点击' : '点击开始，10 秒内尽量多点击') : st === 'wait' ? '等待变绿…' : st === 'go' ? '点击！' : '结束') + '</div>' +
          '<div class="out mt10" id="stat"></div>';
        TT.$('rbox').onclick = function () {
          if (kind === 'reaction') {
            if (st === 'ready') { st = 'wait'; drawR(); timer = setTimeout(function () { st = 'go'; t0 = performance.now(); drawR(); }, 1200 + Math.random() * 2000); }
            else if (st === 'wait') { clearTimeout(timer); st = 'ready'; TT.$('stat').textContent = '抢跑！'; drawR(); }
            else if (st === 'go') { times.push(Math.round(performance.now() - t0)); TT.$('stat').textContent = '本次 ' + times[times.length - 1] + ' ms · 平均 ' + Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length) + ' ms'; st = 'ready'; drawR(); }
          } else {
            if (st === 'ready') { st = 'go'; times = []; t0 = performance.now(); drawR(); timer = setTimeout(function () { st = 'done'; drawR(); TT.$('stat').textContent = '10 秒点击 ' + times.length + ' 次（' + (times.length / 10).toFixed(1) + ' 次/秒）'; }, 10000); }
            else if (st === 'go') { times.push(1); TT.$('rbox').textContent = times.length + ' 次'; }
          }
        };
      }
      drawR(); return;
    }

    if (kind === 'muyu' || kind === 'bubble') {
      var cnt = 0;
      box.innerHTML = '<div class="center"><div id="tap" style="font-size:110px;cursor:pointer;user-select:none">' + (kind === 'muyu' ? '🪵' : '🫧') + '</div>' +
        '<div class="result" id="cnt">0</div><p class="note">' + (kind === 'muyu' ? '点击积功德' : '点击捏泡泡') + '</p></div>';
      TT.$('tap').onclick = function () {
        cnt++; TT.$('cnt').textContent = cnt;
        if (kind === 'muyu') {
          var ctx = new (window.AudioContext || window.webkitAudioContext)(), o = ctx.createOscillator(), g2 = ctx.createGain();
          o.frequency.value = 320; o.type = 'sine'; g2.gain.setValueAtTime(0.25, ctx.currentTime); g2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
          o.connect(g2); g2.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.15);
        } else TT.$('tap').textContent = '💥';
      };
      return;
    }

    if (kind === 'fireworks' || kind === 'cloud_fan' || kind === 'cloud_ac' || kind === 'dino' || kind === 'plane') {
      box.innerHTML = '<canvas id="gamecv" width="700" height="360" style="background:' + (kind === 'cloud_ac' ? '#eaf6ff' : '#1d1b18') + '"></canvas>' +
        '<div class="btns"><button class="btn sm" id="stop">停止</button></div>';
      var cv = TT.$('gamecv'), ctx = cv.getContext('2d'), raf, particles = [], t = 0, running = true;
      function frame() {
        if (!running) return;
        t += 0.03; ctx.clearRect(0, 0, cv.width, cv.height);
        if (kind === 'fireworks') {
          ctx.fillStyle = 'rgba(29,27,24,0.25)'; ctx.fillRect(0, 0, cv.width, cv.height);
          if (Math.random() < 0.06) { var x = Math.random() * cv.width, y = Math.random() * 180, color = 'hsl(' + Math.floor(Math.random() * 360) + ',80%,65%)';
            for (var i = 0; i < 40; i++) particles.push({ x: x, y: y, vx: Math.cos(i / 40 * 7) * (1 + Math.random() * 2), vy: Math.sin(i / 40 * 7) * (1 + Math.random() * 2), c: color, life: 1 }); }
          particles = particles.filter(function (p) { p.x += p.vx; p.y += p.vy; p.life -= 0.015; p.vy += 0.03; ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, p.life); ctx.fillRect(p.x, p.y, 2, 2); return p.life > 0; });
          ctx.globalAlpha = 1;
        } else if (kind === 'cloud_fan' || kind === 'cloud_ac') {
          ctx.fillStyle = kind === 'cloud_ac' ? '#eaf6ff' : '#f4f1eb'; ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = '#c2913e'; ctx.beginPath(); ctx.arc(350, 180, 60, 0, 7); ctx.fill();
          for (var a = 0; a < 6; a++) { ctx.save(); ctx.translate(350, 180); ctx.rotate(t * 4 + a * Math.PI / 3); ctx.fillStyle = kind === 'cloud_ac' ? '#8fd3ff' : '#d8ab56'; ctx.beginPath(); ctx.ellipse(90, 0, 40, 14, 0, 0, 7); ctx.fill(); ctx.restore(); }
          ctx.fillStyle = '#857b6d'; ctx.font = '16px sans-serif'; ctx.fillText(kind === 'cloud_ac' ? '❄ 云空调 · 凉风习习' : '🌀 云风扇 · 除没风啥都有', 20, 30);
        } else if (kind === 'dino' || kind === 'plane') {
          ctx.fillStyle = '#f4f1eb'; ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = '#3b352c'; ctx.fillRect(0, 300, cv.width, 60);
          ctx.fillStyle = '#c2913e'; ctx.fillRect(60, kind === 'dino' ? 250 - (Math.sin(t * 6) > 0.7 ? 30 : 0) : 260, 28, 40);
          var obs = (t * 160) % (cv.width + 100) - 50;
          ctx.fillStyle = '#c0392b'; ctx.fillRect(cv.width - obs, 270, 20, 30);
        }
        raf = requestAnimationFrame(frame);
      }
      TT.$('stop').onclick = function () { running = false; cancelAnimationFrame(raf); };
      frame(); return;
    }

    if (kind === 'rubik') {
      var cols = ['#fff', '#ffd700', '#c0392b', '#2ecc71', '#3498db', '#ff8c00'];
      box.innerHTML = '<div style="display:grid;grid-template-columns:repeat(3,60px);gap:4px">' +
        Array.from({ length: 9 }, function (_, i) { return '<div style="width:60px;height:60px;border-radius:6px;background:' + cols[i % 6] + ';display:grid;place-items:center;font-size:22px">' + (i + 1) + '</div>'; }).join('') + '</div><p class="note">魔方九宫格配色演示，点击格子可交换颜色</p>';
      var cells = TT.qa('div', box).slice(0, 9), sel = -1;
      cells.forEach(function (c, i) { c.onclick = function () { if (sel < 0) { sel = i; c.style.outline = '3px solid #2c2823'; } else { var tmp = cells[sel].style.background; cells[sel].style.background = c.style.background; c.style.background = tmp; cells[sel].style.outline = ''; sel = -1; } }; });
      return;
    }
    box.innerHTML = '<p>游戏加载中…</p>';
  };
})(window.TT);
