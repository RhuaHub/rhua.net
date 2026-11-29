(function () {
  var GOODS = [
    { id: 'bare', name: '准系统 8G+0', desc: '无内存 / 无硬盘', price: 1319 },
    { id: 'c256', name: '8G + 256G', desc: '8G 内存 + 256G 硬盘', price: 1969 },
    { id: 'c512', name: '8G + 512G', desc: '8G 内存 + 512G 硬盘', price: 2249 },
    { id: 'c1t', name: '8G + 1TB', desc: '8G 内存 + 1TB 硬盘', price: 2529 },
    { id: 'm256', name: '16G + 256G', desc: '16G 内存 + 256G 硬盘', price: 2119 },
    { id: 'm512', name: '16G + 512G', desc: '16G 内存 + 512G 硬盘', price: 2329 },
    { id: 'm1t', name: '16G + 1TB', desc: '16G 内存 + 1TB 硬盘', price: 2729 },
    { id: 'm2t', name: '16G + 2TB', desc: '16G 内存 + 2TB 硬盘', price: 3249 }
  ];

  var KEY = 'n100_cart_v1';
  var INFO_KEY = 'n100_ship_v1';
  var LAST_KEY = 'n100_last_order_v1';
  // 从微信收款码解出的收款链接（wxp:// 仅微信内可唤起）
  var WX_PAY_URL = 'wxp://f2f0AcUZ7uaXo_npYoSaB1o8e9dZgTVtFjV0ivqY5fbgQ9nUOhLW7oT21ZxSreNVbkAf';
  function inWeChat() { return /MicroMessenger/i.test(navigator.userAgent || ''); }
  var root = document.getElementById('n100-shop');
  if (!root) return;

  function load(key) {
    try {
      var raw = localStorage.getItem(key);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) { return {}; }
  }
  function save(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }
  function yuan(n) { return '¥' + Number(n).toLocaleString('zh-CN'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function find(id) {
    for (var i = 0; i < GOODS.length; i++) if (GOODS[i].id === id) return GOODS[i];
    return null;
  }

  var cart = load(KEY);
  var ship = load(INFO_KEY);
  var last = load(LAST_KEY);
  var orderNo = '';
  var submitted = false; // 当前订单号是否已成功提交到后端

  function totalQty() {
    var n = 0;
    for (var k in cart) if (cart.hasOwnProperty(k)) n += cart[k];
    return n;
  }
  function totalPrice() {
    var s = 0;
    for (var k in cart) if (cart.hasOwnProperty(k)) {
      var g = find(k);
      if (g) s += g.price * cart[k];
    }
    return s;
  }
  function cartLines() {
    var lines = [];
    for (var k in cart) if (cart.hasOwnProperty(k)) {
      var g = find(k);
      if (g) lines.push(g.name + ' ×' + cart[k] + '  ' + yuan(g.price * cart[k]));
    }
    return lines;
  }
  function orderText() {
    return '订单号：' + orderNo + '\n' +
      '商品：\n' + cartLines().join('\n') + '\n' +
      '合计：' + yuan(totalPrice()) + '\n' +
      '收货人：' + (ship.name || '') + '\n' +
      '手机号：' + (ship.phone || '') + '\n' +
      '收货地址：' + (ship.addr || '');
  }

  // 支付备注：微信转账时填这个，卖家据此关联订单
  function payNote() { return 'NS' + orderNo.replace(/^NS/, '') + ' ' + (ship.phone || ''); }

  function render() {
    var cards = GOODS.map(function (g) {
      return '<div class="np-card">' +
        '<div class="np-card-name">' + esc(g.name) + '</div>' +
        '<div class="np-card-desc">' + esc(g.desc) + '</div>' +
        '<div class="np-card-foot">' +
          '<span class="np-price">' + yuan(g.price) + '</span>' +
          '<button class="np-add" data-add="' + g.id + '">加入购物车</button>' +
        '</div>' +
      '</div>';
    }).join('');

    var items = Object.keys(cart).map(function (k) {
      var g = find(k);
      if (!g || !cart[k]) return '';
      return '<div class="np-item">' +
        '<div class="np-item-main">' +
          '<div class="np-item-name">' + esc(g.name) + '</div>' +
          '<div class="np-item-price">' + yuan(g.price * cart[k]) + '</div>' +
        '</div>' +
        '<div class="np-item-ops">' +
          '<div class="np-stepper">' +
            '<button data-minus="' + k + '" aria-label="减少">−</button>' +
            '<span>' + cart[k] + '</span>' +
            '<button data-plus="' + k + '" aria-label="增加">+</button>' +
          '</div>' +
          '<button class="np-del" data-del="' + k + '">删除</button>' +
        '</div>' +
      '</div>';
    }).join('');
    if (!items) items = '<div class="np-empty">购物车还是空的，选一个配置吧</div>';

    root.innerHTML =
      '<div class="np-wrap">' +
        '<div class="np-head">' +
          '<img class="np-hero-img" src="/img/product/n100-mini-pc.jpg" alt="N100 迷你主机">' +
          '<div class="np-hero-text">' +
            '<h1 class="np-title">N100 迷你主机</h1>' +
            '<p class="np-sub">BSLAY MINIPC-12 · 赛扬 N100 · 8 档配置可选</p>' +
            '<div class="np-from">售价 <strong>' + yuan(GOODS[0].price) + '</strong> 起</div>' +
            '<div class="np-head-actions">' +
              '<button class="np-primary" data-open="cart">去购物车 <span class="np-count" id="np-count">' + totalQty() + '</span></button>' +
              '<button class="np-ghost" data-open="query">查订单状态</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<h2 class="np-section-title">选择配置</h2>' +
        '<div class="np-grid">' + cards + '</div>' +
        '<div class="np-tip">价格含税，默认发顺丰。微信转账请在备注里填写订单号，付款后点「我已付款」登记，卖家核对到账后发货。</div>' +
      '</div>' +

      '<div class="np-mask" id="np-mask" data-close="1"></div>' +

      '<aside class="np-drawer" id="np-drawer" aria-label="购物车">' +
        '<div class="np-drawer-head">' +
          '<span>购物车</span>' +
          '<button class="np-x" data-close="1">×</button>' +
        '</div>' +
        '<div class="np-drawer-body">' + items + '</div>' +
        '<div class="np-drawer-foot">' +
          '<div class="np-total"><span>合计</span><strong>' + yuan(totalPrice()) + '</strong></div>' +
          '<button class="np-primary np-checkout" data-open="pay" ' + (totalQty() ? '' : 'disabled') + '>去结算 · 微信支付</button>' +
          '<button class="np-clear" data-clear="1">清空购物车</button>' +
        '</div>' +
      '</aside>' +

      '<div class="np-modal" id="np-modal" role="dialog" aria-modal="true" aria-label="微信支付">' +
        '<div class="np-modal-inner">' +
          '<button class="np-x np-modal-x" data-close="1">×</button>' +
          '<h3>微信支付</h3>' +
          '<div class="np-pay-amount">' + yuan(totalPrice()) + '</div>' +
          '<button class="np-back-cart" data-open="cart">← 返回修改购物车</button>' +
          '<div class="np-form-title">收货信息</div>' +
          '<div class="np-form">' +
            '<input id="np-name" type="text" maxlength="30" placeholder="收货人姓名" value="' + esc(ship.name) + '">' +
            '<input id="np-phone" type="tel" maxlength="20" placeholder="手机号" value="' + esc(ship.phone) + '">' +
            '<input id="np-addr" type="text" maxlength="120" placeholder="收货地址（省市区街道门牌）" value="' + esc(ship.addr) + '">' +
          '</div>' +
          '<div class="np-order"><span>订单号</span><code id="np-order-no">' + esc(orderNo) + '</code>' +
            '<button data-copy="1" id="np-copy">复制</button></div>' +
          '<button class="np-note-copy" data-copynote="1">复制付款备注（订单号+手机号）</button>' +
          '<button class="np-submit" data-submit="1">提交订单</button>' +
          '<div class="np-pay-block" id="np-pay-block">' +
            '<div class="np-form-title">提交订单后，点按钮付款</div>' +
            '<button class="np-pay-now" data-paynow="1" id="np-pay-now" disabled>微信付款 · ' + yuan(totalPrice()) + '</button>' +
            '<p class="np-pay-hint">点付款按钮唤起微信收款，转账备注请填订单号（可一键复制）</p>' +
            '<div class="np-qr-wrap" id="np-qr-wrap" hidden>' +
              '<div class="np-qr"><img src="/img/wechat-pay-qr.png" alt="微信收款码"></div>' +
              '<p class="np-qr-tip">若付款按钮打不开，请用微信扫此码付款</p>' +
            '</div>' +
            '<button class="np-qr-toggle" data-qrToggle="1" id="np-qr-toggle">打不开？显示收款码</button>' +
          '</div>' +
          '<div class="np-paid-block" id="np-paid-block">' +
            '<div class="np-form-title">已付款？登记一下，卖家会优先核对</div>' +
            '<input id="np-paid-ref" type="text" maxlength="40" placeholder="微信账单尾号/交易单号后几位（选填）">' +
            '<button class="np-paid-btn" data-paid="1" id="np-paid-btn" disabled>我已付款 · 登记</button>' +
          '</div>' +
          '<div class="np-msg" id="np-msg"></div>' +
          '<p class="np-pay-note">提交订单后即可登记。登记仅表示你已付款，卖家核对微信到账后会把状态改为「已付款」并安排发货。</p>' +
        '</div>' +
      '</div>' +

      '<div class="np-modal" id="np-query-modal" role="dialog" aria-modal="true" aria-label="查询订单">' +
        '<div class="np-modal-inner">' +
          '<button class="np-x np-modal-x" data-close="1">×</button>' +
          '<h3>查订单状态</h3>' +
          '<div class="np-form">' +
            '<input id="np-q-order" type="text" maxlength="40" placeholder="订单号，如 NS12345678' + (last.orderNo ? '（上次：' + esc(last.orderNo) + '）' : '') + '" value="' + esc(last.orderNo || '') + '">' +
            '<input id="np-q-phone" type="tel" maxlength="20" placeholder="下单手机号" value="' + esc(ship.phone || '') + '">' +
          '</div>' +
          '<button class="np-submit" data-query="1" id="np-query-btn">查询</button>' +
          '<div class="np-query-result" id="np-query-result"></div>' +
        '</div>' +
      '</div>';
  }

  // 重建整块 DOM 时保留当前打开的面板，避免编辑购物车后抽屉/弹窗被意外关掉
  function rerender() {
    var ids = ['np-mask', 'np-drawer', 'np-modal', 'np-query-modal'];
    var state = {};
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      state[id] = !!(el && el.classList.contains('on'));
    });
    render();
    ids.forEach(function (id) {
      if (state[id]) {
        var el = document.getElementById(id);
        if (el) el.classList.add('on');
      }
    });
  }

  function msg(text) {
    var el = document.getElementById('np-msg');
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    setTimeout(function () { el.textContent = ''; el.classList.remove('on'); }, 3000);
  }
  function qmsg(text) {
    var el = document.getElementById('np-query-result');
    if (!el) return;
    el.innerHTML = '<div class="np-q-note">' + esc(text) + '</div>';
  }
  function copy(text, btn, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (btn) { var old = btn.textContent; btn.textContent = '已复制'; setTimeout(function () { btn.textContent = old; }, 1800); }
        if (done) done();
      }).catch(function () { msg('复制失败，请手动选择文本复制'); });
    } else {
      msg('当前浏览器不支持自动复制，请手动选择文本复制');
    }
  }
  // 付款按钮：先复制备注到剪贴板，再唤起微信收款
  function payNow() {
    syncShip();
    if (!submitted) { msg('请先提交订单，再点付款'); return; }
    var note = payNote();
    function go() {
      if (inWeChat()) {
        window.location.href = WX_PAY_URL;
      } else {
        var wrap = document.getElementById('np-qr-wrap');
        if (wrap) wrap.hidden = false;
        var tg = document.getElementById('np-qr-toggle');
        if (tg) tg.hidden = true;
        msg('请在微信中打开本页点付款，或长按下方收款码用微信扫码');
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(note).then(function () {
        msg('付款备注已复制，粘贴到转账备注栏');
        go();
      }).catch(function () { msg('复制失败，付款备注：' + note); go(); });
    } else {
      msg('请手动复制付款备注：' + note);
      go();
    }
  }

  // 购物车内容变化：通知后端把已提交的旧订单标记作废，再重置本地订单号
  // 提示以后端回执为准：Worker 未部署/网络异常时只提示重新提交，不谎称已作废
  function invalidateOrder() {
    if (submitted && orderNo && ship.phone) {
      var no = orderNo;
      var ph = ship.phone;
      fetch('/api/order/void', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNo: no, phone: ph }),
        keepalive: true
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && res.ok === true) {
          msg('旧订单 ' + no + ' 已作废，请重新提交新订单');
        } else if (res && res.ok === false && res.status) {
          msg('旧单未作废：' + (res.error || '') + '（订单号 ' + no + '）');
        } else {
          msg('购物车已修改，请重新提交新订单');
        }
      }).catch(function () { msg('购物车已修改，请重新提交新订单'); });
    }
    orderNo = '';
    submitted = false;
  }

  // 统一处理购物车编辑：作废旧单 -> 改数量 -> 保存 -> 重绘（保留打开的面板）
  function editCart(mutate) {
    invalidateOrder();
    mutate();
    save(KEY, cart);
    rerender();
  }

  function submitOrder(btn) {
    syncShip();
    if (submitted) { msg('订单已提交，无需重复提交'); return; }
    if (!ship.name || !ship.phone || !ship.addr) {
      msg('请先填写收货人、手机号和收货地址');
      return;
    }
    var oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '提交中...';
    var items = [];
    for (var k in cart) if (cart.hasOwnProperty(k)) {
      var g = find(k);
      if (g) items.push({ name: g.name, qty: cart[k], amount: g.price * cart[k] });
    }
    fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNo: orderNo, items: items,
        name: ship.name, phone: ship.phone, addr: ship.addr, amount: totalPrice()
      })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res.ok) {
        btn.disabled = true;
        btn.textContent = '已提交';
        submitted = true;
        last = { orderNo: orderNo, phone: ship.phone };
        save(LAST_KEY, last);
        var pb = document.getElementById('np-paid-btn');
        if (pb) pb.disabled = false;
        var payBtn = document.getElementById('np-pay-now');
        if (payBtn) payBtn.disabled = false;
        msg(res.duplicate ? '订单已提交过，无需重复提交' : '订单已提交，点付款按钮唤起微信');
      } else {
        btn.disabled = false;
        btn.textContent = oldText;
        msg('提交失败：' + (res.error || '未知错误') + '，请复制订单信息发给卖家');
      }
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = oldText;
      msg('网络异常，请复制订单信息发给卖家');
    });
  }

  // 买家登记已付款：写 D1 + 同步飞书待核对
  function registerPaid(btn) {
    if (!submitted) { msg('请先提交订单'); return; }
    var refEl = document.getElementById('np-paid-ref');
    var paidRef = refEl ? refEl.value.trim() : '';
    var oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '登记中...';
    fetch('/api/order/paid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNo: orderNo, phone: ship.phone, paidRef: paidRef })
    }).then(function (r) { return r.json(); }).then(function (res) {
      btn.disabled = false;
      btn.textContent = oldText;
      if (res.ok) {
        msg(res.duplicate ? '已登记过，等待卖家核对' : '登记成功，等待卖家核对到账');
      } else {
        msg('登记失败：' + (res.error || '未知错误'));
      }
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = oldText;
      msg('网络异常，登记失败');
    });
  }

  var STATUS_TEXT = {
    '待确认': '待付款',
    '待核对': '已登记付款 · 卖家核对中',
    '已付款': '卖家已确认收款 · 待发货',
    '已发货': '已发货',
    '已完成': '已完成',
    '已取消': '已取消',
    '已作废': '已作废 · 订单已更新，请勿按此单付款',
    '退货中': '退货处理中 · 请留意卖家通知',
    '已退款': '已退款 · 售后完成'
  };
  var RETURN_STATUS_TEXT = {
    '申请中': '退货申请中 · 等待卖家确认',
    '待寄回': '请按卖家提供的地址寄回商品',
    '已寄回': '商品已寄回 · 等待卖家验收',
    '已退款': '退款已完成',
    '已拒绝': '退货申请未通过 · 详见卖家说明'
  };

  function qrow(label, value, copyable) {
    if (!value) return '';
    var v = esc(value);
    return '<div class="np-q-row"><span>' + esc(label) + '</span>' +
      (copyable
        ? '<code>' + v + '</code><button class="np-q-copy" data-copytext="' + v + '">复制</button>'
        : '<b>' + v + '</b>') +
      '</div>';
  }

  // 查询结果卡片：状态 + 明细 + 发货详情 + 退货/售后详情 + 申请入口
  function buildQueryHTML(res) {
    var lines = (res.items || []).map(function (it) {
      return '<div class="np-q-line">' + esc(it.config_name) + ' ×' + it.qty + ' · ' + yuan(it.amount) + '</div>';
    }).join('');
    var h = '<div class="np-q-card">' +
      '<div class="np-q-status">' + esc(STATUS_TEXT[res.status] || res.status) + '</div>' +
      '<div class="np-q-no">订单号 ' + esc(res.orderNo) + '</div>' +
      lines +
      '<div class="np-q-total">合计 ' + yuan(res.amount) + ' · 下单 ' + esc(res.createdAt || '') + '</div>' +
      (res.paidAt ? '<div class="np-q-paid">付款登记 ' + esc(res.paidAt) + '</div>' : '');

    var s = res.shipping;
    if (s) {
      h += '<div class="np-q-block"><div class="np-q-block-t">发货详情</div>' +
        qrow('物流公司', s.company) +
        qrow('运单号', s.trackingNo, true) +
        qrow('发货时间', s.shippedAt) +
        qrow('随货说明', s.note) +
        '</div>';
    }

    var ri = res.returnInfo;
    var shop = res.shop || {};
    h += '<div class="np-q-block"><div class="np-q-block-t">退货 / 售后</div>';
    if (ri) {
      h += (ri.status ? '<div class="np-q-badge">' + esc(RETURN_STATUS_TEXT[ri.status] || ri.status) + '</div>' : '') +
        qrow('退货原因', ri.reason) +
        qrow('申请时间', ri.applyAt) +
        qrow('寄回物流', (ri.returnCompany || '') + (ri.returnNo ? ' ' + ri.returnNo : '')) +
        qrow('卖家说明', ri.note) +
        qrow('退款金额', ri.refundAmount != null ? yuan(ri.refundAmount) : '') +
        qrow('退款时间', ri.refundAt);
    }
    h += '<div class="np-q-tip">售后联系：' + esc(shop.returnContact || 'admin@rhua.net') + '<br>' +
      '退货地址：' + esc(shop.returnAddress || '请先联系卖家确认，勿直接寄回') + '</div>';
    if (shop.returnPolicy) h += '<div class="np-q-tip">' + esc(shop.returnPolicy) + '</div>';
    if (res.canRequestReturn) {
      h += '<button class="np-return-open" data-return-open="1">需要退货？填写申请</button>' +
        '<div class="np-return-form" id="np-return-form" hidden>' +
          '<textarea id="np-return-reason" maxlength="300" placeholder="请填写退货原因（如：配置买错、收到有瑕疵）"></textarea>' +
          '<button class="np-return-submit" data-return-submit="1">提交退货申请</button>' +
        '</div>';
    }
    h += '</div></div>';
    return h;
  }

  // 买家提交退货申请：成功后自动重新查询，刷新卡片
  function submitReturnRequest(btn) {
    var ta = document.getElementById('np-return-reason');
    var reason = ta ? String(ta.value || '').trim() : '';
    if (!reason) { qmsg('请填写退货原因'); return; }
    var no = String((document.getElementById('np-q-order') || {}).value || '').trim();
    var phone = String((document.getElementById('np-q-phone') || {}).value || '').trim();
    if (!no || !phone) { qmsg('请填写订单号和手机号'); return; }
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = '提交中...';
    fetch('/api/order/return/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNo: no, phone: phone, reason: reason })
    }).then(function (r) { return r.json(); }).then(function (res) {
      btn.disabled = false;
      btn.textContent = old;
      if (res.ok) {
        qmsg(res.duplicate ? '退货申请已提交过，正在刷新' : '退货申请已提交，正在刷新');
        var qb = document.getElementById('np-query-btn');
        if (qb) queryOrder(qb);
      } else {
        qmsg('申请失败：' + (res.error || '未知错误'));
      }
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = old;
      qmsg('网络异常，申请失败');
    });
  }

  function queryOrder(btn) {
    var no = (document.getElementById('np-q-order') || {}).value;
    var phone = (document.getElementById('np-q-phone') || {}).value;
    no = String(no || '').trim();
    phone = String(phone || '').trim();
    if (!no || !phone) { qmsg('请填写订单号和手机号'); return; }
    last = { orderNo: no, phone: phone };
    save(LAST_KEY, last);
    var oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '查询中...';
    fetch('/api/order/query?orderNo=' + encodeURIComponent(no) + '&phone=' + encodeURIComponent(phone))
      .then(function (r) { return r.json(); }).then(function (res) {
        btn.disabled = false;
        btn.textContent = oldText;
        var el = document.getElementById('np-query-result');
        if (!el) return;
        if (!res.ok) { qmsg(res.error || '查询失败'); return; }
        el.innerHTML = buildQueryHTML(res);
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = oldText;
        qmsg('网络异常，查询失败');
      });
  }

  function syncShip() {
    var n = document.getElementById('np-name');
    var p = document.getElementById('np-phone');
    var a = document.getElementById('np-addr');
    if (n) ship.name = n.value;
    if (p) ship.phone = p.value;
    if (a) ship.addr = a.value;
    save(INFO_KEY, ship);
  }

  function open(which) {
    var mask = document.getElementById('np-mask');
    var drawer = document.getElementById('np-drawer');
    var modal = document.getElementById('np-modal');
    var query = document.getElementById('np-query-modal');
    if (mask) mask.classList.add('on');
    if (drawer) drawer.classList.toggle('on', which === 'cart');
    if (modal) modal.classList.remove('on');
    if (query) query.classList.remove('on');
    if (which === 'pay') {
      if (!orderNo) { orderNo = 'NS' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 900 + 100); submitted = false; }
      var noEl = document.getElementById('np-order-no');
      if (noEl) noEl.textContent = orderNo;
      var pb = document.getElementById('np-paid-btn');
      if (pb) pb.disabled = !submitted;
      var payBtn = document.getElementById('np-pay-now');
      if (payBtn) payBtn.disabled = !submitted;
      var sb = document.querySelector('#np-modal [data-submit]');
      if (sb) { sb.disabled = !!submitted; sb.textContent = submitted ? '已提交' : '提交订单'; }
      if (modal) modal.classList.add('on');
    }
    if (which === 'query') {
      var el = document.getElementById('np-query-result');
      if (el) el.innerHTML = '';
      if (query) query.classList.add('on');
    }
  }
  function closeAll() {
    document.getElementById('np-mask').classList.remove('on');
    document.getElementById('np-drawer').classList.remove('on');
    var m = document.getElementById('np-modal'); if (m) m.classList.remove('on');
    var q = document.getElementById('np-query-modal'); if (q) q.classList.remove('on');
  }

  root.addEventListener('input', function (e) {
    if (e.target.id === 'np-name' || e.target.id === 'np-phone' || e.target.id === 'np-addr') syncShip();
  });

  root.addEventListener('click', function (e) {
    var t = e.target;
    var add = t.getAttribute('data-add');
    if (add) {
      editCart(function () { cart[add] = (cart[add] || 0) + 1; });
      open('cart'); return;
    }
    var minus = t.getAttribute('data-minus');
    if (minus) {
      editCart(function () {
        cart[minus] = (cart[minus] || 0) - 1;
        if (cart[minus] <= 0) delete cart[minus];
      });
      return;
    }
    var plus = t.getAttribute('data-plus');
    if (plus) {
      editCart(function () { cart[plus] = (cart[plus] || 0) + 1; });
      return;
    }
    var del = t.getAttribute('data-del');
    if (del) {
      editCart(function () { delete cart[del]; });
      return;
    }
    if (t.getAttribute('data-clear')) {
      editCart(function () { cart = {}; });
      return;
    }
    var op = t.getAttribute('data-open');
    if (op) { open(op); return; }
    if (t.getAttribute('data-close')) { closeAll(); return; }
    if (t.getAttribute('data-copy')) {
      copy(document.getElementById('np-order-no').textContent, t); return;
    }
    if (t.getAttribute('data-copytext')) {
      copy(t.getAttribute('data-copytext'), t); return;
    }
    if (t.getAttribute('data-return-open')) {
      var rf = document.getElementById('np-return-form');
      if (rf) {
        rf.hidden = !rf.hidden;
        if (!rf.hidden) { var rta = document.getElementById('np-return-reason'); if (rta) rta.focus(); }
      }
      return;
    }
    if (t.getAttribute('data-return-submit')) {
      submitReturnRequest(t); return;
    }
    if (t.getAttribute('data-copynote')) {
      copy(payNote(), t, function () { msg('付款备注已复制，转账时粘贴到备注栏'); }); return;
    }
    if (t.getAttribute('data-paynow')) { payNow(); return; }
    if (t.getAttribute('data-qrtoggle')) {
      var wrap = document.getElementById('np-qr-wrap');
      var tg = document.getElementById('np-qr-toggle');
      if (wrap) {
        wrap.hidden = !wrap.hidden;
        if (tg) tg.textContent = wrap.hidden ? '打不开？显示收款码' : '收起收款码';
      }
      return;
    }
    if (t.getAttribute('data-submit')) {
      submitOrder(t);
      return;
    }
    if (t.getAttribute('data-paid')) {
      registerPaid(t);
      return;
    }
    if (t.getAttribute('data-query')) {
      queryOrder(t);
      return;
    }
  });

  render();
})();
