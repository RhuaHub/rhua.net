/**
 * 智能解析快递单信息字符串
 * @param {string} text 包含姓名、电话和地址的原始字符串
 * @returns {{name: string|null, phone: string|null, address: string|null}}
 */
function parse(text) {
  if (!text || typeof text !== 'string') {
    return { name: null, phone: null, address: null };
  }

  let workText = text.trim();
  const result = { name: null, phone: null, address: null };

  // ===== 关键词库 =====
  const provinceList = [
    '北京', '天津', '上海', '重庆', '河北', '山西', '辽宁', '吉林', '黑龙江', '江苏',
    '浙江', '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '海南',
    '四川', '贵州', '云南', '陕西', '甘肃', '青海', '台湾',
    '内蒙古', '广西', '西藏', '宁夏', '新疆', '香港', '澳门'
  ];
  const commonAddressKeywords = [
    '省', '市', '县', '区', '街道', '镇', '乡', '村', '小区', '公寓', '大厦',
    '广场', '花园', '中心', '路', '街', '道', '胡同', '巷', '弄', '号楼',
    '栋', '单元', '楼', '门', '层', '室', '户', '号', '幢'
  ];
  const allAddressKeywords = [...provinceList, ...commonAddressKeywords];
  const addressRegex = new RegExp(allAddressKeywords.join('|'));

  // ===== 预处理 =====
  // (a) 合并被空格/连字符分隔的 11 位手机号: "138 0013 8000" → "13800138000"
  const spacedPhoneRegex = /1[3-9](?:[\s\-]?\d){9}/g;
  workText = workText.replace(spacedPhoneRegex, m => m.replace(/[\s\-]/g, ''));

  // (b) 提取手机号
  const phoneRegex = /(1[3-9]\d{9})|(\d{3,4}-\d{7,8})/;
  const phoneMatch = workText.match(phoneRegex);
  if (phoneMatch) {
    result.phone = phoneMatch[0];
    workText = workText.replace(result.phone, ' __PHONE_PLACEHOLDER__ ');
    // 清理紧邻 phone 的国际区号 +86 / 86-，避免残留进姓名段
    workText = workText.replace(/\+?86[\s\-]?\s*__PHONE_PLACEHOLDER__/g, ' __PHONE_PLACEHOLDER__ ');
  }

  // (c) 提取带标签姓名 — 兼容少数民族姓名(最长 15 字)和中点 "·"
  const nameLabelRegex = /(?:收件人|联系人|姓名|收货人)[:：\s]*([一-龥·]{2,15})/;
  const nameLabelMatch = workText.match(nameLabelRegex);
  if (nameLabelMatch && nameLabelMatch[1]) {
    const captured = nameLabelMatch[1];
    const containsAdmin = /[省市县区镇乡]/.test(captured);
    const containsProvince = provinceList.some(p => captured.includes(p));
    if (containsAdmin || containsProvince) {
      // "收件人:浙江省嘉兴市某某" 这种异常输入：从最后一个 admin 字之后取尾部当姓名,
      // 前缀仍按地址处理。
      const adminCharRegex = /[省市县区镇乡街村盟]/g;
      let lastIdx = -1;
      let mm;
      while ((mm = adminCharRegex.exec(captured)) !== null) {
        lastIdx = mm.index;
      }
      if (lastIdx >= 0 && lastIdx < captured.length - 1) {
        const trailingName = captured.substring(lastIdx + 1);
        if (trailingName.length >= 2 && !provinceList.some(p => trailingName.includes(p))) {
          result.name = trailingName;
          workText = workText.replace(
            nameLabelMatch[0],
            ' ' + captured.substring(0, lastIdx + 1) + ' '
          );
        }
      }
      // 否则不采纳，留给后续启发式处理
    } else {
      result.name = captured;
      workText = workText.replace(nameLabelMatch[0], ' ');
    }
  }

  // (d) 剥离手机/地址标签词（要求带 :/： 分隔，避免误删地址中的同名词）
  const otherLabelRegex = /(?:手机号码|手机号|联系电话|电话|地址信息|详细地址|收货地址|收件地址)[:：]\s*/g;
  workText = workText.replace(otherLabelRegex, ' ');

  // ===== 主解析逻辑 =====
  let namePart = '';
  let addressPart = '';

  if (result.phone) {
    const parts = workText.split('__PHONE_PLACEHOLDER__').map(p => p.replace(/[,，\s]/g, ' ').trim());
    let part1 = parts[0] || '';
    let part2 = parts[1] || '';

    // 仅当标签姓名未识别时，启用末尾中文启发式
    if (!result.name) {
      const nameHeuristicRegex = /([一-龥·]{2,15})$/;
      const part1Match = part1.match(nameHeuristicRegex);
      if (part1Match) {
        const fullCaptured = part1Match[1];
        let potentialName = fullCaptured;
        // 末尾捕获若以地址关键词开头(如"栋杨小胖"、"号楼张三"、"小区李四"),
        // 从最后一个匹配到的地址关键词之后取真正的姓名,前缀回填到 part1 当地址。
        let lastKeywordEnd = 0;
        for (const kw of commonAddressKeywords) {
          const idx = potentialName.lastIndexOf(kw);
          if (idx !== -1) {
            const endPos = idx + kw.length;
            if (endPos > lastKeywordEnd && endPos < potentialName.length) {
              lastKeywordEnd = endPos;
            }
          }
        }
        let stripped = '';
        if (lastKeywordEnd > 0) {
          stripped = potentialName.substring(0, lastKeywordEnd);
          potentialName = potentialName.substring(lastKeywordEnd);
        }
        // 姓名长度≥2,且不能含主要行政区划字(省/市/县/区/镇/乡),否则视作地址段
        if (potentialName.length >= 2 && !/[省市县区镇乡]/.test(potentialName)) {
          namePart = potentialName;
          const idx = part1.lastIndexOf(fullCaptured);
          part1 = (part1.substring(0, idx) + stripped).trim();
        }
      }
    }

    const part1IsAddress = addressRegex.test(part1);
    const part2IsAddress = addressRegex.test(part2);

    if (part1IsAddress) {
      addressPart = (addressPart + ' ' + part1).trim();
    } else if (part1.length > 0 && part1.length <= 4) {
      namePart = (namePart + ' ' + part1).trim();
    } else {
      addressPart = (addressPart + ' ' + part1).trim();
    }

    if (part2IsAddress) {
      addressPart = (addressPart + ' ' + part2).trim();
    } else if (part2.length > 0 && part2.length <= 4) {
      namePart = (namePart + ' ' + part2).trim();
    } else {
      addressPart = (addressPart + ' ' + part2).trim();
    }
  } else {
    const addressMatch = workText.match(addressRegex);
    if (addressMatch) {
      const addressStartIndex = workText.indexOf(addressMatch[0]);
      namePart = workText.substring(0, addressStartIndex);
      addressPart = workText.substring(addressStartIndex);
    } else {
      if (workText.length <= 4) namePart = workText;
      else addressPart = workText;
    }
  }

  result.name = result.name || namePart.trim() || null;
  result.address = addressPart.trim() || null;

  // 修正：address 前缀可能是未识别的姓名
  if (!result.name && result.address) {
    let provinceIndex = -1;
    for (const province of provinceList) {
      const index = result.address.indexOf(province);
      if (index !== -1) {
        provinceIndex = index;
        break;
      }
    }
    if (provinceIndex > 0) {
      const potentialName = result.address.substring(0, provinceIndex).trim();
      if (potentialName) {
        result.name = potentialName;
        result.address = result.address.substring(provinceIndex).trim();
      }
    }
  }

  // ===== 清理 address：行政区划后插空格 =====
  if (result.address) {
    const adminKeywords = ['自治区', '自治州', '街道', '地区', '省', '市', '县', '区', '镇', '乡', '村', '盟'];
    const adminAlt = adminKeywords.join('|');
    // 非贪婪 + 负向先行：匹配 admin 后只在紧跟字符无法再开启 admin 时才接受，
    // 否则继续扩展 — 正确处理 "桐乡市"(县级市紧跟地级市) 这类层级地址。
    const keywordRegex = new RegExp(`([一-龥]+?(?:${adminAlt}))(?!(?:${adminAlt}))`, 'g');
    let address = result.address.replace(/\s+/g, '');
    result.address = address.replace(keywordRegex, '$1 ');
    result.address = result.address.replace(/[,，。]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!result.address) result.address = null;
  }

  // ===== 清理 name：去掉 +86、电话标签残留、内部空格 =====
  if (result.name) {
    result.name = result.name
      .replace(/\+?86[\s\-]?/g, '')
      .replace(/(?:电话|手机号码|手机号|手机)[:：]?/g, '')
      .replace(/\s+/g, '')
      .trim();
    if (!result.name) result.name = null;
  }

  return result;
}

window.parseAddress = parse;
