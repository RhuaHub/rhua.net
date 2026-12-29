window.TT = window.TT || {};
(function (TT) {
  var C = window.CryptoJS;
  function hex(n) { return ('0' + (n & 255).toString(16)).slice(-2); }
  function utf8(s) { return unescape(encodeURIComponent(s)); }
  function fromUtf8(s) { return decodeURIComponent(escape(s)); }
  function b64(s) { return C ? C.enc.Base64.stringify(C.enc.Utf8.parse(s)) : btoa(utf8(s)); }
  function unb64(s) { try { return C ? C.enc.Utf8.stringify(C.enc.Base64.parse(s)) : fromUtf8(atob(s)); } catch (e) { return s; } }

  /* ---------- 哈希 ---------- */
  var crcTable = (function () {
    var a = [];
    for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); a[i] = c >>> 0; }
    return a;
  })();
  function crc32(str) {
    var bytes = new TextEncoder().encode(str), c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return ((c ^ 0xFFFFFFFF) >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }
  TT.renderers.hash = function (tool, p) {
    var alg = p.alg || 'SHA256';
    TT.shell(tool,
      TT.panel('输入文本', TT.area('src', null, '', 6) + TT.btnRow([['go', '计算 ' + alg, 'primary'], ['cp', '复制结果']])) +
      TT.panel('结果', '<div class="out" id="out"></div>')
    );
    function run() {
      var s = TT.$('src').value, r = '';
      if (alg === 'CRC32') r = crc32(s);
      else if (C) {
        if (alg === 'MD5') r = C.MD5(s).toString();
        else if (alg === 'SHA1' || alg === 'SHAKE') r = C.SHA1(s).toString();
        else if (alg === 'SHAKE256' || alg === 'KECCAK') r = C.SHA3(s, { outputLength: 256 }).toString();
        else if (C['SHA' + alg.replace('SHA', '')]) r = C['SHA' + alg.replace('SHA', '')](s).toString();
        else r = C.SHA256(s).toString();
      }
      TT.$('out').textContent = r;
    }
    TT.$('go').onclick = run;
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('src').addEventListener('input', run);
  };

  /* ---------- 对称加密 ---------- */
  TT.renderers.cipher = function (tool, p) {
    var alg = p.alg || 'AES';
    var needIV = ['AES', 'DES', 'TripleDES', 'SM4'].indexOf(alg) >= 0;
    TT.shell(tool,
      TT.panel('参数', '<div class="row">' + TT.field('密钥', 'key', '1234567890123456') +
        (needIV ? TT.field('IV', 'iv', '1234567890123456') : '') +
        TT.select('mode', [['encrypt', '加密'], ['decrypt', '解密']]) + '</div>' +
        '<p class="note">AES 密钥支持 16/24/32 字节；SM4 本地实现，无需联网。</p>') +
      TT.panel('文本', TT.area('src', null, '', 5) + TT.btnRow([['go', '执行', 'primary'], ['cp', '复制结果'], ['swap', '密文移到输入']])) +
      TT.panel('结果', '<div class="out" id="out"></div>')
    );
    TT.$('go').onclick = function () {
      var s = TT.$('src').value, key = TT.$('key').value, iv = TT.$('iv') ? TT.$('iv').value : '';
      var enc = TT.$('mode').value === 'encrypt', out = '';
      try {
        if (alg === 'SM4' && window.sm4) {
          out = enc ? sm4.encrypt(s, key, { iv: iv, mode: iv ? 'cbc' : 'ecb', padding: 'pkcs#7' })
                    : sm4.decrypt(s, key, { iv: iv, mode: iv ? 'cbc' : 'ecb', padding: 'pkcs#7' });
        } else if (C) {
          var fn = C[alg];
          if (!fn) throw new Error('不支持的算法：' + alg);
          if (enc) {
            var o = { iv: C.enc.Utf8.parse(iv) };
            out = fn.encrypt(s, key, o).toString();
          } else {
            out = fn.decrypt(s, key, { iv: C.enc.Utf8.parse(iv) }).toString(C.enc.Utf8);
          }
        }
      } catch (e) { out = '出错：' + e.message; }
      TT.$('out').textContent = out;
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('swap').onclick = TT.debounce(function () { TT.$('src').value = TT.$('out').textContent; }, 200);
  };

  TT.renderers.hmac = function (tool) {
    TT.shell(tool,
      TT.panel('参数', '<div class="row">' + TT.field('密钥', 'key', 'secret') +
        TT.select('alg', ['HmacSHA1', 'HmacSHA256', 'HmacSHA384', 'HmacSHA512', 'HmacMD5']) + '</div>') +
      TT.panel('文本', TT.area('src', null, '', 5) + TT.btnRow([['go', '计算 HMAC', 'primary'], ['cp', '复制']])) +
      TT.panel('结果', '<div class="out" id="out"></div>')
    );
    TT.$('go').onclick = function () {
      TT.$('out').textContent = C ? C[TT.$('alg').value](TT.$('src').value, TT.$('key').value).toString() : '';
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  /* ---------- RSA ---------- */
  TT.renderers.rsa = function (tool) {
    var pair = null;
    TT.shell(tool,
      TT.panel('RSA 密钥对（2048 位，Web Crypto 本地生成）',
        TT.btnRow([['gen', '生成密钥对', 'primary'], ['cpub', '复制公钥'], ['cpri', '复制私钥']]) +
        '<div class="grid2 mt10"><div><h3>公钥 (SPKI PEM)</h3><textarea id="pub" rows="5"></textarea></div>' +
        '<div><h3>私钥 (PKCS8 PEM)</h3><textarea id="pri" rows="5"></textarea></div></div>') +
      TT.panel('加解密', '<div class="row">' + TT.select('op', [['enc', '公钥加密'], ['dec', '私钥解密']]) + '</div>' +
        '<p class="note">密钥对已包含加解密用途；SM2 工具提供签名/验签。</p>' +
        TT.area('src', '输入（加密为明文；解密为 Base64 密文）', '', 4) +
        TT.btnRow([['run', '执行', 'primary'], ['cp', '复制结果']]) + '<div class="out mt10" id="out"></div>')
    );
    function pem(buf, type) {
      return '-----BEGIN ' + type + '-----\r\n' + btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).match(/.{1,64}/g).join('\r\n') + '\r\n-----END ' + type + '-----';
    }
    function der(pemStr) {
      var b = atob(pemStr.replace(/-----[^-]+-----/g, '').replace(/\s/g, ''));
      return Uint8Array.from(b, function (c) { return c.charCodeAt(0); }).buffer;
    }
    TT.$('gen').onclick = async function () {
      pair = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
      TT.$('pub').value = pem(await crypto.subtle.exportKey('spki', pair.publicKey), 'PUBLIC KEY');
      TT.$('pri').value = pem(await crypto.subtle.exportKey('pkcs8', pair.privateKey), 'PRIVATE KEY');
      TT.toast('密钥对已生成');
    };
    TT.$('cpub').onclick = function () { TT.copy(TT.$('pub').value); };
    TT.$('cpri').onclick = function () { TT.copy(TT.$('pri').value); };
    TT.$('run').onclick = async function () {
      try {
        var op = TT.$('op').value, s = TT.$('src').value, buf;
        if (op === 'enc') {
          var pub = await crypto.subtle.importKey('spki', der(TT.$('pub').value), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
          buf = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, new TextEncoder().encode(s));
          TT.$('out').textContent = btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
        } else {
          var pri = await crypto.subtle.importKey('pkcs8', der(TT.$('pri').value), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
          buf = Uint8Array.from(atob(s.trim()), function (c) { return c.charCodeAt(0); });
          TT.$('out').textContent = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, pri, buf));
        }
      } catch (e) { TT.$('out').textContent = '出错：' + e.message; }
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  /* ---------- 国密 SM2 ---------- */
  TT.renderers.sm2 = function (tool) {
    var kp = null;
    TT.shell(tool,
      TT.panel('SM2 密钥对', TT.btnRow([['gen', '生成密钥对', 'primary'], ['cpub', '复制公钥'], ['cpri', '复制私钥']]) +
        '<div class="grid2 mt10"><div><h3>公钥</h3><textarea id="pub" rows="4"></textarea></div><div><h3>私钥</h3><textarea id="pri" rows="4"></textarea></div></div>') +
      TT.panel('加密 / 解密 / 签名 / 验签',
        TT.select('op', [['enc', '公钥加密'], ['dec', '私钥解密'], ['sign', '私钥签名'], ['verify', '公钥验签']]) +
        TT.area('src', '内容', '', 4) +
        (function () { var d = document.createElement('div'); return ''; })() +
        '<div id="sigwrap" class="hidden mt10">' + TT.field('待验签原文', 'msg', '') + TT.field('签名值', 'sig', '') + '</div>' +
        TT.btnRow([['run', '执行', 'primary']]) + '<div class="out mt10" id="out"></div>')
    );
    TT.$('gen').onclick = function () { kp = sm2.generateKeyPairHex(); TT.$('pub').value = kp.publicKey; TT.$('pri').value = kp.privateKey; TT.toast('已生成'); };
    TT.$('cpub').onclick = function () { TT.copy(TT.$('pub').value); };
    TT.$('cpri').onclick = function () { TT.copy(TT.$('pri').value); };
    TT.$('op').onchange = function () { TT.$('sigwrap').classList.toggle('hidden', this.value !== 'verify'); };
    TT.$('run').onclick = function () {
      try {
        var op = TT.$('op').value, s = TT.$('src').value, out = '';
        if (op === 'enc') out = sm2.doEncrypt(s, TT.$('pub').value);
        else if (op === 'dec') out = sm2.doDecrypt(s, TT.$('pri').value);
        else if (op === 'sign') out = sm2.doSignature(s, TT.$('pri').value);
        else out = sm2.doVerifySignature(TT.$('msg').value, TT.$('sig').value, TT.$('pub').value) ? '验签成功' : '验签失败';
        TT.$('out').textContent = out;
      } catch (e) { TT.$('out').textContent = '出错：' + e.message; }
    };
  };

  /* ---------- JWT ---------- */
  TT.renderers.jwt = function (tool) {
    TT.shell(tool, TT.panel('JWT Token', TT.area('src', null, '', 5) + TT.btnRow([['go', '解析', 'primary']])) +
      TT.panel('解析结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      try {
        var parts = TT.$('src').value.trim().split('.');
        if (parts.length !== 3) throw new Error('需要三段式 JWT');
        function dec(x) { return JSON.parse(decodeURIComponent(atob(x.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((x.length + 3) % 4)))); }
        var h = dec(parts[0]), b = dec(parts[1]), txt = 'HEADER\n' + JSON.stringify(h, null, 2) + '\n\nPAYLOAD\n' + JSON.stringify(b, null, 2);
        if (b.exp) txt += '\n\nexp 时间：' + new Date(b.exp * 1000).toLocaleString() + (b.exp * 1000 < Date.now() ? '（已过期）' : '（未过期）');
        TT.$('out').textContent = txt;
      } catch (e) { TT.$('out').textContent = '解析失败：' + e.message; }
    };
  };

  /* ---------- htpasswd ---------- */
  TT.renderers.htpasswd = function (tool) {
    TT.shell(tool, TT.panel('用户:密码（每行一个）', TT.area('src', null, 'admin:123456\nguest:guest', 6) +
      TT.btnRow([['go', '生成 htpasswd', 'primary'], ['cp', '复制']])) +
      TT.panel('结果（SHA / MD5 摘要，本地生成）', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var lines = TT.$('src').value.split(/\r?\n/).filter(Boolean);
      TT.$('out').textContent = lines.map(function (l) {
        var i = l.indexOf(':'); if (i < 0) return l;
        var u = l.slice(0, i), pw = l.slice(i + 1);
        return u + ':{SHA}' + b64(C.SHA1(pw).toString(C.enc.Latin1));
      }).join('\n');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  /* ---------- 邮箱加密 ---------- */
  TT.renderers.email_enc = function (tool) {
    TT.shell(tool, TT.panel('邮箱地址', '<div class="row">' + TT.field('邮箱', 'src', 'hello@example.com', 'text') +
      TT.select('mode', [['dec', '十进制实体'], ['hex', '十六进制实体'], ['uni', 'Unicode 转义']]) + '</div>' +
      TT.btnRow([['go', '转换', 'primary'], ['cp', '复制']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = TT.$('src').value, m = TT.$('mode').value;
      TT.$('out').textContent = Array.from(s).map(function (c) {
        var n = c.codePointAt(0);
        return m === 'dec' ? '&#' + n + ';' : (m === 'hex' ? '&#x' + n.toString(16) + ';' : '\\u' + n.toString(16).padStart(4, '0'));
      }).join('');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  /* ---------- 文字隐藏（零宽字符隐写） ---------- */
  TT.renderers.text_hide = function (tool) {
    TT.shell(tool, TT.panel('隐藏秘密到文本', TT.area('cover', '载体文本', '这是一段普通的文字', 3) +
      TT.area('secret', '要隐藏的内容', '', 3) + TT.btnRow([['hide', '嵌入', 'primary']])) +
      TT.panel('含隐藏信息的文本', TT.area('res', null, '', 3) + TT.btnRow([['extract', '提取隐藏内容'], ['cp', '复制文本']])) +
      TT.panel('提取结果', '<div class="out" id="out"></div>'));
    TT.$('hide').onclick = function () {
      var bytes = new TextEncoder().encode(TT.$('secret').value);
      var bits = '';
      bytes.forEach(function (b) { bits += b.toString(2).padStart(8, '0'); });
      bits += '00000000';
      TT.$('res').value = TT.$('cover').value + Array.from(bits, function (b) { return b === '0' ? '\u200B' : '\u200C'; }).join('');
      TT.toast('已嵌入');
    };
    TT.$('extract').onclick = function () {
      var bits = Array.from(TT.$('res').value).filter(function (c) { return c === '\u200B' || c === '\u200C'; }).map(function (c) { return c === '\u200B' ? '0' : '1'; }).join('');
      var bytes = [];
      for (var i = 0; i + 8 <= bits.length; i += 8) { var b = parseInt(bits.slice(i, i + 8), 2); if (!b) break; bytes.push(b); }
      TT.$('out').textContent = new TextDecoder().decode(new Uint8Array(bytes));
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('res').value); };
  };

  /* ---------- 24 字加密 ---------- */
  TT.renderers.cipher24 = function (tool) {
    var words = '春风夏雨秋月冬雪山水云天花鸟虫鱼琴棋书画诗酒茶梦'.split('');
    TT.shell(tool, TT.panel('24 字编码', TT.area('src', null, '', 5) + TT.btnRow([['enc', '加密', 'primary'], ['dec', '解密'], ['cp', '复制']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('enc').onclick = function () {
      var bytes = new TextEncoder().encode(TT.$('src').value), s = '';
      bytes.forEach(function (b) { s += words[(b >> 4) % 24] + words[(b & 15) % 24]; });
      TT.$('out').textContent = s;
    };
    TT.$('dec').onclick = function () {
      var s = TT.$('src').value.trim(), bytes = [], map = {};
      words.forEach(function (w, i) { map[w] = i; });
      var arr = s.match(/./g) || [];
      for (var i = 0; i + 1 < arr.length; i += 2) {
        var a = map[arr[i]], b = map[arr[i + 1]];
        if (a == null || b == null) { TT.$('out').textContent = '存在无法识别的字'; return; }
        bytes.push(((a % 12) << 4) | (b % 16));
      }
      TT.$('out').textContent = new TextDecoder().decode(new Uint8Array(bytes));
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  /* ---------- JS 混淆 ---------- */
  TT.renderers.code_obfuscate = function (tool) {
    TT.shell(tool, TT.panel('JavaScript 代码', TT.area('src', null, 'function hello(){ console.log("Hello World"); }', 8) +
      TT.btnRow([['go', '混淆', 'primary'], ['cp', '复制']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = TT.$('src').value;
      s = s.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g, function (m) {
        var inner = m.slice(1, -1);
        return Array.from(inner).map(function (c) { return '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0'); }).join('').replace(/^/, '"').concat('"');
      });
      TT.$('out').textContent = 'eval(decodeURIComponent("' + encodeURIComponent(s) + '"));';
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  /* ---------- Punycode ---------- */
  function punyEncode(s) {
    var out = '', n = 128, delta = 0, bias = 72, basic = [];
    Array.from(s).forEach(function (c) { if (c.codePointAt(0) < 128) { out += c; basic.push(c); } });
    var h = basic.length, b = h;
    if (h) out += '-';
    function adapt(d, num, first) { d = first ? Math.floor(d / 700) : d >> 1; d += Math.floor(d / num); var k = 0; while (d > ((26 - 1) * 26) / 2) { d = Math.floor(d / 26); k += 26; } return k + Math.floor((26 + 1) * d / (d + 38)); }
    while (b < s.length) {
      var m = Infinity;
      Array.from(s).forEach(function (c) { var cp = c.codePointAt(0); if (cp >= n && cp < m) m = cp; });
      delta += (m - n) * (b + 1); n = m;
      Array.from(s).forEach(function (c) {
        var cp = c.codePointAt(0);
        if (cp < n) delta++;
        if (cp === n) {
          var q = delta, k = 36;
          for (; ; k += 36) {
            var t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias);
            if (q < t) break;
            out += String.fromCharCode(t + 35 + (q - t) % (36 - t));
            q = Math.floor((q - t) / (36 - t));
          }
          out += String.fromCharCode(q + 35);
          bias = adapt(delta, b + 1, b === h); delta = 0; b++;
        }
      });
      delta++; n++;
    }
    return out;
  }
  function punyDecode(s) {
    var i = s.lastIndexOf('-'), out = Array.from(s.slice(0, i < 0 ? 0 : i)), n = 128, bias = 72, idx = i < 0 ? 0 : i + 1;
    function adapt(d, num, first) { d = first ? Math.floor(d / 700) : d >> 1; d += Math.floor(d / num); var k = 0; while (d > ((26 - 1) * 26) / 2) { d = Math.floor(d / 26); k += 26; } return k + Math.floor((26 + 1) * d / (d + 38)); }
    while (idx < s.length) {
      var old = idx, w = 1, k = 36;
      for (; ; k += 36) {
        var ch = s.charCodeAt(idx++), dig = ch >= 48 && ch <= 57 ? ch - 22 : (ch >= 65 && ch <= 90 ? ch - 65 : (ch >= 97 && ch <= 122 ? ch - 97 : 36));
        if (dig >= 36) throw new Error('非法 Punycode');
        if (dig > Math.floor((Math.pow(36, k - old) - 1) / 2)) break;
        w *= dig;
      }
      n += Math.floor(w / (out.length + 1));
      out.splice(Math.floor(w % (out.length + 1)), 0, String.fromCodePoint(n));
      bias = adapt(idx - old, out.length + 1, old === 0);
    }
    return out.join('');
  }

  /* ---------- 编解码 ---------- */
  var MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.' };
  var MORSE_REV = {}; Object.keys(MORSE).forEach(function (k) { MORSE_REV[MORSE[k]] = k; });
  var ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

  TT.renderers.codec = function (tool, p) {
    var mode = p.mode || 'base64';
    var labels = {
      base64: ['Base64 文本', '编码', '解码'], base64_hex: ['Base64 / Hex', '转 Hex', 'Hex 转 Base64'],
      base64_file: ['Base64 / 文件', '文件转 Base64', 'Base64 转文件'], url_enc: ['URL 编码', '编码', '解码'],
      url_dec: ['URL 解码', '解码', '编码'], unicode: ['Unicode 转义', '编码', '解码'],
      unicode_ascii: ['Unicode / ASCII', '转 ASCII', '转 Unicode'], escape: ['Escape 编码', '编码', '解码'],
      punycode: ['Punycode 域名', '编码', '解码'], str_ascii: ['字符串 / ASCII', '字符串转 ASCII', 'ASCII 转字符串'],
      morse: ['摩斯密码', '编码', '解码'], hex_char: ['HEX / 字符', '字符转 HEX', 'HEX 转字符'],
      width: ['全角 / 半角', '转全角', '转半角'], utf8: ['UTF8 / 字符串', '字符串转 UTF8 字节', 'UTF8 字节转字符串'],
      unicode_cn: ['Unicode / 中文', '中文转 Unicode', 'Unicode 转中文'], roman: ['罗马数字', '数字转罗马', '罗马转数字'],
      gzip: ['Gzip', '压缩 (Base64)', '解压'], bin_text: ['文本 / 二进制', '转二进制', '二进制转文本'],
      svg2css: ['SVG / CSS', 'SVG 转 CSS data URL', '还原'], svg2base64: ['SVG / Base64', '编码', '解码']
    };
    var L = labels[mode] || labels.base64;
    TT.shell(tool, TT.panel(L[0], TT.area('src', null, '', 6) + TT.btnRow([['a', L[1], 'primary'], ['b', L[2]], ['cp', '复制'], ['swap', '结果移到输入']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    function conv(enc, s) {
      switch (mode) {
        case 'base64': case 'svg2base64': return enc ? b64(s) : unb64(s);
        case 'base64_hex': {
          if (enc) { var b = atob(b64(s)); return Array.from(b, function (c) { return hex(c.charCodeAt(0)); }).join(' '); }
          return unb64(btoa(TT.$('src').value.split(/\s+/).filter(Boolean).map(function (x) { return String.fromCharCode(parseInt(x, 16)); }).join('')));
        }
        case 'url_enc': case 'url_dec':
          if (enc) return encodeURIComponent(s);
          try { return decodeURIComponent(s); } catch (e) { return s.replace(/\+/g, ' '); }
        case 'unicode': case 'unicode_cn': return enc ? Array.from(s).map(function (c) { return '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'); }).join('') : s.replace(/\\u([0-9a-fA-F]{4})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); });
        case 'unicode_ascii': return enc ? Array.from(s).map(function (c) { return '&#' + c.codePointAt(0) + ';'; }).join('') : s.replace(/&#(\d+);/g, function (_, d) { return String.fromCodePoint(+d); });
        case 'escape': return enc ? escape(s) : unescape(s);
        case 'punycode': return enc ? punyEncode(s) : punyDecode(s);
        case 'str_ascii': return enc ? Array.from(s).map(function (c) { return c.charCodeAt(0); }).join(',') : s.split(/[\s,]+/).filter(Boolean).map(function (n) { return String.fromCharCode(+n); }).join('');
        case 'morse': return enc ? s.toUpperCase().split('').map(function (c) { return MORSE[c] || (c === ' ' ? '/' : ''); }).filter(Boolean).join(' ') : s.split(/\s+/).map(function (m) { return m === '/' ? ' ' : (MORSE_REV[m] || ''); }).join('');
        case 'hex_char': return enc ? Array.from(new TextEncoder().encode(s), function (b) { return hex(b); }).join(' ') : new TextDecoder().decode(new Uint8Array(s.split(/\s+/).filter(Boolean).map(function (x) { return parseInt(x, 16); })));
        case 'width': return enc ? s.replace(/[^\x00-\x7F]/g, function (c) { return c; }).replace(/[\x21-\x7E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0xFEE0); }).replace(/ /g, '\u3000') : s.replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/\u3000/g, ' ');
        case 'utf8': return enc ? Array.from(new TextEncoder().encode(s)).join(',') : new TextDecoder().decode(new Uint8Array(s.split(/[\s,]+/).filter(Boolean).map(Number)));
        case 'roman': {
          if (enc) { var n = parseInt(s, 10); if (!(n > 0 && n < 4000)) return '请输入 1~3999'; var r = ''; ROMAN.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } }); return r; }
          var up = s.toUpperCase(), total = 0;
          for (var i = 0; i < up.length; i++) {
            var v = ({ I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 })[up[i]];
            var nv = ({ I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 })[up[i + 1]] || 0;
            total += v < nv ? -v : v;
          }
          return total;
        }
        case 'bin_text': return enc ? Array.from(new TextEncoder().encode(s), function (b) { return b.toString(2).padStart(8, '0'); }).join(' ') : new TextDecoder().decode(new Uint8Array(s.split(/\s+/).filter(Boolean).map(function (b) { return parseInt(b, 2); })));
        case 'svg2css': return enc ? 'background-image:url("data:image/svg+xml,' + encodeURIComponent(s) + '");' : decodeURIComponent(s.replace(/.*?data:image\/svg\+xml,/, '').replace(/["');]+$/, ''));
        default: return s;
      }
    }
    function run(enc) {
      var s = TT.$('src').value;
      if (mode === 'gzip') {
        if (typeof pako === 'undefined') { TT.$('out').textContent = 'Gzip 组件未加载'; return; }
        var bytesToB64 = function (bytes) {
          var bin = '';
          for (var i = 0; i < bytes.length; i += 0x8000) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
          }
          return btoa(bin);
        };
        if (enc) {
          try { TT.$('out').textContent = bytesToB64(pako.gzip(s)); }
          catch (e) { TT.$('out').textContent = '压缩失败：' + e.message; }
        } else {
          try {
            var bin = atob(s.trim()), bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
            TT.$('out').textContent = new TextDecoder().decode(pako.ungzip(bytes));
          } catch (e) { TT.$('out').textContent = '解压失败：' + e.message; }
        }
        return;
      }
      if (mode === 'base64_file') {
        if (enc) { TT.pickFile('*', async function (f) { TT.$('out').textContent = await TT.readFile(f, false); }); }
        else {
          try {
            var parts = s.split(','), meta = parts[0], b = atob(parts[1] || s);
            var bytes = Uint8Array.from(b, function (c) { return c.charCodeAt(0); });
            var mime = (meta.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
            TT.download(new Blob([bytes], { type: mime }), 'output.bin');
            TT.$('out').textContent = '已下载文件（' + bytes.length + ' 字节）';
          } catch (e) { TT.$('out').textContent = '失败：' + e.message; }
        }
        return;
      }
      try { TT.$('out').textContent = conv(enc, s); } catch (e) { TT.$('out').textContent = '出错：' + e.message; }
    }
    TT.$('a').onclick = function () { run(true); };
    TT.$('b').onclick = function () { run(false); };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('swap').onclick = TT.debounce(function () { TT.$('src').value = TT.$('out').textContent; }, 200);
  };

  /* ---------- JSON / 结构化格式 ---------- */
  TT.renderers.format_json = function (tool, p) {
    var mode = p.mode || 'json_format';
    var labels = {
      json_format: 'JSON 格式化 / 压缩 / 校验', cookie_to_json: 'Cookie → JSON',
      json_to_cookie: 'JSON → Cookie', json_to_yaml: 'JSON ↔ YAML',
      json_to_get: 'JSON ↔ GET 查询串', json_to_ts: 'JSON → TypeScript 类型',
      xml_to_json: 'XML ↔ JSON'
    };
    var extra = mode === 'json_to_yaml' ? TT.select('dir', [['j2y', 'JSON → YAML'], ['y2j', 'YAML → JSON']]) :
                (mode === 'xml_to_json' ? TT.select('dir', [['x2j', 'XML → JSON'], ['j2x', 'JSON → XML']]) :
                (mode === 'json_to_get' ? TT.select('dir', [['j2g', 'JSON → GET'], ['g2j', 'GET → JSON']]) : ''));
    TT.shell(tool, TT.panel(labels[mode] || mode, '<div class="row">' + extra + '</div>' +
      TT.area('src', null, '', 8) + TT.btnRow([['go', '转换', 'primary'], ['cp', '复制'], ['swap', '结果移到输入']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    function xml2obj(xml) {
      var doc = new DOMParser().parseFromString(xml, 'application/xml');
      if (doc.querySelector('parsererror')) throw new Error('XML 格式错误');
      function node(n) {
        var kids = Array.from(n.children);
        if (!kids.length) return n.textContent.trim();
        var o = {};
        kids.forEach(function (k) { var v = node(k); if (o[k.tagName] != null) { if (!Array.isArray(o[k.tagName])) o[k.tagName] = [o[k.tagName]]; o[k.tagName].push(v); } else o[k.tagName] = v; });
        return o;
      }
      return node(doc.documentElement);
    }
    function obj2xml(o, root) {
      function build(v, tag) {
        if (v && typeof v === 'object') return Array.isArray(v) ? v.map(function (x) { return build(x, tag); }).join('') : '<' + tag + '>' + Object.keys(v).map(function (k) { return build(v[k], k); }).join('') + '</' + tag + '>';
        return '<' + tag + '>' + TT.esc(v) + '</' + tag + '>';
      }
      return build(o, root || 'root');
    }
    function tsType(v, name, indent) {
      indent = indent || '';
      if (Array.isArray(v)) return v.length ? tsType(v[0], name, indent) + '[]' : 'any[]';
      if (v && typeof v === 'object') return '{\n' + Object.keys(v).map(function (k) { return indent + '  ' + k + ': ' + tsType(v[k], k, indent + '  ') + ';'; }).join('\n') + '\n' + indent + '}';
      return typeof v;
    }
    TT.$('go').onclick = function () {
      var s = TT.$('src').value, dir = TT.$('dir') ? TT.$('dir').value : '', out = '';
      try {
        switch (mode) {
          case 'json_format': out = JSON.stringify(JSON.parse(s), null, 2); break;
          case 'cookie_to_json': {
            var o = {};
            s.split(/;\s*/).filter(Boolean).forEach(function (p) { var i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
            out = JSON.stringify(o, null, 2); break;
          }
          case 'json_to_cookie': {
            var j = JSON.parse(s);
            out = Object.keys(j).map(function (k) { return k + '=' + encodeURIComponent(j[k]); }).join('; '); break;
          }
          case 'json_to_yaml': out = dir === 'j2y' ? jsyaml.dump(JSON.parse(s)) : JSON.stringify(jsyaml.load(s), null, 2); break;
          case 'json_to_get': {
            if (dir === 'j2g') { var j2 = JSON.parse(s); out = Object.keys(j2).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(j2[k]); }).join('&'); }
            else { var q = new URLSearchParams(s.replace(/^\?/, '')); out = JSON.stringify(Object.fromEntries(q), null, 2); }
            break;
          }
          case 'json_to_ts': out = 'interface Root {\n' + Object.keys(JSON.parse(s)).map(function (k) { return '  ' + k + ': ' + tsType(JSON.parse(s)[k], k, '  ') + ';'; }).join('\n') + '\n}'; break;
          case 'xml_to_json': out = dir === 'x2j' ? JSON.stringify(xml2obj(s), null, 2) : obj2xml(JSON.parse(s)); break;
        }
      } catch (e) { out = '出错：' + e.message; }
      TT.$('out').textContent = out;
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('swap').onclick = TT.debounce(function () { TT.$('src').value = TT.$('out').textContent; }, 200);
  };

  /* ---------- 代码格式化 ---------- */
  TT.renderers.format_code = function (tool, p) {
    var mode = p.mode || 'code_format';
    TT.shell(tool, TT.panel('输入', TT.area('src', null, '', 8) +
      TT.btnRow([['go', '处理', 'primary'], ['cp', '复制'], ['swap', '结果移到输入']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    function num2en(n) {
      var u = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
      var t = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      if (n < 0) return 'minus ' + num2en(-n);
      if (n < 20) return u[n];
      if (n < 100) return t[Math.floor(n / 10)] + (n % 10 ? '-' + u[n % 10] : '');
      if (n < 1000) return u[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + num2en(n % 100) : '');
      if (n < 1e6) return num2en(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + num2en(n % 1000) : '');
      return String(n);
    }
    function rmbUpper(n) {
      var dig = '零壹贰叁肆伍陆柒捌玖', unit = ['', '拾', '佰', '仟'], big = ['', '万', '亿', '兆'];
      var neg = n < 0; n = Math.abs(Number(n)); if (!isFinite(n)) return '无效数字';
      var parts = n.toFixed(2).split('.'), int = parts[0], dec = parts[1], out = '', zero = false, gi = 0;
      while (int.length) {
        var g = int.slice(-4); int = int.slice(0, -4);
        var s = '', z = false;
        for (var i = 0; i < g.length; i++) {
          var d = +g[i], p = g.length - 1 - i;
          if (d === 0) z = true;
          else { if (z || (i === 0 && zero && gi > 0)) s += '零'; s += dig[d] + unit[p]; z = false; }
        }
        if (s) out = s + big[gi] + out;
        zero = zero || z; gi++;
      }
      out = (out || '零') + '元';
      if (+dec[0] || +dec[1]) {
        if (+dec[0]) out += dig[+dec[0]] + '角'; else if (+dec[1]) out += '零';
        if (+dec[1]) out += dig[+dec[1]] + '分';
      } else out += '整';
      return (neg ? '负' : '') + out;
    }
    function upperDate(s) {
      return s.replace(/\d/g, function (d) { return '零壹贰叁肆伍陆柒捌玖'[+d]; });
    }
    TT.$('go').onclick = function () {
      var s = TT.$('src').value, out = '';
      try {
        switch (mode) {
          case 'num2en': out = s.split(/\s+/).filter(Boolean).map(function (x) { return /^-?\d+$/.test(x) ? num2en(+x) : x; }).join(' '); break;
          case 'rmb2upper': out = rmbUpper(parseFloat(s)); break;
          case 'date2upper': out = upperDate(s); break;
          case 'html_escape': out = TT.esc(s); break;
          case 'px2rem': {
            var base = parseFloat(prompt('根字号 px（默认 16）', '16')) || 16;
            out = s.replace(/(\d+(?:\.\d+)?)px/gi, function (_, v) { return (parseFloat(v) / base).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + 'rem'; });
            break;
          }
          case 'html_wrap': {
            var lang = p.lang || 'JS';
            if (lang === 'UBB') out = s.replace(/<b>(.*?)<\/b>/g, '[b]$1[/b]').replace(/<i>(.*?)<\/i>/g, '[i]$1[/i]');
            else out = '// ' + lang + ' 包裹模板\nvar html = `' + s.replace(/`/g, '\\`') + '`;\ndocument.body.innerHTML = html;';
            break;
          }
          case 'code_format':
          case 'xml_format': {
            var indent = 0, lines = s.replace(/>\s*</g, '>\n<').split(/\r?\n/), res = [];
            lines.forEach(function (l) {
              l = l.trim(); if (!l) return;
              if (/^<\//.test(l)) indent = Math.max(0, indent - 1);
              res.push('  '.repeat(indent) + l);
              if (/^<[^!?/][^>]*[^/]>$/.test(l) && !/<\/[^>]+>$/.test(l)) indent++;
              if (/[{(]\s*$/.test(l) || /^\s*(if|else|for|while|function|class)\b.*\{$/.test(l)) indent++;
              if (/^\s*[})]/.test(l)) indent = Math.max(0, indent - 1);
            });
            out = mode === 'xml_format' ? res.join('\n') : s.replace(/;\s*/g, ';\n').replace(/\{\s*/g, '{\n').replace(/\}\s*/g, '}\n').split('\n').map(function (l, i, a) {
              var open = (a.slice(0, i).join('').match(/\{/g) || []).length - (a.slice(0, i).join('').match(/\}/g) || []).length;
              return '  '.repeat(Math.max(0, open)) + l.trim();
            }).join('\n');
            break;
          }
          default: out = s;
        }
      } catch (e) { out = '出错：' + e.message; }
      TT.$('out').textContent = out;
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('swap').onclick = TT.debounce(function () { TT.$('src').value = TT.$('out').textContent; }, 200);
  };

  /* ---------- 文本操作 ---------- */
  TT.renderers.text_op = function (tool, p) {
    var ops = [
      ['reverse', '文本反转'], ['dedup', '按行去重'], ['remove_blank', '去除空行'],
      ['sort_lines', '按行排序'], ['line_num', '添加行号'], ['repeat', '文本重复'],
      ['replace', '关键词批量替换'], ['insert', '批量插入字符'], ['fill', '文本填充'],
      ['case', '英文大小写'], ['extract_phone', '提取手机号'], ['extract_email', '提取邮箱'],
      ['extract_url', '提取网址'], ['extract_links', '提取 HTML 链接'], ['sensitive', '敏感词检测'],
      ['nl_to_p', '换行转 P 标签'], ['escape_to_newline', '\\n 转换行'], ['newline_to_escape', '换行转 \\n'],
      ['vertical', '竖排排版'], ['martian', '火星文'], ['kaomoji', '颜文字插入'],
      ['jianfan', '简繁转换（常用字）'], ['superscript_phone', '上标/下标电话号码'], ['zuci', '简单组词'], ['none', '直接处理']
    ];
    var op = p.op || 'none';
    TT.shell(tool,
      TT.panel('操作', '<div class="row">' + TT.select('op', ops, op) + '<span id="extra"></span></div>') +
      TT.panel('输入', TT.area('src', null, '', 7) + TT.btnRow([['go', '执行', 'primary'], ['cp', '复制结果'], ['swap', '结果移到输入']])) +
      TT.panel('结果', '<div class="out" id="out"></div>')
    );
    function extra() {
      var o = TT.$('op').value;
      if (o === 'replace') TT.$('extra').innerHTML = TT.field('查找', 'k1', '') + TT.field('替换为', 'k2', '');
      else if (o === 'insert') TT.$('extra').innerHTML = TT.field('插入字符', 'k1', '-') + TT.field('每隔 N 字符', 'k2', '2', 'number');
      else if (o === 'fill') TT.$('extra').innerHTML = TT.field('目标长度', 'k1', '20', 'number') + TT.field('填充字符', 'k2', '0');
      else if (o === 'repeat') TT.$('extra').innerHTML = TT.field('重复次数', 'k1', '2', 'number') + TT.field('分隔符', 'k2', '');
      else if (o === 'sensitive') TT.$('extra').innerHTML = TT.field('敏感词（逗号分隔）', 'k1', '赌博,诈骗,色情,暴力');
      else if (o === 'case') TT.$('extra').innerHTML = TT.select('k3', [['upper', '全部大写'], ['lower', '全部小写'], ['title', '首字母大写']]);
      else if (o === 'kaomoji') TT.$('extra').innerHTML = TT.field('颜文字', 'k1', '(๑•̀ㅂ•́)و✧');
      else TT.$('extra').innerHTML = '';
    }
    var trad = { '这': '這', '个': '個', '为': '為', '时': '時', '说': '說', '国': '國', '学': '學', '电': '電', '车': '車', '书': '書', '长': '長', '门': '門', '开': '開', '关': '關', '后': '後', '里': '裡', '发': '發', '会': '會', '云': '雲', '台': '臺', '与': '與', '无': '無', '页': '頁', '风': '風', '飞': '飛', '鱼': '魚', '马': '馬', '鸟': '鳥', '龙': '龍' };
    var simp = {}; Object.keys(trad).forEach(function (k) { simp[trad[k]] = k; });
    TT.$('op').onchange = extra; extra();
    TT.$('go').onclick = function () {
      var o = TT.$('op').value, s = TT.$('src').value, k1 = TT.$('k1') ? TT.$('k1').value : '', k2 = TT.$('k2') ? TT.$('k2').value : '';
      var lines = s.split(/\r?\n/);
      switch (o) {
        case 'reverse': s = Array.from(s).reverse().join(''); break;
        case 'dedup': s = Array.from(new Set(lines)).join('\n'); break;
        case 'remove_blank': s = lines.filter(function (l) { return l.trim(); }).join('\n'); break;
        case 'sort_lines': s = lines.sort(function (a, b) { return a.localeCompare(b, 'zh-CN'); }).join('\n'); break;
        case 'line_num': s = lines.map(function (l, i) { return (i + 1) + '. ' + l; }).join('\n'); break;
        case 'repeat': s = Array(Math.max(0, parseInt(k1, 10) || 2)).fill(s).join(k2); break;
        case 'replace': s = k1 ? s.split(k1).join(k2) : s; break;
        case 'insert': { var n = Math.max(1, parseInt(k2, 10) || 2); s = Array.from(s).map(function (c, i) { return (i && i % n === 0 ? k1 : '') + c; }).join(''); break; }
        case 'fill': { var len = parseInt(k1, 10) || 20; s = s.length >= len ? s.slice(0, len) : s + Array(len - s.length + 1).join(k2 || '0'); break; }
        case 'case': { var m = TT.$('k3').value; s = m === 'upper' ? s.toUpperCase() : (m === 'lower' ? s.toLowerCase() : s.replace(/\b\w/g, function (c) { return c.toUpperCase(); })); break; }
        case 'extract_phone': s = (s.match(/1[3-9]\d{9}/g) || []).join('\n'); break;
        case 'extract_email': s = (s.match(/[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/g) || []).join('\n'); break;
        case 'extract_url': s = (s.match(/https?:\/\/[^\s<>"'\u4e00-\u9fa5]+/g) || []).join('\n'); break;
        case 'extract_links': {
          var doc = new DOMParser().parseFromString('<div>' + s + '</div>', 'text/html');
          s = Array.from(doc.querySelectorAll('a[href],img[src]')).map(function (e) { return (e.getAttribute('href') || e.getAttribute('src')) + (e.textContent ? ' — ' + e.textContent.trim() : ''); }).join('\n');
          break;
        }
        case 'sensitive': { var words = k1.split(/[,，\s]+/).filter(Boolean); s = words.map(function (w) { return w + '：' + (s.split(w).length - 1) + ' 次'; }).join('\n'); break; }
        case 'nl_to_p': s = lines.filter(function (l) { return l.trim(); }).map(function (l) { return '<p>' + TT.esc(l) + '</p>'; }).join('\n'); break;
        case 'escape_to_newline': s = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t'); break;
        case 'newline_to_escape': s = s.replace(/\n/g, '\\n').replace(/\t/g, '\\t'); break;
        case 'vertical': s = Array.from(s).join('\n'); break;
        case 'martian': s = s.replace(/[啊哦呢吧吗的了我你他她它]/g, function (c) { return ({ '啊': '俄', '哦': '噢', '呢': '泥', '吧': '叭', '吗': '嘛', '的': '滴', '了': '辽', '我': '莪', '你': '伱', '他': '怹', '她': '姙', '它': '祂' })[c] || c; }); break;
        case 'kaomoji': s = s + ' ' + k1; break;
        case 'jianfan': s = Array.from(s).map(function (c) { return trad[c] || simp[c] || c; }).join(''); break;
        case 'superscript_phone': { var sup = '⁰¹²³⁴⁵⁶⁷⁸⁹', sub = '₀₁₂₃₄₅₆₇₈₉'; s = s.replace(/\d+/g, function (n) { return Array.from(n).map(function (d) { return sup[+d]; }).join('') + ' / ' + Array.from(n).map(function (d) { return sub[+d]; }).join(''); }); break; }
        case 'zuci': s = Array.from(s).slice(0, 20).map(function (c) { return c + '（' + c + '子 / ' + c + '儿 / 大' + c + '）'; }).join('\n'); break;
      }
      TT.$('out').textContent = s;
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
    TT.$('swap').onclick = TT.debounce(function () { TT.$('src').value = TT.$('out').textContent; }, 200);
  };

  TT.renderers.rich_editor = function (tool) {
    TT.shell(tool, TT.panel('富文本编辑器',
      '<div class="btns mb10">' +
      ['B|bold', 'I|italic', 'U|underline', 'H1|formatBlock:h1', 'H2|formatBlock:h2', 'P|formatBlock:p', '• 列表|insertUnorderedList', '1. 列表|insertOrderedList'].map(function (x) {
        return '<button class="btn sm" data-cmd="' + x + '">' + x.split('|')[0] + '</button>';
      }).join('') + '<button class="btn sm" id="clearfmt">清除格式</button></div>' +
      '<div id="ed" contenteditable="true" style="min-height:260px;padding:14px;border:1px solid var(--line-strong);border-radius:8px;background:#fff;outline:none"></div>' +
      TT.btnRow([['html', '查看 HTML', 'primary'], ['dl', '下载 HTML'], ['cp', '复制 HTML']]) +
      '<div class="out mt10" id="out"></div>'));
    TT.qa('[data-cmd]').forEach(function (b) {
      b.onmousedown = function (e) { e.preventDefault(); var c = b.dataset.cmd.split('|')[1]; document.execCommand(c.split(':')[0], false, c.split(':')[1]); };
    });
    TT.$('clearfmt').onmousedown = function (e) { e.preventDefault(); document.execCommand('removeFormat'); };
    TT.$('html').onclick = function () { TT.$('out').textContent = TT.$('ed').innerHTML; };
    TT.$('dl').onclick = function () { TT.download('<!DOCTYPE html><meta charset="utf-8">' + TT.$('ed').innerHTML, 'document.html', 'text/html'); };
    TT.$('cp').onclick = function () { TT.copy(TT.$('ed').innerHTML); };
  };

  TT.renderers.text_stats = function (tool) {
    TT.shell(tool, TT.panel('文本统计', TT.area('src', null, '', 8) + TT.btnRow([['go', '统计', 'primary']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = TT.$('src').value;
      TT.$('out').textContent = [
        '总字符数（含空白）：' + s.length,
        '非空白字符数：' + s.replace(/\s/g, '').length,
        '汉字数：' + (s.match(/[\u4e00-\u9fa5]/g) || []).length,
        '英文字母数：' + (s.match(/[A-Za-z]/g) || []).length,
        '数字数：' + (s.match(/\d/g) || []).length,
        '标点数：' + (s.match(/[，。！？、；："'()《》,.!?;:]/g) || []).length,
        '行数：' + (s ? s.split(/\r?\n/).length : 0),
        '词数（英文）：' + (s.match(/[A-Za-z]+/g) || []).length,
        '字节数（UTF-8）：' + new TextEncoder().encode(s).length
      ].join('\n');
    };
  };

  TT.renderers.article_format = function (tool) {
    TT.shell(tool, TT.panel('文章排版', TT.area('src', null, '', 10) + TT.btnRow([['go', '一键排版', 'primary'], ['cp', '复制']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var lines = TT.$('src').value.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      TT.$('out').textContent = lines.map(function (l) {
        if (/^[一二三四五六七八九十]+[、.]/.test(l) || /^\d+[、.）)]/.test(l)) return '\n' + l;
        return '　　' + l;
      }).join('\n').trim();
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  TT.renderers.bullshit = function (tool, p) {
    var kind = p.kind || 'goupi';
    var bank = kind === 'caihongpi' ? [
      '你这个思路太clever了，别人还在想怎么解，你已经把答案写完了。',
      '这执行力简直教科书级别，看得我都想给你鼓掌。',
      '审美在线、逻辑在线、效率还在线，三线合一属实难得。',
      '有你在，整个项目的靠谱程度直接拉满。',
      '这波操作又稳又漂亮，建议写入团队最佳实践。'
    ] : kind === 'soup' ? [
      '世上无难事，只要肯放弃。', '看似是困境，其实是另一个困境的入口。',
      '别灰心，至少今天还没变得更糟。', '条条大路通罗马，但罗马也要排队。',
      '只要心态够好，什么时候摆烂都来得及。'
    ] : [
      '众所周知，人类文明的发展与复选框的演进密不可分。',
      '从历史唯物主义的视角来看，这个问题本质上是一个关于维度的辩证命题。',
      '如果我们把视角拉长到宏观尺度，就不难发现，关键在于把握动态平衡。',
      '正如当代学者反复指出的，只有在交叉验证的基础上，才能形成可复用的范式。',
      '当然，我们也不能忽视另一面：任何结论都需要放到具体语境中重新审视。'
    ];
    TT.shell(tool, TT.panel('生成器', '<div class="row">' + TT.field('主题', 'topic', '本地工具箱') +
      TT.field('段落数', 'n', '3', 'number') + '</div>' + TT.btnRow([['go', '生成', 'primary'], ['cp', '复制']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var topic = TT.$('topic').value || '这件事', n = Math.max(1, Math.min(20, parseInt(TT.$('n').value, 10) || 3));
      var parts = [];
      for (var i = 0; i < n; i++) parts.push('关于「' + topic + '」，' + bank[Math.floor(Math.random() * bank.length)]);
      TT.$('out').textContent = parts.join('\n\n');
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  TT.renderers.pinyin = function (tool, p) {
    TT.shell(tool, TT.panel(p.dir === 'to_hanzi' ? '拼音转汉字（内置常用词库）' : '汉字转拼音（本地词典）',
      TT.area('src', '输入', p.dir === 'to_hanzi' ? 'nihao' : '你好世界', 4) +
      TT.btnRow([['go', '转换', 'primary'], ['cp', '复制']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    var dict = { nihao: '你好', shijie: '世界', zhongguo: '中国', gongju: '工具', xiangmu: '项目', kaifa: '开发', ceshi: '测试', xiezuo: '写作', 'nihaoshijie': '你好世界' };
    TT.$('go').onclick = function () {
      var s = TT.$('src').value.trim();
      if (p.dir === 'to_hanzi') TT.$('out').textContent = dict[s.toLowerCase()] || '词库中未找到「' + s + '」，可补充自定义映射';
      else if (window.pinyinPro) TT.$('out').textContent = pinyinPro.pinyin(s, { toneType: 'symbol', type: 'string' });
      else TT.$('out').textContent = '词典未加载';
    };
    TT.$('cp').onclick = function () { TT.copy(TT.$('out').textContent); };
  };

  TT.renderers.strokes = function (tool, p) {
    var map = { '一': 1, '二': 2, '三': 3, '四': 5, '五': 4, '六': 4, '七': 2, '八': 2, '九': 2, '十': 2, '人': 2, '大': 3, '小': 3, '山': 3, '水': 4, '火': 4, '木': 4, '金': 8, '土': 3, '日': 4, '月': 4, '明': 8, '好': 6, '中': 4, '国': 8, '工': 3, '具': 8, '你': 7, '我': 7, '他': 5, '天': 4, '地': 6, '风': 4, '云': 4 };
    var rev = {}; Object.keys(map).forEach(function (c) { (rev[map[c]] = rev[map[c]] || []).push(c); });
    TT.shell(tool, TT.panel(p.dir === 'strokes' ? '汉字笔画数查询' : '按笔画数查汉字',
      TT.area('src', p.dir === 'strokes' ? '输入汉字' : '输入笔画数', p.dir === 'strokes' ? '你好世界' : '3', 3) +
      TT.btnRow([['go', '查询', 'primary']])) + TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () {
      var s = TT.$('src').value.trim();
      TT.$('out').textContent = p.dir === 'strokes'
        ? Array.from(s).map(function (c) { return c + '：' + (map[c] || '?') + ' 画'; }).join('\n')
        : ('笔画数 ' + s + ' 常用字：' + ((rev[+s] || []).join(' ') || '暂无'));
    };
  };

  TT.renderers.wubi = function (tool) {
    var map = { '我': 'TRNT', '你': 'WQUG', '他': 'WBN', '的': 'RQYY', '一': 'GGLL', '是': 'JGHU', '了': 'BNNH', '不': 'GII', '在': 'DHFD', '人': 'WWLL', '有': 'DEF', '中': 'KHK', '大': 'DDLL', '为': 'OYLY', '上': 'HHGG', '国': 'LGYI', '工': 'AAGS', '具': 'HWU', '箱': 'TSHF' };
    TT.shell(tool, TT.panel('汉字转五笔码（86 版常用字表）', TT.area('src', null, '我你他工具箱', 4) + TT.btnRow([['go', '转换', 'primary']])) +
      TT.panel('结果', '<div class="out" id="out"></div>'));
    TT.$('go').onclick = function () { TT.$('out').textContent = Array.from(TT.$('src').value).map(function (c) { return c + '：' + (map[c] || '—'); }).join('\n'); };
  };

  TT.renderers.qr_decode = function (tool) {
    TT.shell(tool, TT.panel('上传二维码图片，本地解析（jsQR）',
      '<div class="drop" id="drop"><b>点击或拖入二维码图片</b>PNG / JPG / WebP，图片不会上传</div>' +
      '<div class="mt10" id="prev"></div><div class="out mt10" id="out"></div>'));
    function handle(file) {
      TT.readFile(file, false).then(TT.loadImage).then(function (img) {
        var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        TT.$('prev').innerHTML = '<img class="preview" src="' + c.toDataURL() + '">';
        var d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        var res = window.jsQR ? jsQR(d.data, d.width, d.height) : null;
        TT.$('out').textContent = res ? res.data : '未识别到二维码，可尝试更清晰的图片';
        if (res) TT.copy(res.data);
      });
    }
    TT.$('drop').onclick = function () { TT.pickFile('image/*', handle); };
    TT.$('drop').ondragover = function (e) { e.preventDefault(); this.classList.add('over'); };
    TT.$('drop').ondragleave = function () { this.classList.remove('over'); };
    TT.$('drop').ondrop = function (e) { e.preventDefault(); this.classList.remove('over'); if (e.dataTransfer.files[0]) handle(e.dataTransfer.files[0]); };
  };
})(window.TT);
