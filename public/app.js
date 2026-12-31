/* Spada Design — infinite-canvas design board (vanilla JS + SVG, zero dependencies) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = () => Math.random().toString(36).slice(2, 8);
  const escS = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2400);
  }

  /* ---------------- settings ---------------- */
  const LS = { settings: 'spada-design:settings' };
  const DEFAULT_CFG = { baseUrl: '', apiKey: '', apiStyle: 'openai', model: '', imageModel: '', temperature: 0.8, maxTokens: 2048, topP: 1, system: '' };
  let cfg = { ...DEFAULT_CFG, ...loadJSON(LS.settings, {}) };
  let serverCfg = {};
  function loadJSON(k, f) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } }
  function isConfigured() { return Boolean(cfg.baseUrl) && location.protocol.startsWith('http'); }

  /* ---------------- element factories ---------------- */
  function baseEl(type, extra) {
    return Object.assign({ id: uid(), type, x: 0, y: 0, w: 200, h: 120, fill: 'transparent', stroke: 'transparent', strokeW: 0, radius: 16, text: '', fontSize: 22, fontWeight: 600, color: '#ffffff', opacity: 1, href: '' }, extra);
  }
  const T = {
    rect: (x, y, w, h, fill, o = {}) => baseEl('rect', { x, y, w, h, fill, stroke: o.stroke || 'transparent', strokeW: o.strokeW || 0, radius: o.radius ?? 16, text: o.text || '', fontSize: o.fontSize || 20, fontWeight: o.fontWeight || 600, color: o.color || '#ffffff', opacity: o.opacity ?? 1 }),
    ellipse: (x, y, w, h, fill, o = {}) => baseEl('ellipse', { x, y, w, h, fill, opacity: o.opacity ?? 1, stroke: o.stroke || 'transparent', strokeW: o.strokeW || 0 }),
    text: (x, y, w, h, text, o = {}) => baseEl('text', { x, y, w, h, text, fontSize: o.fontSize || 32, fontWeight: o.fontWeight || 700, color: o.color || '#ffffff' }),
    line: (x, y, x2, y2, color, sw = 2.5) => baseEl('line', { x, y, w: x2 - x, h: y2 - y, stroke: color || '#9aa3b5', strokeW: sw }),
  };

  /* ---------------- templates ---------------- */
  const TEMPLATES = [
    { id: 'poster', name: 'AI 办公海报', sub: '深色主视觉 · 1280×800', colors: ['#3a2a7a', '#d4ff4f', '#1c1f27'], build: () => ({ bg: '#141519', elements: [
      T.ellipse(790, -220, 760, 760, '#4c3aa8', { opacity: 0.45 }),
      T.ellipse(1040, 120, 150, 150, '#d4ff4f'),
      T.ellipse(940, 66, 52, 52, '#ff6ec7'),
      T.rect(80, 72, 250, 44, '#242833', { radius: 22, stroke: '#3a4050', strokeW: 1, text: 'SPADA DESIGN · 1.0', fontSize: 15, color: '#d4ff4f', fontWeight: 700 }),
      T.text(72, 146, 780, 240, '把想法\n画成看得见的设计', { fontSize: 86, fontWeight: 800, color: '#ffffff' }),
      T.text(80, 420, 720, 60, '无限画布 · 模板库 · SVG / PNG 导出 · AI 生图', { fontSize: 21, fontWeight: 500, color: '#9aa3b5' }),
      T.rect(80, 505, 250, 140, '#1c1f27', { stroke: '#2e3340', strokeW: 1, radius: 16, text: '01 模板开场\n选择模板，30 秒搭好初稿', fontSize: 17, fontWeight: 500, color: '#c8cedb' }),
      T.rect(350, 505, 250, 140, '#1c1f27', { stroke: '#2e3340', strokeW: 1, radius: 16, text: '02 自由排版\n拖拽、缩放、改色实时生效', fontSize: 17, fontWeight: 500, color: '#c8cedb' }),
      T.rect(620, 505, 250, 140, '#1c1f27', { stroke: '#2e3340', strokeW: 1, radius: 16, text: '03 一键导出\nAI 生图插入画布，导出 SVG / PNG', fontSize: 17, fontWeight: 500, color: '#c8cedb' }),
      T.rect(80, 690, 236, 56, '#d4ff4f', { radius: 28, text: '立即体验 →', fontSize: 20, color: '#14170a', fontWeight: 800 }),
    ] }) },
    { id: 'roadmap', name: '年度产品路线图', sub: '四季度规划 · 深色', colors: ['#8b5cf6', '#4cc9f0', '#d4ff4f'], build: () => ({ bg: '#0e1015', elements: [
      T.text(70, 50, 620, 60, '2026 产品路线图', { fontSize: 44, fontWeight: 800, color: '#ffffff' }),
      T.text(72, 116, 720, 34, '从 0 到 1：AI 办公套件的四个季度', { fontSize: 18, fontWeight: 500, color: '#8b93a4' }),
      ...[['#8b5cf6', 'Q1 · 打底\nMVP 内测\n文档问答上线\n导出链路打通'], ['#4cc9f0', 'Q2 · 发布\n1.0 正式发布\n一句话 PPT\n开放文档转换'], ['#d4ff4f', 'Q3 · 协作\n团队空间\n模板中心\n权限与共享'], ['#ff6ec7', 'Q4 · 企业\n私有化部署\n审计日志\n年度复盘']].flatMap(([c, txt], i) => [
        T.rect(70 + i * 300, 180, 270, 350, '#181b22', { stroke: '#2b303c', strokeW: 1, radius: 16 }),
        T.rect(70 + i * 300, 180, 270, 9, c, { radius: 4 }),
        T.text(88 + i * 300, 210, 236, 300, txt, { fontSize: 19, fontWeight: 600, color: '#d5dae6' }),
      ]),
      T.rect(70, 580, 1170, 108, '#161a26', { stroke: '#2b303c', strokeW: 1, radius: 16, text: '北极星指标：周活跃团队数 · 全年目标：5 万注册用户 / 1 万周活', fontSize: 19, fontWeight: 600, color: '#d4ff4f' }),
    ] }) },
    { id: 'flow', name: '用户使用流程', sub: '四步流程 · 浅色', colors: ['#4f46e5', '#ffffff', '#d4ff4f'], build: () => ({ bg: '#f5f6fa', elements: [
      T.text(70, 48, 600, 56, '用户使用流程', { fontSize: 40, fontWeight: 800, color: '#1a1d26' }),
      T.text(72, 110, 720, 34, '四步完成从资料到交付', { fontSize: 18, fontWeight: 500, color: '#6b7280' }),
      ...[['01 导入资料\n上传文档或粘贴文本'], ['02 智能问答\n基于原文回答并标注来源'], ['03 生成内容\n一句话生成 PPT 与文稿'], ['04 导出交付\nPPTX / DOCX / HTML']].flatMap(([txt], i) => [
        T.rect(70 + i * 300, 220, 250, 112, '#ffffff', { stroke: '#cdd5e4', strokeW: 1.5, radius: 18, text: txt, fontSize: 19, fontWeight: 600, color: '#1f2937' }),
        ...(i < 3 ? [T.line(70 + i * 300 + 256, 276, 70 + i * 300 + 292, 276, '#4f46e5', 3.2)] : []),
      ]),
      T.rect(70, 470, 690, 150, '#4f46e5', { radius: 20, text: '文档问答 → 一句话 PPT → 文档转换 → 模板中心\n一个入口，四个高频办公工具', fontSize: 22, fontWeight: 700, color: '#ffffff' }),
      T.rect(790, 470, 340, 150, '#d4ff4f', { radius: 20, text: '平均耗时\n从 40 分钟降到 5 分钟', fontSize: 23, fontWeight: 800, color: '#14170a' }),
      T.text(72, 690, 620, 40, 'spadaapi · Spada Design 模板', { fontSize: 16, fontWeight: 600, color: '#8a94a6' }),
    ] }) },
    { id: 'kanban', name: '季度项目看板', sub: '三列看板 · 深色', colors: ['#8b5cf6', '#4cc9f0', '#d4ff4f'], build: () => ({ bg: '#12141a', elements: [
      T.text(70, 46, 700, 56, '季度项目看板', { fontSize: 40, fontWeight: 800, color: '#ffffff' }),
      ...[['待办', '#8b5cf6', '#ffffff', ['梳理企业版权限矩阵', '补齐导出模板说明']], ['进行中', '#4cc9f0', '#0b1620', ['一句话 PPT 主题引擎', 'SVG 导出兼容性']], ['已完成', '#d4ff4f', '#14170a', ['无限画布与图层', '模板库 v1.0']]].flatMap(([title, color, ink, cards], i) => {
        const x = 70 + i * 390;
        return [
          T.rect(x, 140, 360, 46, color, { radius: 12, text: title, fontSize: 19, fontWeight: 800, color: ink }),
          ...cards.flatMap((c, j) => [
            T.rect(x, 200 + j * 150, 360, 128, '#1b1e26', { stroke: '#2c313d', strokeW: 1, radius: 14, text: c + '\n负责人 · 截止 12-31', fontSize: 18, fontWeight: 600, color: '#d5dae6' }),
          ]),
        ];
      }),
      T.text(72, 690, 800, 40, '拖拽卡片即可调整位置 · 选中后可在右侧修改颜色与文字', { fontSize: 16, fontWeight: 500, color: '#6f7789' }),
    ] }) },
  ];

  /* ---------------- state ---------------- */
  let state = { bg: '#141519', elements: [], selected: null, tool: 'select', zoom: 1, template: 'poster' };
  let undoStack = [];
  let drag = null;

  function snapshot() {
    undoStack.push(JSON.stringify(state.elements));
    if (undoStack.length > 60) undoStack.shift();
  }
  function undo() {
    if (!undoStack.length) { toast('没有可撤销的操作'); return; }
    state.elements = JSON.parse(undoStack.pop());
    if (!state.elements.some((e) => e.id === state.selected)) state.selected = null;
    render(); renderLayers(); fillPropPanel();
  }
  function selectedEl() { return state.elements.find((e) => e.id === state.selected) || null; }

  function loadTemplate(id) {
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    snapshot();
    const data = tpl.build();
    state.bg = data.bg;
    state.elements = data.elements;
    state.selected = null;
    state.template = id;
    renderTemplateList();
    render(); renderLayers(); fillPropPanel();
    toast(`已载入模板：${tpl.name}`);
  }

  /* ---------------- SVG rendering ---------------- */
  function wrapSvg(text, width, fontSize) {
    const lines = [];
    for (const para of String(text ?? '').split('\n')) {
      let line = ''; let lw = 0;
      for (const ch of para) {
        const cw = /[\u2e80-\u9fff\uff00-\uffef]/.test(ch) ? fontSize : fontSize * 0.56;
        if (lw + cw > width && line) { lines.push(line); line = ch; lw = cw; }
        else { line += ch; lw += cw; }
      }
      lines.push(line);
    }
    return lines;
  }
  function textSvg(e, pad) {
    if (!e.text) return '';
    const size = Number(e.fontSize) || 22;
    const maxW = Math.max(24, (Number(e.w) || 200) - pad * 2);
    const lines = wrapSvg(e.text, maxW, size);
    const lh = size * 1.38;
    const x = (Number(e.x) || 0) + pad;
    const y = (Number(e.y) || 0) + pad + size * 0.92;
    return lines.map((l, i) => `<text x="${x}" y="${(y + i * lh).toFixed(1)}" font-size="${size}" font-weight="${e.fontWeight || 600}" fill="${e.color || '#ffffff'}" font-family="'PingFang SC','Microsoft YaHei',sans-serif">${escS(l)}</text>`).join('');
  }
  function arrowSvg(x1, y1, x2, y2, color, sw) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const len = 13 + sw * 1.6;
    const bx = x2 - Math.cos(a) * len, by = y2 - Math.sin(a) * len;
    const nx = Math.sin(a) * (len * 0.42), ny = -Math.cos(a) * (len * 0.42);
    const pts = `${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + nx).toFixed(1)},${(by + ny).toFixed(1)} ${(bx - nx).toFixed(1)},${(by - ny).toFixed(1)}`;
    return `<line x1="${x1}" y1="${y1}" x2="${(x2 - Math.cos(a) * len * 0.6).toFixed(1)}" y2="${(y2 - Math.sin(a) * len * 0.6).toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/><polygon points="${pts}" fill="${color}"/>`;
  }

  function elMarkup(e) {
    const sel = e.id === state.selected;
    const op = e.opacity ?? 1;
    const strokeAttr = e.stroke && e.stroke !== 'transparent' && e.strokeW > 0 ? ` stroke="${e.stroke}" stroke-width="${e.strokeW}"` : '';
    let inner = '';
    switch (e.type) {
      case 'rect':
        inner = `<rect x="${e.x}" y="${e.y}" width="${Math.max(1, e.w)}" height="${Math.max(1, e.h)}" rx="${e.radius || 0}" fill="${e.fill || 'none'}"${strokeAttr}/>` + textSvg(e, 18);
        break;
      case 'ellipse':
        inner = `<ellipse cx="${e.x + e.w / 2}" cy="${e.y + e.h / 2}" rx="${Math.max(1, e.w / 2)}" ry="${Math.max(1, e.h / 2)}" fill="${e.fill || 'none'}"${strokeAttr}/>`;
        break;
      case 'note':
        inner = `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="${e.radius || 14}" fill="${e.fill || '#232733'}"${strokeAttr}/>` + textSvg(e, 16);
        break;
      case 'text':
        inner = textSvg(e, 4);
        break;
      case 'line':
        inner = arrowSvg(e.x, e.y, e.x + e.w, e.y + e.h, e.stroke || '#9aa3b5', e.strokeW || 2.5);
        break;
      case 'image':
        inner = `<image x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" href="${e.href}" preserveAspectRatio="xMidYMid slice"/><rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="8" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>`;
        break;
      default:
        inner = '';
    }
    return `<g class="el" data-id="${e.id}" opacity="${op}">${inner}</g>`;
  }

  function selectionMarkup() {
    const e = selectedEl();
    if (!e) return '';
    let x = e.x, y = e.y, w = e.w, h = e.h;
    if (e.type === 'line') {
      x = Math.min(e.x, e.x + e.w); y = Math.min(e.y, e.y + e.h);
      w = Math.abs(e.w); h = Math.abs(e.h);
    }
    const pad = 8;
    const rx = x - pad, ry = y - pad, rw = Math.max(8, w) + pad * 2, rh = Math.max(8, h) + pad * 2;
    const handles = [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]].map(([hx, hy]) => `<rect x="${hx - 4}" y="${hy - 4}" width="8" height="8" fill="#8b5cf6" stroke="#fff" stroke-width="1.5" rx="1.5"/>`).join('');
    return `<g pointer-events="none"><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="none" stroke="#8b5cf6" stroke-width="1.6" stroke-dasharray="6 5" rx="4"/>${handles}</g>`;
  }

  function buildInner(exportMode) {
    const els = state.elements.map(elMarkup).join('');
    return `<rect x="0" y="0" width="1280" height="800" fill="${state.bg}"/>${els}${exportMode ? '' : selectionMarkup()}`;
  }

  function render() {
    const svg = $('#canvas');
    svg.setAttribute('viewBox', '0 0 1280 800');
    svg.style.transform = state.zoom === 1 ? '' : `scale(${state.zoom})`;
    svg.classList.toggle('tool-draw', state.tool !== 'select');
    svg.innerHTML = buildInner(false);
    const e = selectedEl();
    $('#selInfo').textContent = e ? `已选中：${typeName(e.type)} · ${Math.round(e.x)}, ${Math.round(e.y)} · ${Math.round(e.w)} × ${Math.round(e.h)}` : `画布 1280 × 800 · ${state.elements.length} 个元素`;
  }
  function typeName(t) { return { rect: '矩形', ellipse: '圆形', text: '文本', note: '便签', line: '连线', image: '图片' }[t] || t; }

  function exportSvgString() {
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1280 800" width="1280" height="800">${buildInner(true)}</svg>`;
  }

  /* ---------------- side lists ---------------- */
  function renderTemplateList() {
    $('#tplList').innerHTML = TEMPLATES.map((t) => `
      <button class="tpl ${t.id === state.template ? 'on' : ''}" data-tpl="${t.id}">
        <span class="tpl-thumb" style="background:${t.colors[0]}"><i style="left:4px;top:4px;width:22px;height:20px;background:${t.colors[1]}"></i><i style="left:28px;top:14px;width:9px;height:10px;background:${t.colors[2]}"></i></span>
        <span class="tpl-info"><b>${t.name}</b><span>${t.sub}</span></span>
      </button>`).join('');
  }

  function renderLayers() {
    const box = $('#layers');
    if (!state.elements.length) { box.innerHTML = '<div class="empty-prop">画布为空</div>'; return; }
    box.innerHTML = [...state.elements].reverse().map((e) => {
      const label = e.text ? e.text.replace(/\s+/g, ' ').slice(0, 14) : typeName(e.type);
      return `<div class="layer ${e.id === state.selected ? 'on' : ''}" data-layer="${e.id}">
        <span class="ly-ic">${{ rect: '▭', ellipse: '◯', text: 'T', note: '▤', line: '↗', image: '▣' }[e.type] || '◇'}</span>
        <span class="ly-name">${escS(label || typeName(e.type))}</span>
        <button class="ly-del" data-del-layer="${e.id}">✕</button>
      </div>`;
    }).join('');
  }

  /* ---------------- properties ---------------- */
  const QUICK = ['#8b5cf6', '#d4ff4f', '#ff6ec7', '#4cc9f0', '#1c1f27', '#ffffff', '#ff6b4a', '#141519'];
  function fillPropPanel() {
    const e = selectedEl();
    $('#propFields').hidden = !e;
    $('#emptyProp').hidden = Boolean(e);
    if (!e) return;
    $('#propType').textContent = typeName(e.type);
    $('#propX').value = Math.round(e.x); $('#propY').value = Math.round(e.y);
    $('#propW').value = Math.round(e.w); $('#propH').value = Math.round(e.h);
    $('#propFill').value = /^#[0-9a-f]{6}$/i.test(e.fill || '') ? e.fill : '#000000';
    $('#propStroke').value = /^#[0-9a-f]{6}$/i.test(e.stroke || '') ? e.stroke : '#8b5cf6';
    $('#propStrokeW').value = e.strokeW || 0;
    $('#propRadius').value = e.radius || 0;
    $('#lblRadius').textContent = String(e.radius || 0);
    $('#propText').value = e.text || '';
    $('#propFont').value = e.fontSize || 22;
    $('#lblFont').textContent = String(e.fontSize || 22);
    $$('#propWeight button').forEach((b) => b.classList.toggle('on', Number(b.dataset.w) === (e.fontWeight || 600)));
    const showText = ['text', 'note', 'rect'].includes(e.type);
    const showFill = ['rect', 'ellipse', 'note'].includes(e.type);
    const showStroke = e.type !== 'image';
    const showRadius = ['rect', 'note'].includes(e.type);
    $('#rowText').style.display = showText ? '' : 'none';
    $('#rowFont').style.display = showText ? '' : 'none';
    $('#rowWeight').style.display = showText ? '' : 'none';
    $('#rowRadius').style.display = showRadius ? '' : 'none';
    $('#propFill').parentElement.parentElement.style.display = showFill ? '' : 'none';
    $('#propStroke').parentElement.parentElement.style.display = showStroke ? '' : 'none';
    const sz = $('#propStroke').closest('.prop-row').querySelectorAll('input');
    // hide size inputs for text/lines? keep W/H visible for all except text height editing is fine
    $('#propW').parentElement.parentElement.style.display = (e.type === 'text' || e.type === 'line') ? 'none' : '';
    $('#propX').parentElement.parentElement.style.display = e.type === 'line' ? 'none' : '';
  }
  function updateSelected(mutator, rerenderPanel = false) {
    const e = selectedEl();
    if (!e) return;
    mutator(e);
    render();
    if (rerenderPanel) fillPropPanel();
    renderLayers();
  }

  /* ---------------- geometry helpers ---------------- */
  function svgPoint(evt) {
    const svg = $('#canvas');
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    return pt.matrixTransform(m.inverse());
  }
  function hitElement(target) {
    const g = target.closest ? target.closest('g[data-id]') : null;
    return g ? g.dataset.id : null;
  }

  /* ---------------- pointer interactions ---------------- */
  function onPointerDown(evt) {
    if (evt.button !== 0) return;
    const p = svgPoint(evt);
    const tool = state.tool;

    if (tool === 'select') {
      const id = hitElement(evt.target);
      if (id) {
        if (state.selected !== id) { state.selected = id; render(); renderLayers(); fillPropPanel(); }
        const e = selectedEl();
        snapshot();
        drag = { mode: 'move', id, start: p, orig: { x: e.x, y: e.y } };
        window.getSelection()?.removeAllRanges();
      } else if (state.selected) {
        state.selected = null; render(); renderLayers(); fillPropPanel();
      }
      return;
    }

    // drawing tools
    snapshot();
    let el;
    if (tool === 'rect') el = baseEl('rect', { x: p.x, y: p.y, w: 1, h: 1, fill: '#262a35', stroke: '#8b5cf6', strokeW: 2, radius: 16 });
    else if (tool === 'ellipse') el = baseEl('ellipse', { x: p.x, y: p.y, w: 1, h: 1, fill: '#8b5cf6' });
    else if (tool === 'note') el = baseEl('note', { x: p.x, y: p.y, w: 1, h: 1, fill: '#232733', stroke: '#3a4150', strokeW: 1, radius: 14, text: '便签内容\n双击右侧修改文字', fontSize: 17, fontWeight: 500, color: '#dfe3ec' });
    else if (tool === 'text') el = baseEl('text', { x: p.x, y: p.y, w: 320, h: 50, text: '双击编辑文本', fontSize: 30, fontWeight: 700, color: '#ffffff' });
    else if (tool === 'line') el = baseEl('line', { x: p.x, y: p.y, w: 0, h: 0, stroke: '#9aa3b5', strokeW: 2.5 });
    if (!el) return;
    state.elements.push(el);
    state.selected = el.id;
    drag = { mode: 'draw', id: el.id, start: p };
    render(); renderLayers(); fillPropPanel();
  }

  function onPointerMove(evt) {
    if (!drag) return;
    const p = svgPoint(evt);
    const e = state.elements.find((x) => x.id === drag.id);
    if (!e) return;
    if (drag.mode === 'move') {
      e.x = drag.orig.x + (p.x - drag.start.x);
      e.y = drag.orig.y + (p.y - drag.start.y);
    } else if (drag.mode === 'draw') {
      if (e.type === 'text') {
        e.x = Math.min(drag.start.x, p.x); e.y = drag.start.y;
        e.w = Math.max(240, Math.abs(p.x - drag.start.x));
      } else if (e.type === 'line') {
        e.w = p.x - drag.start.x; e.h = p.y - drag.start.y;
      } else {
        e.x = Math.min(drag.start.x, p.x); e.y = Math.min(drag.start.y, p.y);
        e.w = Math.abs(p.x - drag.start.x); e.h = Math.abs(p.y - drag.start.y);
      }
    }
    render();
  }

  function onPointerUp() {
    if (!drag) return;
    const e = state.elements.find((x) => x.id === drag.id);
    if (drag.mode === 'draw' && e) {
      const small = Math.abs(e.w) < 14 || (e.type !== 'line' && Math.abs(e.h) < 14);
      if (e.type === 'line') {
        if (Math.hypot(e.w, e.h) < 16) { e.w = 180; e.h = 0; }
      } else if (small) {
        if (e.type === 'ellipse') { e.w = 140; e.h = 140; }
        else if (e.type === 'note') { e.w = 230; e.h = 140; }
        else if (e.type === 'rect') { e.w = 220; e.h = 130; }
        else if (e.type === 'text') { e.w = 320; e.h = 50; }
      }
    }
    drag = null;
    setTool('select');
    render(); renderLayers(); fillPropPanel();
  }

  function setTool(tool) {
    state.tool = tool;
    $$('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
    render();
  }
  function deleteSelected() {
    if (!state.selected) return;
    snapshot();
    state.elements = state.elements.filter((e) => e.id !== state.selected);
    state.selected = null;
    render(); renderLayers(); fillPropPanel();
  }
  function duplicateSelected() {
    const e = selectedEl();
    if (!e) return;
    snapshot();
    const copy = JSON.parse(JSON.stringify(e));
    copy.id = uid(); copy.x += 28; copy.y += 28;
    state.elements.push(copy);
    state.selected = copy.id;
    render(); renderLayers(); fillPropPanel();
  }

  function insertElement(kind) {
    snapshot();
    const cx = 460 + Math.round(Math.random() * 80), cy = 260 + Math.round(Math.random() * 80);
    let el;
    if (kind === 'note') el = baseEl('note', { x: cx, y: cy, w: 230, h: 140, fill: '#232733', stroke: '#3a4150', strokeW: 1, radius: 14, text: '便签标题\n在这里写一条想法', fontSize: 17, fontWeight: 500, color: '#dfe3ec' });
    else if (kind === 'rect') el = baseEl('rect', { x: cx, y: cy, w: 240, h: 140, fill: '#262a35', stroke: '#8b5cf6', strokeW: 1.5, radius: 16, text: '卡片标题', fontSize: 20, fontWeight: 700, color: '#ffffff' });
    else if (kind === 'ellipse') el = baseEl('ellipse', { x: cx, y: cy, w: 160, h: 160, fill: '#8b5cf6' });
    else if (kind === 'text') el = baseEl('text', { x: cx, y: cy, w: 360, h: 50, text: '双击右侧修改文字', fontSize: 32, fontWeight: 700, color: '#ffffff' });
    else if (kind === 'line') el = baseEl('line', { x: cx, y: cy, w: 180, h: 0, stroke: '#d4ff4f', strokeW: 2.5 });
    else if (kind === 'frame') el = baseEl('rect', { x: cx, y: cy, w: 280, h: 180, fill: 'transparent', stroke: '#8b5cf6', strokeW: 2, radius: 18 });
    if (!el) return;
    state.elements.push(el);
    state.selected = el.id;
    state.tool = 'select';
    $$('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === 'select'));
    render(); renderLayers(); fillPropPanel();
  }

  /* ---------------- export ---------------- */
  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1800);
  }
  function exportSvg() {
    downloadBlob(new Blob([exportSvgString()], { type: 'image/svg+xml;charset=utf-8' }), 'spada-design.svg');
    toast('已导出 SVG');
  }
  function exportPng() {
    const svgStr = exportSvgString();
    const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 1280; c.height = 800;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 1280, 800);
      URL.revokeObjectURL(url);
      c.toBlob((b) => { if (b) { downloadBlob(b, 'spada-design.png'); toast('已导出 PNG'); } }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast('PNG 导出失败，可先导出 SVG'); };
    img.src = url;
  }

  /* ---------------- AI image ---------------- */
  function openImgModal() {
    $('#imgModel').value = cfg.imageModel || cfg.model || '';
    $('#imgMsg').textContent = ''; $('#imgMsg').className = 'modal-msg';
    $('#imgResult').innerHTML = '<span>生成结果会显示在这里，并插入画布中央。</span>';
    $('#imgModal').hidden = false;
    $('#imgPrompt').focus();
  }
  async function generateImage() {
    const prompt = $('#imgPrompt').value.trim();
    const msg = $('#imgMsg');
    if (!prompt) { msg.textContent = '请填写提示词'; msg.className = 'modal-msg err'; return; }
    if (!cfg.baseUrl) { msg.textContent = '请先在「接口与模型」中配置接口地址与 API Key'; msg.className = 'modal-msg err'; return; }
    const model = $('#imgModel').value.trim() || cfg.imageModel || cfg.model;
    if (!model) { msg.textContent = '请填写图像模型名称'; msg.className = 'modal-msg err'; return; }
    const size = $('#imgSize').value;
    const btn = $('#btnGenImage');
    btn.disabled = true; btn.textContent = '生成中…';
    msg.textContent = '正在请求图像接口…'; msg.className = 'modal-msg';
    try {
      const res = await fetch('/api/images', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseUrl: cfg.baseUrl, apiKey: cfg.apiKey, model, prompt, size, n: 1 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const first = (data.images || [])[0];
      if (!first || (!first.url && !first.b64)) throw new Error('接口未返回图像数据');
      const href = first.url || `data:image/png;base64,${first.b64}`;
      $('#imgResult').innerHTML = `<img src="${href}" alt="生成的图像" />`;
      const [sw, sh] = size.split('x').map(Number);
      const ratio = sw / sh;
      let w = 420, h = Math.round(w / ratio);
      if (h > 420) { h = 420; w = Math.round(h * ratio); }
      snapshot();
      const el = baseEl('image', { x: Math.round((1280 - w) / 2), y: Math.round((800 - h) / 2), w, h, href });
      state.elements.push(el);
      state.selected = el.id;
      setTool('select');
      render(); renderLayers(); fillPropPanel();
      msg.textContent = '已生成并插入画布'; msg.className = 'modal-msg ok';
      setTimeout(() => { $('#imgModal').hidden = true; }, 650);
    } catch (err) {
      msg.textContent = `生成失败：${err.message}`; msg.className = 'modal-msg err';
    } finally {
      btn.disabled = false; btn.textContent = '生成并插入画布';
    }
  }

  /* ---------------- settings ---------------- */
  function openSettings() {
    $('#cfgBaseUrl').value = cfg.baseUrl || '';
    $('#cfgApiStyle').value = cfg.apiStyle;
    $('#cfgApiKey').value = cfg.apiKey || '';
    $('#cfgModel').value = cfg.model || '';
    $('#cfgImageModel').value = cfg.imageModel || '';
    $('#cfgTemperature').value = cfg.temperature;
    $('#cfgTopP').value = cfg.topP;
    $('#cfgMaxTokens').value = cfg.maxTokens;
    $('#cfgSystem').value = cfg.system || '';
    $('#lblTemp').textContent = Number(cfg.temperature).toFixed(1);
    $('#lblTopP').textContent = Number(cfg.topP).toFixed(2).replace(/0$/, '');
    $('#settingsMsg').textContent = ''; $('#settingsMsg').className = 'modal-msg';
    $('#settingsModal').hidden = false;
  }
  function readForm() {
    return {
      baseUrl: $('#cfgBaseUrl').value.trim(), apiStyle: $('#cfgApiStyle').value, apiKey: $('#cfgApiKey').value.trim(),
      model: $('#cfgModel').value.trim(), imageModel: $('#cfgImageModel').value.trim(),
      temperature: Number($('#cfgTemperature').value), topP: Number($('#cfgTopP').value),
      maxTokens: Number($('#cfgMaxTokens').value) || 2048, system: $('#cfgSystem').value.trim(),
    };
  }
  async function fetchModels() {
    const f = readForm();
    const msg = $('#settingsMsg');
    msg.textContent = '正在拉取模型列表…'; msg.className = 'modal-msg';
    try {
      const res = await fetch('/api/models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ baseUrl: f.baseUrl, apiKey: f.apiKey, apiStyle: f.apiStyle }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      $('#modelList').innerHTML = (data.models || []).map((m) => `<option value="${escS(m)}"></option>`).join('');
      msg.textContent = `已获取 ${data.models.length} 个模型`; msg.className = 'modal-msg ok';
    } catch (err) { msg.textContent = `拉取失败：${err.message}`; msg.className = 'modal-msg err'; }
  }
  async function testConn() {
    const f = readForm();
    const msg = $('#settingsMsg');
    if (!f.model) { msg.textContent = '请先填写文本模型名称'; msg.className = 'modal-msg err'; return; }
    msg.textContent = '正在测试连接…'; msg.className = 'modal-msg';
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, messages: [{ role: 'user', content: 'ping' }], maxTokens: 16, temperature: 0, stream: false }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      msg.textContent = `连接成功：${String(data.content || '').slice(0, 36) || 'OK'}`; msg.className = 'modal-msg ok';
    } catch (err) { msg.textContent = `连接失败：${err.message}`; msg.className = 'modal-msg err'; }
  }
  function saveCfg() {
    cfg = { ...cfg, ...readForm() };
    saveJSON(LS.settings, cfg);
    $('#settingsModal').hidden = true;
    renderHeader();
    toast('设置已保存');
  }
  function renderHeader() {
    $('#modelPill').textContent = `model: ${cfg.model || cfg.imageModel || '—'}`;
  }

  /* ---------------- events ---------------- */
  function bind() {
    const svg = $('#canvas');
    svg.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    svg.addEventListener('dblclick', (evt) => {
      const id = hitElement(evt.target);
      if (!id) return;
      const el = state.elements.find((e) => e.id === id);
      if (el && ['text', 'note', 'rect'].includes(el.type)) {
        state.selected = id;
        render(); renderLayers(); fillPropPanel();
        $('#propText').focus();
        $('#propText').select();
      }
    });

    $('#toolbar').addEventListener('click', (e) => {
      const b = e.target.closest('.tool');
      if (b) setTool(b.dataset.tool);
    });
    $('#btnUndo').addEventListener('click', undo);
    $('#btnDelete').addEventListener('click', deleteSelected);
    $('#zoomIn').addEventListener('click', () => { state.zoom = Math.min(1.6, +(state.zoom + 0.1).toFixed(2)); $('#zoomLabel').textContent = Math.round(state.zoom * 100) + '%'; render(); });
    $('#zoomOut').addEventListener('click', () => { state.zoom = Math.max(0.6, +(state.zoom - 0.1).toFixed(2)); $('#zoomLabel').textContent = Math.round(state.zoom * 100) + '%'; render(); });

    $('#tplList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tpl]');
      if (b) loadTemplate(b.dataset.tpl);
    });
    $$('.ins').forEach((b) => b.addEventListener('click', () => insertElement(b.dataset.insert)));

    // tabs
    $$('.tab').forEach((t) => t.addEventListener('click', () => {
      $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
      $('#paneProps').hidden = t.dataset.tab !== 'props';
      $('#paneLayers').hidden = t.dataset.tab !== 'layers';
    }));

    // layers
    $('#layers').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-layer]');
      if (del) {
        e.stopPropagation();
        snapshot();
        state.elements = state.elements.filter((x) => x.id !== del.dataset.delLayer);
        if (state.selected === del.dataset.delLayer) state.selected = null;
        render(); renderLayers(); fillPropPanel();
        return;
      }
      const layer = e.target.closest('[data-layer]');
      if (layer) { state.selected = layer.dataset.layer; render(); renderLayers(); fillPropPanel(); }
    });

    // properties
    const numBind = (id, fn) => $('#' + id).addEventListener('input', (e) => updateSelected((el) => fn(el, Number(e.target.value) || 0)));
    numBind('propX', (el, v) => { el.x = v; });
    numBind('propY', (el, v) => { el.y = v; });
    numBind('propW', (el, v) => { el.w = v; if (el.type === 'ellipse') el.h = v; });
    numBind('propH', (el, v) => { el.h = v; });
    $('#propFill').addEventListener('input', (e) => updateSelected((el) => { el.fill = e.target.value; }));
    $('#fillSwatches').innerHTML = QUICK.map((c) => `<button style="background:${c}" data-fill="${c}" title="${c}"></button>`).join('');
    $('#fillSwatches').addEventListener('click', (e) => {
      const b = e.target.closest('[data-fill]');
      if (!b) return;
      updateSelected((el) => { el.fill = b.dataset.fill; el.stroke = el.stroke === 'transparent' && el.type === 'rect' ? el.stroke : el.stroke; }, true);
    });
    $('#propStroke').addEventListener('input', (e) => updateSelected((el) => { el.stroke = e.target.value; if (!el.strokeW) el.strokeW = 2; }, true));
    $('#propStrokeW').addEventListener('input', (e) => updateSelected((el) => { el.strokeW = Math.max(0, Number(e.target.value) || 0); }));
    $('#propRadius').addEventListener('input', (e) => { $('#lblRadius').textContent = e.target.value; updateSelected((el) => { el.radius = Number(e.target.value); }); });
    $('#propText').addEventListener('input', (e) => updateSelected((el) => { el.text = e.target.value; }));
    $('#propFont').addEventListener('input', (e) => { $('#lblFont').textContent = e.target.value; updateSelected((el) => { el.fontSize = Number(e.target.value); }); });
    $('#propWeight').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-w]');
      if (!b) return;
      $$('#propWeight button').forEach((x) => x.classList.toggle('on', x === b));
      updateSelected((el) => { el.fontWeight = Number(b.dataset.w); });
    });
    $('#btnDup').addEventListener('click', duplicateSelected);
    $('#btnDelProp').addEventListener('click', deleteSelected);

    // export & AI
    $('#btnExportSvg').addEventListener('click', exportSvg);
    $('#btnExportPng').addEventListener('click', exportPng);
    $('#btnAiImage').addEventListener('click', openImgModal);
    $('#btnCloseImg').addEventListener('click', () => { $('#imgModal').hidden = true; });
    $('#btnCloseImg2').addEventListener('click', () => { $('#imgModal').hidden = true; });
    $('#imgModal').addEventListener('click', (e) => { if (e.target.id === 'imgModal') $('#imgModal').hidden = true; });
    $('#btnGenImage').addEventListener('click', generateImage);

    // settings
    $('#btnTopSettings').addEventListener('click', openSettings);
    $('#btnCloseSettings').addEventListener('click', () => { $('#settingsModal').hidden = true; });
    $('#settingsModal').addEventListener('click', (e) => { if (e.target.id === 'settingsModal') $('#settingsModal').hidden = true; });
    $('#btnFetchModels').addEventListener('click', fetchModels);
    $('#btnTestConn').addEventListener('click', testConn);
    $('#btnSaveCfg').addEventListener('click', saveCfg);
    $('#btnResetCfg').addEventListener('click', () => {
      cfg = { ...DEFAULT_CFG, ...(serverCfg.defaultBaseUrl ? { baseUrl: serverCfg.defaultBaseUrl } : {}), ...(serverCfg.defaultModel ? { model: serverCfg.defaultModel } : {}) };
      localStorage.removeItem(LS.settings);
      openSettings(); renderHeader(); toast('已恢复默认');
    });
    $('#cfgTemperature').addEventListener('input', (e) => { $('#lblTemp').textContent = Number(e.target.value).toFixed(1); });
    $('#cfgTopP').addEventListener('input', (e) => { $('#lblTopP').textContent = Number(e.target.value).toFixed(2).replace(/0$/, ''); });

    // keyboard
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === 'Escape') { $('#settingsModal').hidden = true; $('#imgModal').hidden = true; if (!typing) { state.selected = null; render(); renderLayers(); fillPropPanel(); } return; }
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected(); return; }
      const map = { v: 'select', r: 'rect', o: 'ellipse', t: 'text', n: 'note', l: 'line' };
      if (map[e.key.toLowerCase()]) setTool(map[e.key.toLowerCase()]);
    });
  }

  async function boot() {
    bind();
    renderHeader();
    renderTemplateList();
    const tpl = TEMPLATES[0];
    state.bg = tpl.build().bg;
    state.elements = tpl.build().elements;
    state.selected = state.elements.find((e) => e.type === 'text')?.id || null;
    render(); renderLayers(); fillPropPanel();
    if (location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/api/config');
        if (res.ok) {
          serverCfg = await res.json();
          if (!localStorage.getItem(LS.settings) && (serverCfg.defaultBaseUrl || serverCfg.defaultModel)) {
            cfg = { ...cfg, baseUrl: serverCfg.defaultBaseUrl || '', model: serverCfg.defaultModel || '', apiStyle: serverCfg.defaultApiStyle || 'openai', imageModel: serverCfg.defaultImageModel || '' };
            renderHeader();
          }
        }
      } catch { /* ignore */ }
    }
  }
  boot();
})();
