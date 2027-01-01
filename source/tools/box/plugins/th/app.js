'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let templates = [], selected = 'dy', history = [], renderTimer, toastTimer, parsed = false;
const storageKey = 'smartcuts.web.addresses.v1';
try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) history = saved.filter(x => x && ['name','phone','address'].every(k => typeof x[k] === 'string')).slice(0,20); } catch {}
function toast(message) { $('toast').textContent = message; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3200); }
function values() { return Object.fromEntries(['name','phone','address'].map(k => [k,$(k).value.trim()])); }
function valid() { const v=values(); if (!v.name || !v.phone || !v.address) { toast('请先填写完整的姓名、电话和地址'); return false; } return true; }
function saveHistory() { const v=values(); history = [v,...history.filter(x => JSON.stringify(x)!==JSON.stringify(v))].slice(0,20); try { localStorage.setItem(storageKey,JSON.stringify(history)); } catch { toast('浏览器存储不可用，图片仍可下载'); } }
function renderHistory() { $('history-count').textContent=history.length; $('history').replaceChildren(); for(const v of history) { const b=document.createElement('button'); b.className='history-item'; b.textContent=`${v.name} ${v.phone} · ${v.address}`; b.onclick=()=>{ for(const k of ['name','phone','address']) $(k).value=v[k]; showParsed(v); $('raw').value=`${v.name} ${v.phone} ${v.address}`; }; $('history').append(b); } }
// 静态表达式求值：避免 Function() 触发 CSP unsafe-eval 拦截，覆盖 templates.json 中的全部表达式写法
const getPath = (expr, d) => expr.trim().split('.').reduce((o, k) => o == null ? undefined : o[k], d);
const evalCond = (expr, d) => {
 const m = expr.trim().match(/^([\w.]+)\s*(===|!==)\s*'([^']*)'$/);
 if (m) { const v = getPath(m[1], d); return m[2] === '===' ? v === m[3] : v !== m[3]; }
 return !!getPath(expr, d);
};
function evalExpr(expr, d) {
 const s = expr.trim();
 let m;
 if ((m = s.match(/^([\w.]+)\s*\|\|\s*'([^']*)'$/))) return getPath(m[1], d) || m[2];
 if ((m = s.match(/^(.+?)\s*\?\s*'([^']*)'\s*:\s*'([^']*)'$/))) return evalCond(m[1], d) ? m[2] : m[3];
 if ((m = s.match(/^([\w.]+)\s*\+\s*([\w.]+)$/))) return Number(getPath(m[1], d)) + Number(getPath(m[2], d));
 return getPath(s, d);
}
function render() {
 const t=templates.find(x=>x.key===selected); if(!t)return;
 const v=values(), now=new Date();
 const d={...v,statusBarHeight:24,navBarHeight:44,selectedMethod:'self',selectedShipping:'self',addressCollapsed:false,returnAddress:v,merchantAddress:v,addressInfo:{name:v.name,phone:v.phone,detail:v.address},trackingNumber:'',selectedCompany:'',selectedExpress:'',canSubmit:false,countdown:'6天23小时59分',deadlineDate:`${now.getMonth()+1}月${now.getDate()}日`,returnInstruction:'请保持商品及包装完好，寄回前核对商家地址',currentTime:now.toTimeString().slice(0,5),discount:'3.0',randomHour:'23'};
 // Expressions come exclusively from the repository's trusted WXML templates.
 const html=t.html.replace(/\{\{([\s\S]*?)\}\}/g,(_,expression)=>{try{return esc(evalExpr(expression, d) ?? '');}catch{return '';}});
 $('preview').srcdoc=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=375"><style>${t.css}</style></head><body>${html}</body></html>`;
}
function initPlatforms() { for(const t of templates){const b=document.createElement('button');b.className='platform'+(t.key===selected?' active':'');b.setAttribute('aria-pressed',String(t.key===selected));b.innerHTML=`<img src="images/${esc(t.icon)}.png" alt=""><span>${esc(t.label)}</span>`;b.onclick=()=>{selected=t.key;document.querySelectorAll('.platform').forEach(el=>{el.classList.toggle('active',el===b);el.setAttribute('aria-pressed',String(el===b));});render();};$('platforms').append(b);} }
function splitAddress(address) {
 const value=String(address||'').trim(),compact=value.replace(/\s+/g,'');let rest=compact,region='';
 const take=re=>{const m=rest.match(re);if(m){region+=m[0];rest=rest.slice(m[0].length);return true;}return false;};
 const direct=take(/^(北京市|天津市|上海市|重庆市|香港特别行政区|澳门特别行政区)/);
 if(!direct)take(/^[\u4e00-\u9fff]{2,10}?(?:省|自治区)/);
 if(!direct)take(/^[\u4e00-\u9fff]{2,10}?(?:自治州|地区|市|盟)/);
 take(/^[\u4e00-\u9fff]{1,10}?(?:自治县|区|县|旗|市)/);
 let end=0,count=0;while(end<value.length&&count<region.length){if(!/\s/.test(value[end]))count++;end++;}
 return {region,detail:region?value.slice(end).trim():value};
}
function syncAddress(){ $('address').value=[$('region').value.trim(),$('detail').value.trim()].filter(Boolean).join(' '); }
function showParsed(v){const parts=splitAddress(v.address);for(const k of ['name','phone'])$(k).value=v[k]||'';$('region').value=parts.region;$('detail').value=parts.detail;syncAddress();parsed=true;$('parsed-panel').hidden=false;$('save').textContent='免费生成并下载截图';}
function parseInput(){const raw=$('raw').value.trim();if(!raw){toast('请先粘贴或输入地址');return false;}const v=window.parseAddress(raw);showParsed(v);toast(v.name&&v.phone&&v.address?'识别完成，请核对下方地址信息':'已提取部分信息，请补全下方空白字段');return true;}
$('parse').onclick=async()=>{
 const button=$('parse');button.disabled=true;
 try{if(navigator.clipboard&&window.isSecureContext){try{const text=await navigator.clipboard.readText();if(text.trim())$('raw').value=text.slice(0,2000);else if(!$('raw').value.trim()){toast('剪贴板为空，请粘贴或输入地址');return;}}catch{if(!$('raw').value.trim()){toast('未能读取剪贴板，请先手动粘贴地址');$('raw').focus();return;}}}else if(!$('raw').value.trim()){toast('当前浏览器不支持读取剪贴板，请先手动粘贴');$('raw').focus();return;}parseInput();}finally{button.disabled=false;}
};
$('raw').addEventListener('input',()=>{parsed=false;$('parsed-panel').hidden=true;$('save').textContent='解析地址';});
for(const k of ['name','phone','region','detail'])$(k).addEventListener('input',syncAddress);
$('show-history').onclick=()=>{const panel=$('history-panel');panel.hidden=!panel.hidden;$('show-history').setAttribute('aria-expanded',String(!panel.hidden));};
$('copy').onclick=async()=>{if(!valid())return;const v=values(),text=`${v.name} ${v.phone}\n${v.address}`;try{if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);else{const el=document.createElement('textarea');el.value=text;document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();if(!ok)throw Error('copy');}saveHistory();toast('地址已复制');}catch{toast('复制失败，请手动选择地址复制');}};
$('clear').onclick=()=>{history=[];try{localStorage.removeItem(storageKey);}catch{}renderHistory();toast('历史记录已清空');};
$('save').onclick=async()=>{
 if(!parsed){parseInput();return;}
 syncAddress();if(!valid())return;const button=$('save');button.disabled=true;button.textContent='正在生成图片…';
 try{
 const frame=$('preview'); await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('preview timeout')),10000);frame.onload=()=>{clearTimeout(timeout);frame.onload=null;resolve();};render();});
 const doc=frame.contentDocument;await doc.fonts.ready;await Promise.all([...doc.images].map(im=>im.complete?Promise.resolve():new Promise(resolve=>{im.onload=im.onerror=resolve;setTimeout(resolve,3000);})));
 const canvas=await html2canvas(doc.body,{scale:2,width:375,windowWidth:375,windowHeight:812,height:Math.max(812,doc.documentElement.scrollHeight,doc.body.scrollHeight),backgroundColor:'#ffffff',useCORS:true,logging:false});
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG export failed');
 const name=`截图管家-${templates.find(t=>t.key===selected).label}-${Date.now()}.png`;
 // 仅 iOS Safari 不支持 a.download，走 Web Share（分享面板可「存储到照片」）；桌面端直接下载，避免误触系统分享且无超时
 const isIOS=/iP(ad|hone|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let done=false;
 if(isIOS){try{const file=new File([blob],name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});done=true;toast('图片已生成');}}catch(e){if(e&&e.name==='AbortError')return;}}
 if(!done){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('图片已生成，请查看浏览器下载');}
 saveHistory();
 }catch(error){console.error(error);toast('图片生成失败，请刷新页面后重试');}finally{button.disabled=false;button.textContent='免费生成并下载截图';}
};
fetch('templates.json').then(r=>{if(!r.ok)throw Error('template load');return r.json();}).then(data=>{templates=data;initPlatforms();renderHistory();$('save').disabled=false;$('save').textContent='解析地址';}).catch(()=>{$('save').textContent='模板加载失败，请刷新';toast('模板加载失败，请刷新重试');});
