/* ============================================================
   القلعة — نقطة الدخول: الحفظ، الإقلاع، حلقة اللعبة
   ============================================================ */

import { SAVE_KEY, TIPS } from './data.js';
import { Game, createState, fmt } from './engine.js';
import { Renderer } from './render.js';
import { UI } from './ui.js';
import { audio } from './audio.js';
import { hydrateIcons, icon } from './icons.js';

hydrateIcons();

const refs = {
  shell: document.getElementById('shell'),
  vault: document.getElementById('vault'),
  vaultScroll: document.getElementById('vaultScroll'),
  nav: document.getElementById('nav'),
  capsBtn: document.getElementById('capsBtn'),
  capsVal: document.getElementById('capsVal'),
  resRow: document.getElementById('resRow'),
  powerVal: document.getElementById('powerVal'),
  powerBar: document.getElementById('powerBar'),
  powerRate: document.getElementById('powerRate'),
  foodVal: document.getElementById('foodVal'),
  foodBar: document.getElementById('foodBar'),
  foodRate: document.getElementById('foodRate'),
  waterVal: document.getElementById('waterVal'),
  waterBar: document.getElementById('waterBar'),
  waterRate: document.getElementById('waterRate'),
  popBtn: document.getElementById('popBtn'),
  popVal: document.getElementById('popVal'),
  popCap: document.getElementById('popCap'),
  happyBtn: document.getElementById('happyBtn'),
  happyVal: document.getElementById('happyVal'),
  happyBar: document.getElementById('happyBar'),
  stimBtn: document.getElementById('stimBtn'),
  stimVal: document.getElementById('stimVal'),
  radBtn: document.getElementById('radBtn'),
  radVal: document.getElementById('radVal'),
  logBtn: document.getElementById('logBtn'),
  expBadge: document.getElementById('expBadge'),
  brandBtn: document.getElementById('brandBtn'),
  collectAll: document.getElementById('collectAll'),
  buildBanner: document.getElementById('buildBanner'),
  buildExit: document.getElementById('buildExit'),
  toastZone: document.getElementById('toastZone'),
  floorJump: document.getElementById('floorJump'),
  floorJumpLabel: document.getElementById('floorJumpLabel'),
  bannerZone: document.getElementById('bannerZone'),
  tutLayer: document.getElementById('tutLayer'),
  tutCard: document.getElementById('tutCard'),
  boot: document.getElementById('boot'),
  bootTip: document.getElementById('bootTip'),
  bootLoading: document.getElementById('bootLoading'),
  btnContinue: document.getElementById('btnContinue'),
  btnNew: document.getElementById('btnNew'),
  btnSound: document.getElementById('btnSound'),
};

let game = null;
let renderer = null;
let ui = null;
let raf = null;
let lastFrame = 0;
let lastSave = 0;
let hiddenAt = 0;

/* ------------------------------ الحفظ ------------------------------ */
function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
}

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.dwellers) || !Array.isArray(s.rooms)) return null;
    return normalizeState(s);
  } catch (e) {
    console.warn('تعذّر قراءة الحفظ', e);
    return null;
  }
}

