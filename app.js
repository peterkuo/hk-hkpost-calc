'use strict';

const el = id => document.getElementById(id);
const storageKey = 'hk-hkpost-calc.language';
const stateKey = 'hk-hkpost-calc.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const {
  PRESETS,
  DEFAULT_CONFIG,
  normalizeConfig,
  evaluateMailOptions,
  formatMoneyHKD
} = HKPostCalc;

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_CONFIG);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_CONFIG);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatWeight(grams) {
  return grams >= 1000 ? +(grams / 1000).toFixed(2) + ' kg' : grams + ' g';
}

function formatReason(opt, t) {
  if (!opt.reasons.length) {
    if (opt.id === 'ecGet') return t.ecTrackedTag;
    const base = t.tierUpTo.replace('{g}', formatWeight(opt.tierMaxG));
    return opt.registeredFee > 0 ? base + ' · ' + t.registeredTag : base;
  }
  const r = opt.reasons[0];
  if (r === 'belowMinSize') return t.reason_belowMinSize;
  if (r === 'overThick') return t.reason_overThick.replace('{mm}', opt.id === 'smallLetter' ? '5' : '20');
  if (r === 'overArea') return t.reason_overArea.replace('{w}', opt.id === 'smallLetter' ? '165' : '305').replace('{l}', opt.id === 'smallLetter' ? '245' : '381');
  if (r === 'overWeight') {
    const maxW = opt.id === 'smallLetter' ? 50 : opt.id === 'largeLetter' ? 500 : opt.id === 'packet' ? 2000 : (opt.channel === 'sevenEleven' ? 2000 : 20000);
    return t.reason_overWeight.replace('{g}', formatWeight(maxW));
  }
  if (r === 'overSum900') return t.reason_overSum900;
  if (r === 'overLongest600') return t.reason_overLongest600;
  if (r === 'overLockerSize') return t.reason_overLockerSize;
  if (r === 'overLength1500') return t.reason_overLength1500;
  if (r === 'overGirth3000') return t.reason_overGirth3000;
  return r;
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderGauge(result, t) {
  const svg = el('fitSvg');
  if (!svg) return;
  const nodes = [];
  const { dMin } = result.dims;
  const weightG = result.config.weightG;

  // Row 1: Thickness gauge (0 - 30 mm focus, plus >20mm zone)
  const padL = 96;
  const barW = 516;
  const thickStops = [
    { mm: 0, x: 0 },
    { mm: 5, x: 0.34, label: '5mm (P)' },
    { mm: 20, x: 0.68, label: '20mm (G)' },
    { mm: 260, x: 1.0, label: '260mm (iPostal)' }
  ];
  function mapThick(mm) {
    if (mm <= 5) return (mm / 5) * 0.34;
    if (mm <= 20) return 0.34 + ((mm - 5) / 15) * 0.34;
    if (mm <= 260) return 0.68 + ((mm - 20) / 240) * 0.32;
    return 1;
  }

  nodes.push(svgEl('text', { x: 16, y: 42, fill: '#5b665e', 'font-size': 12, 'font-weight': 600 }, t.gaugeThick));
  nodes.push(svgEl('rect', { x: padL, y: 28, width: barW, height: 18, rx: 9, fill: '#ebe8dd' }));
  nodes.push(svgEl('rect', { x: padL, y: 28, width: barW * 0.34, height: 18, rx: 9, fill: '#cfe2d7' }));
  nodes.push(svgEl('rect', { x: padL + barW * 0.34, y: 28, width: barW * 0.34, height: 18, fill: '#e6eee9' }));

  for (const s of thickStops.slice(1)) {
    const sx = padL + s.x * barW;
    nodes.push(svgEl('line', { x1: sx, y1: 24, x2: sx, y2: 50, stroke: '#9ea8a0', 'stroke-width': 1.2 }));
    nodes.push(svgEl('text', { x: sx, y: 65, 'text-anchor': s.x === 1 ? 'end' : 'middle', fill: '#5b665e', 'font-size': 10.5 }, s.label));
  }

  const tx = padL + mapThick(dMin) * barW;
  nodes.push(svgEl('circle', { cx: tx, cy: 37, r: 7.5, fill: dMin <= 20 ? '#2f5746' : '#9a5b13', stroke: '#fffef9', 'stroke-width': 2 }));
  nodes.push(svgEl('text', { x: Math.min(padL + barW - 4, Math.max(padL + 16, tx)), y: 18, 'text-anchor': 'middle', fill: '#252f28', 'font-size': 11, 'font-weight': 700 }, dMin + ' mm'));

  // Row 2: Weight gauge (piecewise log-friendly stops: 30g, 50g, 500g, 2kg, 20kg)
  const wStops = [
    { g: 30, x: 0.16, label: '30g' },
    { g: 50, x: 0.30, label: '50g (P)' },
    { g: 500, x: 0.56, label: '500g (G)' },
    { g: 2000, x: 0.80, label: '2kg (E/7-11)' },
    { g: 20000, x: 1.0, label: '20kg' }
  ];
  function mapWeight(g) {
    let prevG = 0, prevX = 0;
    for (const st of wStops) {
      if (g <= st.g) return prevX + ((g - prevG) / (st.g - prevG)) * (st.x - prevX);
      prevG = st.g;
      prevX = st.x;
    }
    return 1;
  }

  nodes.push(svgEl('text', { x: 16, y: 120, fill: '#5b665e', 'font-size': 12, 'font-weight': 600 }, t.gaugeWeight));
  nodes.push(svgEl('rect', { x: padL, y: 106, width: barW, height: 18, rx: 9, fill: '#ebe8dd' }));
  nodes.push(svgEl('rect', { x: padL, y: 106, width: barW * 0.30, height: 18, rx: 9, fill: '#cfe2d7' }));
  nodes.push(svgEl('rect', { x: padL + barW * 0.30, y: 106, width: barW * 0.26, height: 18, fill: '#e6eee9' }));

  for (const s of wStops) {
    const sx = padL + s.x * barW;
    nodes.push(svgEl('line', { x1: sx, y1: 102, x2: sx, y2: 128, stroke: '#9ea8a0', 'stroke-width': 1.2 }));
    nodes.push(svgEl('text', { x: sx, y: 144, 'text-anchor': s.x === 1 ? 'end' : 'middle', fill: '#5b665e', 'font-size': 10.5 }, s.label));
  }

  const wx = padL + mapWeight(weightG) * barW;
  nodes.push(svgEl('circle', { cx: wx, cy: 115, r: 7.5, fill: weightG <= 2000 ? '#2f5746' : '#9a5b13', stroke: '#fffef9', 'stroke-width': 2 }));
  nodes.push(svgEl('text', { x: Math.min(padL + barW - 4, Math.max(padL + 16, wx)), y: 96, 'text-anchor': 'middle', fill: '#252f28', 'font-size': 11, 'font-weight': 700 }, formatWeight(weightG)));

  svg.replaceChildren(...nodes);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'hk-hkpost-calc', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const result = evaluateMailOptions(state);
  state = result.config;

  const pill = el('statusPill');
  if (!result.best) {
    pill.dataset.status = 'over';
    pill.textContent = t.statusOver;
    el('bestPrice').textContent = '—';
    el('bestService').textContent = t.noMatchTitle;
    el('bestPosting').textContent = t.noMatchHint;
    el('ecTipText').textContent = '';
  } else {
    const isEc = result.best.id === 'ecGet';
    if (isEc && result.savingsVsStandard > 0) {
      pill.dataset.status = 'ec';
      pill.textContent = t.statusEcSaves.replace('{diff}', formatMoneyHKD(result.savingsVsStandard));
    } else if (isEc && !result.cheapestStandard) {
      pill.dataset.status = 'ec';
      pill.textContent = t.statusEcOnly;
    } else {
      pill.dataset.status = 'ok';
      pill.textContent = t.statusEligible;
    }
    el('bestPrice').textContent = formatMoneyHKD(result.best.totalPrice);
    const channelSuffix = isEc ? ' · ' + t['channel_' + state.ecChannel] : '';
    el('bestService').textContent = t['svc_' + result.best.id] + channelSuffix;
    el('bestPosting').textContent = isEc ? t.postingCounter : t.postingPostbox;
    el('ecTipText').textContent = isEc && result.byId.ecGet.smallItemTip ? t.ecSmallTip : '';
  }

  const cellMap = [
    { opt: result.byId.smallLetter, priceId: 'priceSmall', noteId: 'noteSmall', badgeId: 'badgeSmall', tier: 'smallLetter' },
    { opt: result.byId.largeLetter, priceId: 'priceLarge', noteId: 'noteLarge', badgeId: 'badgeLarge', tier: 'largeLetter' },
    { opt: result.byId.packet, priceId: 'pricePacket', noteId: 'notePacket', badgeId: 'badgePacket', tier: 'packet' },
    { opt: result.byId.ecGet, priceId: 'priceEc', noteId: 'noteEc', badgeId: 'badgeEc', tier: 'ecGet' }
  ];
  for (const item of cellMap) {
    const card = document.querySelector(`[data-tier="${item.tier}"]`);
    const isBest = Boolean(result.best && result.best.id === item.tier);
    if (card) {
      card.dataset.best = String(isBest);
      card.dataset.eligible = String(item.opt.eligible);
    }
    el(item.priceId).textContent = item.opt.eligible ? formatMoneyHKD(item.opt.totalPrice) : '—';
    el(item.noteId).textContent = formatReason(item.opt, t);
    const badge = el(item.badgeId);
    badge.hidden = !isBest;
    if (isBest) badge.textContent = t.cheapestBadge;
  }

  // Sync active buttons
  for (const btn of document.querySelectorAll('[data-preset]')) {
    const p = PRESETS[btn.dataset.preset];
    const match = p && p.weightG === state.weightG && p.lengthMm === state.lengthMm &&
      p.widthMm === state.widthMm && p.thicknessMm === state.thicknessMm;
    btn.setAttribute('aria-pressed', String(Boolean(match)));
  }
  for (const btn of document.querySelectorAll('[data-weight]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.weight) === state.weightG));
  }
  for (const btn of document.querySelectorAll('[data-channel]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.channel === state.ecChannel));
  }
  for (const btn of document.querySelectorAll('[data-schedule]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.schedule === state.rateSchedule));
  }
  el('registeredBtn').setAttribute('aria-pressed', String(state.registered));

  // Sync inputs safely
  const syncNum = (id, val) => {
    const inp = el(id);
    if (inp && document.activeElement !== inp) inp.value = String(val);
  };
  syncNum('weightInput', state.weightG);
  syncNum('lenInput', state.lengthMm);
  syncNum('widInput', state.widthMm);
  syncNum('thickInput', state.thicknessMm);

  el('sortedDimsText').textContent = t.gaugeSortedNote
    .replace('{dMax}', String(result.dims.dMax))
    .replace('{dMid}', String(result.dims.dMid))
    .replace('{dMin}', String(result.dims.dMin))
    .replace('{sum}', String(result.dims.sumMm));

  renderGauge(result, t);
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function patchState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  saveState();
  render();
}

for (const btn of document.querySelectorAll('[data-preset]')) {
  btn.onclick = () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    patchState({
      lengthMm: p.lengthMm,
      widthMm: p.widthMm,
      thicknessMm: p.thicknessMm,
      weightG: p.weightG
    });
  };
}

for (const btn of document.querySelectorAll('[data-weight]')) {
  btn.onclick = () => patchState({ weightG: Number(btn.dataset.weight) });
}

for (const btn of document.querySelectorAll('[data-channel]')) {
  btn.onclick = () => patchState({ ecChannel: btn.dataset.channel });
}

for (const btn of document.querySelectorAll('[data-schedule]')) {
  btn.onclick = () => patchState({ rateSchedule: btn.dataset.schedule });
}

el('registeredBtn').onclick = () => patchState({ registered: !state.registered });

el('weightDown').onclick = () => patchState({ weightG: Math.max(1, state.weightG - 10) });
el('weightUp').onclick = () => patchState({ weightG: Math.min(25000, state.weightG + 10) });
el('weightInput').oninput = () => {
  const v = Number(el('weightInput').value);
  if (Number.isFinite(v) && v >= 1) patchState({ weightG: v });
};
el('weightInput').onblur = () => { el('weightInput').value = String(state.weightG); };

const wireDimInput = (id, key) => {
  const inp = el(id);
  inp.oninput = () => {
    const v = Number(inp.value);
    if (Number.isFinite(v) && v >= 1) patchState({ [key]: v });
  };
  inp.onblur = () => { inp.value = String(state[key]); };
};
wireDimInput('lenInput', 'lengthMm');
wireDimInput('widInput', 'widthMm');
wireDimInput('thickInput', 'thicknessMm');

el('thickDown').onclick = () => patchState({ thicknessMm: Math.max(1, state.thicknessMm - 1) });
el('thickUp').onclick = () => patchState({ thicknessMm: Math.min(1000, state.thicknessMm + 1) });

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const res = evaluateMailOptions(state);
  const bestLabel = res.best
    ? t['svc_' + res.best.id] + (res.best.id === 'ecGet' ? ' · ' + t['channel_' + state.ecChannel] : '')
    : t.noMatchTitle;
  const priceLabel = res.best ? formatMoneyHKD(res.best.totalPrice) : '—';
  const postingLabel = res.best ? (res.best.id === 'ecGet' ? t.postingCounter : t.postingPostbox) : t.noMatchHint;
  const text = t.summaryTemplate
    .replace('{schedule}', state.rateSchedule === 'rev2026' ? t.rateRev2026 : t.ratePre2026)
    .replace('{dims}', `${res.dims.dMax} × ${res.dims.dMid} × ${res.dims.dMin}`)
    .replace('{weight}', formatWeight(state.weightG))
    .replace('{best}', bestLabel)
    .replace('{price}', priceLabel)
    .replace('{posting}', postingLabel);

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_CONFIG);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