function normalizeState(s) {
  if (!s || typeof s !== 'object') return s;
  s.settings = s.settings || {};
  if (s.settings.sound === undefined) s.settings.sound = true;
  if (s.settings.autoCollect === undefined) s.settings.autoCollect = false;
  if (s.settings.haptics === undefined) s.settings.haptics = true;
  if (!s.settings.textSize) s.settings.textSize = 'md';
  if (s.settings.motion === undefined) s.settings.motion = true;
  if (s.settings.ambient === undefined) s.settings.ambient = true;
  if (!s.eventLog || !Array.isArray(s.eventLog)) s.eventLog = [];
  if (!s.ach || typeof s.ach !== 'object') s.ach = {};
  if (!Number.isFinite(s.eventCd)) s.eventCd = 210;
  if (s.pendingEvent === undefined) s.pendingEvent = null;
  s.stats = s.stats || {};
  ['collected', 'built', 'rushes', 'incidents', 'raids', 'explored', 'levels', 'sent',
    'collectedCaps', 'resolved', 'raidWins', 'quests', 'events'].forEach((k) => {
    if (!Number.isFinite(s.stats[k])) s.stats[k] = 0;
  });
  s.timers = s.timers || {};
  ['incident', 'raid', 'recruit'].forEach((k) => {
    if (!Number.isFinite(s.timers[k])) s.timers[k] = 120;
  });
  if (!Number.isFinite(s.caps)) s.caps = 300;
  if (!Number.isFinite(s.stims)) s.stims = 0;
  if (!Number.isFinite(s.rads)) s.rads = 0;
  if (!Number.isFinite(s.lunchboxes)) s.lunchboxes = 0;
  s.res = s.res || { power: 60, food: 60, water: 60 };
  ['power', 'food', 'water'].forEach((k) => {
    if (!Number.isFinite(s.res[k])) s.res[k] = 60;
    s.res[k] = Math.max(0, s.res[k]);
  });
  (s.dwellers || []).forEach((d) => {
    if (!Number.isFinite(d.hp)) d.hp = 40;
    if (!Number.isFinite(d.maxHp) || d.maxHp <= 0) d.maxHp = 70;
    d.hp = Math.max(0, Math.min(d.maxHp, d.hp));
    if (!Number.isFinite(d.happy)) d.happy = 60;
    if (!Number.isFinite(d.level)) d.level = 1;
    if (!Number.isFinite(d.xp)) d.xp = 0;
  });
  (s.rooms || []).forEach((r) => {
    if (!Array.isArray(r.workers)) r.workers = [];
    if (!Number.isFinite(r.level)) r.level = 1;
    if (!Number.isFinite(r.prog)) r.prog = 0;
    if (!Number.isFinite(r.ready)) r.ready = 0;
    if (!Number.isFinite(r.rushFails)) r.rushFails = 0;
  });
  s.objectives = (s.objectives || []).filter((q) => q && q.text && !q.done);
  return s;
}

function save() {
  if (!game) return;
  try {
    game.s.lastSave = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(game.s));
    lastSave = performance.now();
  } catch (e) { /* مساحة ممتلئة أو وضع خاص */ }
}

function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  location.reload();
}

/* ------------------------------ الإقلاع ------------------------------ */
function showShell() {
  refs.shell.hidden = false;
  refs.boot.classList.add('out');
  setTimeout(() => { refs.boot.hidden = true; }, 520);
}

function startGame(state, { offline = false } = {}) {
  game = new Game(state);
  audio.setMuted(!state.settings.sound);
  audio.setAmbient(state.settings.ambient !== false && state.settings.sound !== false);
  renderer = new Renderer(game, refs);
  ui = new UI(game, renderer, refs);
  ui.onSave = save;
  ui.onReset = resetGame;
  ui.bind();
  ui.applyPrefs();
  renderer.build();
  renderer.updateHud();
  showShell();

  if (offline) {
    const seconds = (Date.now() - (state.lastSave || Date.now())) / 1000;
    if (seconds > 45) {
      const rep = game.fastForward(seconds);
      if (rep) {
        // استبدال أي نوافذ أحداث قديمة بتقرير الغياب
        if (ui.modalOpen) ui.closeModal();
        setTimeout(() => ui.showOfflineReport(rep), 420);
        if (rep.ach && rep.ach.length) {
          setTimeout(() => ui.toast(rep.ach.length === 1 ? 'إنجاز جديد أثناء غيابك!' : `${rep.ach.length} إنجازات جديدة أثناء غيابك!`, 'good', 'star', 3400), 1500);
        }
      }
    }
  }

  // شرح أول مرة
  if ((state.tutorial || 0) < 5) setTimeout(() => ui.tutorial(), 900);

  lastFrame = performance.now();
  lastSave = performance.now();
  startLoop();
  save();

  // حفظ عند مغادرة الصفحة
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); save(); }
    else if (hiddenAt) {
      const away = (Date.now() - hiddenAt) / 1000;
      hiddenAt = 0;
      if (away > 75) {
        const rep = game.fastForward(away);
        const returns = (game.s.expResults || []).length;
        if (rep && (rep.power + rep.food + rep.water + rep.caps > 1 || returns)) {
          ui.toast(returns ? `عاد ${returns} مستكشفًا — تحقّق من الخارج` : 'عادت الغرف للعمل أثناء غيابك', 'good', 'clock', 2600);
        }
      }
    }
  });
}

function startLoop() {
  if (raf) cancelAnimationFrame(raf);
  lastFrame = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.5, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    try {
      game.update(dt);
      renderer.tick();
      ui.tick(dt);
      if (now - lastSave > 5000) save();
    } catch (err) {
      console.error(err);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

/* ------------------------------ الشاشة الأولى ------------------------------ */
function syncBoot() {
  const save = readSave();
  refs.btnContinue.hidden = !save;
  if (save) {
    const alive = save.dwellers.filter((d) => d.state !== 'dead').length;
    refs.btnContinue.innerHTML = `<span class="bc-top"><span data-ico="play"></span><span>متابعة الرحلة</span></span>
      <i class="bc-meta num">${Math.round(save.caps).toLocaleString('en-US')} كابس · ${alive} سكان · ${save.floors} طوابق</i>`;
    hydrateIcons(refs.btnContinue);
  }
  refs.bootTip.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
  paintSoundButton();
  refs.btnNew.classList.toggle('btn-primary', !hasSave());
  refs.btnNew.classList.toggle('btn-ghost', hasSave());
  setTimeout(() => { refs.bootLoading.style.display = 'none'; }, 900);
}

function paintSoundButton() {
  const on = readSoundPref();
  refs.btnSound.innerHTML = `${icon(on ? 'sound' : 'mute')}<span>${on ? 'الصوت مفعّل' : 'الصوت مكتوم'}</span>`;
}

function readSoundPref() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return true;
    return JSON.parse(raw).settings?.sound !== false;
  } catch (e) { return true; }
}

let newArmed = 0;
refs.brandBtn.addEventListener('click', () => ui.openDashboard());

refs.btnNew.addEventListener('click', () => {
  audio.init();
  if (hasSave()) {
    if (!newArmed || Date.now() - newArmed > 4000) {
      newArmed = Date.now();
      refs.btnNew.textContent = 'سيُستبدل مأواك — اضغط للتأكيد';
      refs.btnNew.classList.add('btn-danger');
      setTimeout(() => {
        if (Date.now() - newArmed >= 3900) {
          refs.btnNew.textContent = 'مأوى جديد';
          refs.btnNew.classList.remove('btn-danger');
        }
      }, 4100);
      return;
    }
  }
  audio.play('build');
  const state = createState();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  startGame(state);
  let seenIntro = false;
  try { seenIntro = localStorage.getItem('alqalaa_intro_seen') === '1'; } catch (e) { seenIntro = false; }
  if (ui && !seenIntro) {
    try { localStorage.setItem('alqalaa_intro_seen', '1'); } catch (e) { /* ignore */ }
    ui.showIntro();
  }
});

// تثبيت التطبيق (PWA)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  if (ui) { ui.installPrompt = e; ui.refreshSheet && ui.refreshSheet(); }
});

// تسجيل عامل الخدمة للعمل دون اتصال
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { /* بيئة معاينة محمية */ });
  });
}

refs.btnContinue.addEventListener('click', () => {
  audio.init();
  audio.play('tap');
  const state = readSave();
  if (!state) return startGame(normalizeState(createState()));
  startGame(state, { offline: true });
});

refs.btnSound.addEventListener('click', () => {
  audio.init();
  const on = readSoundPref();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const st = raw ? JSON.parse(raw) : null;
    if (st) {
      st.settings = st.settings || {};
      st.settings.sound = !on;
      localStorage.setItem(SAVE_KEY, JSON.stringify(st));
    }
  } catch (e) { /* ignore */ }
  if (game) game.s.settings.sound = !on;
  audio.setMuted(on);
  paintSoundButton();
  if (!on) audio.play('tap');
});

// أول تفاعل يفتح محرّك الصوت
['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => audio.init(), { once: true }));

syncBoot();
window.__qalaa = { get game() { return game; }, get ui() { return ui; }, get renderer() { return renderer; } };
