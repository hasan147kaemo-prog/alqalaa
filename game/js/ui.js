/* ============================================================
   القلعة — واجهة المستخدم (أوراق، نوافذ، مهام، غارات، شرح)
   ============================================================ */

import {
  ROOMS, ROOM_ORDER, SPECIAL, SPECIAL_MAP, ZONES, TIER_COLORS, RARITY_LABEL,
  EVENTS, ACHIEVEMENTS, INTRO_SLIDES,
  cycleFor, workersFor, upgradeCost,
  arCount,
} from './data.js';
import { icon } from './icons.js';
import { audio } from './audio.js';
import { dwellerSVG, roomArtSVG } from './render.js';
import {
  fmt, fmtTime, clamp, getRoom, getDweller, workersOf, roomBatch,
  resCap, popCap, alivePop, statOf, dmgOf, xpNeed, rates,
} from './engine.js';

const esc = (str) => String(str).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function pips(n, max) {
  return `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
}
function moodIcon(v) {
  const name = v >= 72 ? 'smile' : v >= 45 ? 'meh' : 'frown';
  const color = v >= 70 ? 'var(--green)' : v >= 45 ? 'var(--amber)' : 'var(--red)';
  return `<span class="mood" style="color:${color}">${icon(name)}</span>`;
}
function avatarHTML(d, big = false) {
  return `<span class="dw-avatar${big ? ' big' : ''}">${dwellerSVG(d)}</span>`;
}
function bestRoomFor(s, d) {
  let best = null;
  let bestScore = -1;
  for (const r of s.rooms) {
    if (!r.built) continue;
    const def = ROOMS[r.type];
    if (!def.produces && r.type !== 'gym') continue;
    const free = workersFor(r.level) - r.workers.length;
    const score = statOf(d, def.stat) * 10 + (free > 0 || d.room === r.id ? 12 : 0) + r.level * 2 - (r.incident ? 6 : 0);
    if (score > bestScore) { bestScore = score; best = r; }
  }
  return best;
}

function jobOf(d, s) {
  if (d.state === 'dead') return 'متوفّى';
  if (d.state === 'exploring') return 'في الخارج';
  if (d.room) {
    const r = getRoom(s, d.room);
    return r ? `${ROOMS[r.type].name} · الطابق ${r.floor + 1}` : 'عاطل';
  }
  return 'عاطل';
}

export class UI {
  constructor(game, renderer, refs) {
    this.g = game;
    this.r = renderer;
    this.refs = refs;
    this.open = null;
    this.modalOpen = null;
    this.refreshTimer = 0;
    this.alertTimer = 0;
    this.buildSlot = null;
    this.dwellerFilter = 'all';
    this.raidEls = null;
    this.tutorialEl = null;
    this.bannerState = {};
    this.onSave = () => {};
    this.onReset = () => {};
    this.sheetLayer = document.getElementById('sheetLayer');
    this.modalLayer = document.getElementById('modalLayer');
  }

  /* ============================ الربط ============================ */
  bind() {
    document.addEventListener('click', (e) => this.onClick(e));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.closeModal(); this.closeSheet(); return; }
      if (this.modalOpen || this.open) return;
      if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); this.doCollectAll(); return; }
      const map = { '1': 'build', '2': 'dwellers', '3': 'explore', '4': 'quests', '5': 'settings' };
      if (map[e.key]) { e.preventDefault(); this.navAction(map[e.key]); }
    });
    this.refs.nav.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nav]');
      if (!btn) return;
      this.navAction(btn.dataset.nav);
    });
    this.refs.capsBtn.addEventListener('click', () => { audio.play('tap'); this.openCaps(); });
    this.refs.popBtn.addEventListener('click', () => { audio.play('tap'); this.openDwellersSheet(); });
    this.refs.happyBtn.addEventListener('click', () => { audio.play('tap'); this.openHappy(); });
    this.refs.stimBtn.addEventListener('click', () => { audio.play('tap'); this.openMeds('stim'); });
    this.refs.radBtn.addEventListener('click', () => { audio.play('tap'); this.openMeds('rad'); });
    this.refs.logBtn.addEventListener('click', () => { audio.play('tap'); this.openLog(); });
    this.refs.resRow.querySelectorAll('[data-res]').forEach((b) => {
      b.addEventListener('click', () => { audio.play('tap'); this.openResource(b.dataset.res); });
    });
    this.refs.collectAll.addEventListener('click', () => this.doCollectAll());
    this.refs.buildExit.addEventListener('click', () => this.setBuildMode(false));
    this.sheetLayer.querySelector('[data-close="sheet"]').addEventListener('click', () => this.closeSheet());
    this.modalLayer.querySelector('[data-close="modal"]').addEventListener('click', () => this.closeModal());
    this.sheetLayer.querySelector('.x').addEventListener('click', () => this.closeSheet());
    this.modalLayer.querySelector('.modal-x').addEventListener('click', () => this.closeModal());
  }

  /* ============================ الأوراق ============================ */
  openSheet(kind, title, html, renderFn = null) {
    this.open = { kind, title, html, renderFn };
    this.sheetLayer.hidden = false;
    document.getElementById('sheetTitle').textContent = title;
    const body = document.getElementById('sheetBody');
    body.innerHTML = html;
    body.scrollTop = 0;
  }

  refreshSheet() {
    if (!this.open || !this.open.renderFn) return;
    const body = document.getElementById('sheetBody');
    const top = body.scrollTop;
    body.innerHTML = this.open.renderFn();
    body.scrollTop = top;
  }

  closeSheet() {
    if (!this.open) return;
    this.open = null;
    this.sheetLayer.hidden = true;
    document.getElementById('sheetBody').innerHTML = '';
    this.setBuildMode(false);
    this.refs.nav.querySelectorAll('[data-nav]').forEach((b) => b.classList.remove('active'));
  }

  haptic(ms = 12) {
    if (this.g.s.settings && this.g.s.settings.haptics === false) return;
    try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* ignore */ }
  }

  /* ============================ النوافذ ============================ */
  openModal(kind, html, opts = {}) {
    if (kind !== 'event') this.g.eventVisible = false;
    this.modalOpen = { kind, ...opts };
    this.modalLayer.hidden = false;
    const box = document.getElementById('modalBox');
    box.classList.toggle('wide', !!opts.wide);
    box.classList.toggle('no-x', kind === 'event');
    this.modalLayer.classList.toggle('ev', kind === 'event');
    document.getElementById('modalBody').innerHTML = html;
    if (opts.onMount) opts.onMount();
  }

  closeModal() {
    if (!this.modalOpen) return;
    const wasRaid = this.modalOpen.kind === 'raid';
    if (this.modalOpen.kind === 'event') {
      this.g.eventVisible = false;
      if (this.g.s.pendingEvent) { this.g.resolveEvent(-1); this.toast('اخترت الخيار الآمن', '', 'check'); }
    }
    this.modalOpen = null;
    this.raidEls = null;
    this.modalLayer.hidden = true;
    document.getElementById('modalBody').innerHTML = '';
    if (wasRaid) this.renderBanners();
  }

  /* ============================ الأصوات والتنبيهات ============================ */
  toast(msg, tone = '', ico = 'info', ms = 2600) {
    const zone = this.refs.toastZone;
    const dupe = [...zone.children].find((c) => c.dataset.msg === msg);
    if (dupe) {
      clearTimeout(dupe._timer);
      dupe._timer = setTimeout(() => { dupe.classList.add('out'); setTimeout(() => dupe.remove(), 320); }, ms);
      return;
    }
    const el = document.createElement('div');
    el.dataset.msg = msg;
    el.className = `toast ${tone}`;
    el.innerHTML = `${icon(ico)}<span>${msg}</span>`;
    zone.appendChild(el);
    while (zone.children.length > 3) zone.firstElementChild.remove();
    el._timer = setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 320);
    }, ms);
  }

  addBanner(id, html, onClick, ico = 'flame') {
    if (this.bannerState[id]) {
      const b = this.bannerState[id].el;
      b.querySelector('.banner-text').innerHTML = html;
      return;
    }
    const keys = Object.keys(this.bannerState);
    if (keys.length >= 2) this.removeBanner(keys[0]);
    const el = document.createElement('div');
    el.className = 'banner';
    el.innerHTML = `<span class="b-ico">${icon(ico)}</span><span class="banner-text">${html}</span><button type="button">${icon('chevronLeft')}</button>`;
    el.querySelector('button').addEventListener('click', () => onClick && onClick());
    this.refs.bannerZone.appendChild(el);
    this.bannerState[id] = { el };
  }

  removeBanner(id) {
    if (!this.bannerState[id]) return;
    this.bannerState[id].el.remove();
    delete this.bannerState[id];
  }

  /* ============================ البناء ============================ */
  setBuildMode(on) {
    const s = this.g.s;
    const already = this.r.buildMode;
    if (!on) this.buildSlot = null;
    this.r.buildModeOn(on);
    this.refs.buildBanner.hidden = !on;
    this.refs.nav.querySelector('[data-nav="build"]').classList.toggle('active', on);
    if (on && !already) audio.play('tap');
  }

  /* ============================ التنقّل ============================ */
  navAction(nav) {
    audio.play('tap');
    this.haptic(6);
    if (nav !== 'build') this.setBuildMode(false);
    this.refs.nav.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === nav));
    switch (nav) {
      case 'build':
        if (this.open && this.open.kind === 'build') { this.closeSheet(); this.setBuildMode(false); return; }
        this.setBuildMode(true);
        this.openBuildList();
        break;
      case 'dwellers': this.openDwellersSheet(); break;
      case 'explore': this.openExplore(); break;
      case 'quests': this.openQuests(); break;
      case 'settings': this.openSettings(); break;
      default: break;
    }
  }

  /* ============================ البناء ============================ */
  openBuildList() {
    const s = this.g.s;
    const key = 'buildList';
    const render = () => {
      const pop = alivePop(s);
      return `
        <div class="card tight">
          <div class="row between">
            <span class="small muted">اختر فتحة فارغة في القلعة ثم اختر الغرفة</span>
            <span class="pill amber">${icon('caps')} ${fmt(s.caps)}</span>
          </div>
        </div>
        <div class="build-grid">
          ${ROOM_ORDER.map((k) => {
            const d = ROOMS[k];
            const locked = pop < d.unlockPop;
            const poor = s.caps < d.cost;
            const count = s.rooms.filter((r) => r.type === k).length;
            return `
              <div class="build-card ${locked ? 'locked' : ''} ${!locked && poor ? 'poor' : ''}"
                   ${locked ? '' : `data-act="choose-build" data-type="${k}"`}>
                ${locked ? `<span class="bc-lock">${icon('lock')}</span>` : ''}
                <div class="bc-top">
                  <span class="bc-ico" style="color:${d.color}">${icon(d.icon)}</span>
                  <span class="bc-name">${d.name}${count ? ` <i class="small muted">×${count}</i>` : ''}</span>
                </div>
                <div class="bc-desc">${locked ? `يُفتح عند ${d.unlockPop} ساكنًا` : d.desc}</div>
                <div class="bc-cost">${icon('caps')} ${fmt(d.cost)}</div>
              </div>`;
          }).join('')}
        </div>
        <p class="small muted center" style="margin-top:10px;line-height:1.7">الغرف الكبرى تنتج أسرع وتستوعب عمالًا أكثر. اختر بحكمة — المساحة محدودة.</p>`;
    };
    this.openSheet('build', 'البناء', render(), render);
  }

  openBuildPicker(floor, slot) {
    const s = this.g.s;
    this.buildSlot = { floor, slot };
    const render = () => {
      const pop = alivePop(s);
      return `
        <div class="row between" style="margin-bottom:8px">
          <span class="small muted">الطابق ${floor + 1} · الفتحة ${slot + 1}</span>
          <span class="pill amber">${icon('caps')} ${fmt(s.caps)}</span>
        </div>
        <div class="build-grid">
          ${ROOM_ORDER.map((k) => {
            const d = ROOMS[k];
            const locked = pop < d.unlockPop;
            const poor = s.caps < d.cost;
            return `
              <div class="build-card ${locked ? 'locked' : ''} ${!locked && poor ? 'poor' : ''}"
                   ${locked ? '' : `data-act="build" data-type="${k}"`}>
                ${locked ? `<span class="bc-lock">${icon('lock')}</span>` : ''}
                <div class="bc-top">
                  <span class="bc-ico" style="color:${d.color}">${icon(d.icon)}</span>
                  <span class="bc-name">${d.name}</span>
                </div>
                <div class="bc-desc">${locked ? `يُفتح عند ${d.unlockPop} ساكنًا` : d.desc}</div>
                <div class="bc-cost">${icon('caps')} ${fmt(d.cost)}</div>
              </div>`;
          }).join('')}
        </div>`;
    };
    this.openSheet('buildPicker', 'اختر الغرفة', render(), render);
  }

  /* ============================ تفاصيل الغرفة ============================ */
  openRoom(roomId) {
    const r = getRoom(this.g.s, roomId);
    if (!r) return;
    const render = () => this.roomSheetHTML(roomId);
    this.openSheet('room', ROOMS[r.type].name, render(), render);
  }

  buildRoomSheetHTML(r) {
    const def = ROOMS[r.type];
    const total = r.build ? r.build.total : 1;
    const remain = r.build ? r.build.remain : 0;
    const p = Math.max(0, Math.min(100, 100 - (remain / total) * 100));
    const cost = Math.max(8, Math.ceil(remain * 1.4));
    return `
      <div class="room-hero">
        <div class="hero-bg" style="filter:blur(14px) brightness(.4)">${roomArtSVG(r.type, 1)}</div>
        <div class="hero-fg"><div class="build-art">${icon('hammer')}</div></div>
        <div class="hero-fade"></div>
        <div class="hero-title"><h3>${def.name}</h3><span class="pill amber">قيد الإنشاء</span></div>
      </div>
      <div class="card">
        <div class="row between" style="margin-bottom:6px"><span class="small">التقدّم</span><b class="gold">${Math.round(p)}%</b></div>
        <div class="bar amber"><i style="width:${p}%"></i></div>
        <div class="kv" style="margin-top:10px"><span>الوقت المتبقي</span><b>${Math.ceil(remain)} ث</b></div>
        <div class="kv"><span>التكلفة المدفوعة</span><b>${fmt(def.cost)} كابس</b></div>
        <button class="btn btn-primary btn-block" style="margin-top:10px" data-act="rush-build" data-room="${r.id}" ${this.g.s.caps < cost ? 'disabled' : ''}>
          ${icon('bolt')} إكمال فوري · ${fmt(cost)} كابس
        </button>
        <p class="tiny muted" style="margin-top:8px;line-height:1.7">يمكنك الاستمرار في لعبك — سيصل إشعار عند اكتمال البناء.</p>
      </div>`;
  }

  roomSheetHTML(roomId) {
    const s = this.g.s;
    const r = getRoom(s, roomId);
    if (!r) return '<div class="empty-note">الغرفة غير موجودة</div>';
    const def = ROOMS[r.type];
    if (!r.built) return this.buildRoomSheetHTML(r);
    const cyc = cycleFor(r.type, r.level);
    const batch = roomBatch(s, r);
    const perMin = def.produces && batch ? batch * (60 / cyc) : 0;
    const ws = workersOf(s, r);
    const maxW = workersFor(r.level);
    const luck = ws.reduce((a, d) => a + statOf(d, 'L'), 0) / Math.max(1, ws.length);
    const chance = Math.round(clamp(0.82 - 0.15 * r.rushFails - 0.04 * r.level + luck * 0.012, 0.2, 0.96) * 100);
    const nextCost = r.level < def.maxLevel ? upgradeCost(r.type, r.level) : 0;
    const unit = def.produces === 'power' ? 'طاقة' : def.produces === 'food' ? 'طعام'
      : def.produces === 'water' ? 'ماء' : def.produces === 'stim' ? 'حقنة'
        : def.produces === 'rad' ? 'جرعة' : def.produces === 'item' ? 'غرض' : 'وافد';

    let effect = '';
    if (def.produces) {
      effect = `
        <div class="kv"><span>الإنتاج لكل دورة</span><b>${fmt(batch)} ${unit} / ${Math.round(cyc)} ث</b></div>
        <div class="kv"><span>المعدّل التقديري</span><b class="gold">${perMin.toFixed(1)} ${unit}/دقيقة</b></div>
        <div class="kv"><span>الصفة المؤثّرة</span><b>${SPECIAL_MAP[def.stat].name}</b></div>`;
    } else if (r.type === 'living') {
      effect = `<div class="kv"><span>سعة السكان</span><b>+${2 * r.level}</b></div>
        <div class="kv"><span>السعة الكلية الحالية</span><b>${popCap(s)} ساكنًا</b></div>`;
    } else if (r.type === 'storage') {
      effect = `<div class="kv"><span>سعة الموارد لكل نوع</span><b>+${60 * r.level}</b></div>
        <div class="kv"><span>السعة الكلية الحالية</span><b>${resCap(s)} لكل مورد</b></div>`;
    } else if (r.type === 'radio') {
      effect = `<div class="kv"><span>البثّ</span><b>${ws.length ? 'على الهواء' : 'متوقف'}</b></div>
        <div class="kv"><span>سعادة إضافية</span><b>+7 لكل السكان</b></div>
        <div class="kv"><span>الوافد القادم</span><b>${r.ready > 0 ? 'بانتظار الجمع' : `${Math.max(0, Math.ceil(cyc - r.prog))} ث`}</b></div>`;
    } else if (r.type === 'gym') {
      effect = `<div class="kv"><span>التدريب الحالي</span><b>${SPECIAL_MAP[r.train].name}</b></div>
        <div class="kv"><span>تقدّم الدرجة</span><b>${r.trainProg} / ${Math.max(2, 5 - (r.level - 1))}</b></div>`;
    }

    return `
      <div class="room-hero">
        <div class="hero-bg">${roomArtSVG(r.type, r.level)}</div>
        <div class="hero-fg">${roomArtSVG(r.type, r.level)}</div>
        <div class="hero-fade"></div>
        <div class="hero-title"><h3>${def.name}</h3>${pips(r.level, def.maxLevel)}<span class="spacer"></span><span class="pill amber">${icon('people')} ${ws.length}/${maxW}</span></div>
      </div>
      ${r.incident ? `<div class="alert-card">
        <span class="ac-ico">${icon('flame')}</span>
        <div class="ac-main"><b>حادث داخل الغرفة</b><span>العمال يقاتلون — اضغط للمساعدة أو أرسل عمالًا</span></div>
        <button class="btn btn-danger btn-sm" data-act="assist-room" data-room="${r.id}">مساعدة</button>
      </div>` : ''}
      <div class="status-row-pills">
        ${r.upgrading ? `<span class="pill amber">${icon('upgrade')} تطوير ${Math.ceil(r.upgrading.remain)} ث</span>` : ''}
        ${r.ready > 0 ? `<span class="pill good">${icon('hand')} ${r.ready} دفعة جاهزة</span>` : ''}
      </div>
      <div class="card">
        <div class="card-head"><span style="color:${def.color}">${icon(def.icon)}</span><h3>${def.name}</h3></div>
        <p class="small muted" style="line-height:1.6;margin-bottom:8px">${def.desc}</p>
        ${effect}
      </div>

      ${r.type === 'gym' ? `
        <div class="card">
          <div class="card-head">${icon('weight')}<h3>صفة التدريب</h3></div>
          <div class="special-grid">
            ${SPECIAL.map((sp) => `<button class="sp ${r.train === sp.k ? 'buff' : ''}" data-act="train" data-room="${r.id}" data-stat="${sp.k}" type="button"><b style="color:${sp.color}">${sp.k}</b><i>${sp.name}</i></button>`).join('')}
          </div>
          <p class="tiny muted" style="margin-top:7px">كل دورة تمنح العمال خبرة، وكل ${Math.max(2, 5 - (r.level - 1))} دورات ترفع الصفة درجة واحدة (حتى 10).</p>
        </div>` : ''}

      ${(def.produces || r.type === 'gym') ? `<div class="card">
        <div class="card-head">${icon('people')}<h3>العاملون</h3><span class="spacer"></span><span class="small muted">${ws.length}/${maxW}</span></div>
        ${ws.map((d) => `
          <div class="worker-chip">
            ${avatarHTML(d)}
            <div class="wc-main">
              <div class="wc-name">${esc(d.name)} <span class="small muted">Lv ${d.level}</span></div>
              <div class="wc-role">${SPECIAL_MAP[def.stat].name} ${statOf(d, def.stat)} · ${dmgOf(d) ? `سلاح ${dmgOf(d)}` : 'بلا سلاح'}</div>
            </div>
            <button class="x" type="button" data-act="unassign" data-dw="${d.id}" aria-label="إزالة">${icon('minus')}</button>
          </div>`).join('')}
        ${maxW - ws.length > 0 ? `<div class="slot-line" data-act="add-worker" data-room="${r.id}">${icon('plus')} إضافة عامل · ${maxW - ws.length} ${maxW - ws.length === 1 ? 'فتحة' : 'فتحات'}</div>
        <button class="btn btn-ghost btn-sm btn-block" style="margin-top:4px" data-act="auto-worker" data-room="${r.id}">${icon('star')} تعيين الأنسب تلقائيًا</button>` : `<p class="tiny muted center" style="margin-top:4px">الغرفة مكتملة العمال</p>`}
      </div>` : `<div class="card"><div class="card-head">${icon('info')}<h3>ملاحظة</h3></div><p class="small muted" style="line-height:1.7">${r.type === 'living' ? 'غرف السكن لا تحتاج عمالًا — وظّف سكانك في الغرف المنتجة وستزداد السعة تلقائيًا.' : 'المستودع لا يحتاج عمالًا — تزيد سعته تلقائيًا مع كل مستوى.'}</p></div>`}

      <div class="card">
        <div class="card-head">${icon('bolt')}<h3>إجراءات</h3></div>
        <div class="action-grid">
          ${r.ready > 0 ? `<button class="btn btn-primary btn-sm ${r.incident ? 'span2' : ''}" data-act="collect" data-room="${r.id}">${icon('hand')} جمع (${r.ready})</button>` : ''}
          ${def.produces ? `<button class="btn ${r.ready > 0 || r.incident ? 'btn-ghost' : 'btn-primary'} btn-sm" data-act="rush-room" data-room="${r.id}" ${ws.length && !r.incident ? '' : 'disabled'}>${icon('bolt')} تسريع ${chance}%</button>` : ''}
          ${r.level < def.maxLevel ? `<button class="btn btn-sm" data-act="upgrade" data-room="${r.id}" ${r.upgrading ? 'disabled' : ''}>${icon('upgrade')} تطوير · ${fmt(nextCost)}</button>` : '<span class="pill good" style="justify-content:center">أعلى مستوى</span>'}
          <button class="btn btn-danger btn-sm" data-act="demolish" data-room="${r.id}">${icon('trash')} هدم</button>
        </div>
        ${def.produces ? `<p class="tiny muted" style="margin-top:7px">التسريع يكمل دورة فورًا. الفشل يسبّب حريقًا. فرص النجاح تنخفض مع كل محاولة فاشلة وتعود عند الجمع.</p>` : ''}
      </div>`;
  }

  /* ============================ السكان ============================ */
  openDwellersSheet() {
    this.dwellerFilter = this.dwellerFilter || 'all';
    const render = () => this.dwellersHTML();
    this.openSheet('dwellers', 'سكان القلعة', render(), render);
  }

  dwellersHTML() {
    const s = this.g.s;
    const filter = this.dwellerFilter;
    let list = [...s.dwellers];
    if (filter === 'working') list = list.filter((d) => d.state === 'working');
    else if (filter === 'idle') list = list.filter((d) => d.state === 'idle');
    else if (filter === 'exploring') list = list.filter((d) => d.state === 'exploring');
    else if (filter === 'dead') list = list.filter((d) => d.state === 'dead');
    list.sort((a, b) => (a.state === 'dead' ? 1 : 0) - (b.state === 'dead' ? 1 : 0) || b.level - a.level);

    return `
      <div class="tabs">
        ${[['all', 'الكل'], ['working', 'يعملون'], ['idle', 'عاطلون'], ['exploring', 'في الخارج'], ['dead', 'متوفّون']].map(([k, l]) => `
          <button type="button" class="${filter === k ? 'active' : ''}" data-act="filter" data-filter="${k}">${l}</button>`).join('')}
      </div>
      <div class="row between" style="margin-bottom:8px">
        <span class="small muted"><span class="num">${alivePop(s)} / ${popCap(s)}</span> ${popCap(s) <= 10 ? 'سكان' : 'ساكنًا'} · ${s.dwellers.length} إجمالًا</span>
        <button class="btn btn-ghost btn-sm" type="button" data-act="open-items">${icon('crate')} المخزن (${s.items.length})</button>
      </div>
      ${list.length === 0 ? `<div class="empty-note">${icon('people')}لا يوجد أحد هنا بعد</div>` : list.map((d) => `
        <div class="dw-row ${d.state === 'dead' ? 'dead' : ''}" data-act="dweller" data-dw="${d.id}">
          ${avatarHTML(d)}
          <div class="dw-main">
            <div class="dw-name">${esc(d.name)} <span class="lvl">${d.level}</span> ${d.state === 'exploring' ? `<span class="pill" style="padding:0 4px;font-size:8px">${icon('compass')} خارج</span>` : ''}</div>
            <div class="dw-sub"><span class="dw-job">${jobOf(d, s)}</span><span class="dot-sep"></span><span>${moodIcon(d.happy)} ${Math.round(d.happy)}%</span></div>
            <div class="dw-bars">
              <span class="bar hp ${d.hp / d.maxHp < 0.4 ? 'low' : ''}"><i style="width:${(d.hp / d.maxHp) * 100}%"></i></span>
              <span class="bar happy"><i style="width:${d.happy}%"></i></span>
            </div>
          </div>
          <div class="dw-side">${d.state === 'dead' ? `<span class="red">${icon('skull')}</span>` : `<span>${icon('chevronLeft')}</span>`}</div>
        </div>`).join('')}`;
  }

  openDweller(dwellerId) {
    this.openModal('dweller', this.dwellerHTML(dwellerId), { wide: false });
    this.modalOpen.refresh = () => this.dwellerHTML(dwellerId);
  }

  dwellerHTML(id) {
    const s = this.g.s;
    const d = getDweller(s, id);
    if (!d) return '<div class="empty-note">غير موجود</div>';
    const room = d.room ? getRoom(s, d.room) : null;
    const need = xpNeed(d.level);
    const dead = d.state === 'dead';
    const exploring = d.state === 'exploring';
    const reviveCost = 140 + d.level * 45;
    const best = dead || exploring ? null : bestRoomFor(s, d);
    const bestName = best ? ROOMS[best.type].name : '';

    return `
      <div class="center" style="margin-top:4px">
        <div class="dw-portrait">${dwellerSVG(d)}</div>
        <h2 style="font-size:16px;font-weight:800;margin-top:2px">${esc(d.name)}</h2>
        <div class="row center" style="justify-content:center;gap:5px;margin-top:3px">
          <span class="pill amber">Lv ${d.level}</span>
          <span class="pill">${jobOf(d, s)}</span>
          ${d.state === 'dead' ? `<span class="pill bad">${icon('skull')} متوفّى</span>` : ''}
        </div>
      </div>

      ${best && d.room !== best.id ? `<div class="hint-card" style="margin-top:10px" data-act="auto-assign" data-dw="${d.id}">
        <span class="hc-ico">${icon('star')}</span>
        <div class="hc-main"><b>الأنسب له: ${bestName}</b><span>${SPECIAL_MAP[ROOMS[best.type].stat].name} ${statOf(d, ROOMS[best.type].stat)} · اضغط للتعيين فورًا</span></div>
        <span class="pill amber">${icon('bolt')}</span>
      </div>` : ''}

      <div class="card" style="margin-top:10px">
        <div class="row between tiny muted" style="margin-bottom:3px"><span>الخبرة</span><span class="tnum num">${d.xp} / ${need}</span></div>
        <div class="bar amber"><i style="width:${Math.min(100, (d.xp / need) * 100)}%"></i></div>
        <div class="row between tiny muted" style="margin:8px 0 3px"><span>الصحة · <span class="num">${Math.round(d.hp)} / ${d.maxHp}</span></span><span>${Math.round(d.happy)}% سعادة</span></div>
        <div class="row" style="gap:5px">
          <div class="bar hp ${d.hp / d.maxHp < 0.4 ? 'low' : ''}" style="flex:1"><i style="width:${(d.hp / d.maxHp) * 100}%"></i></div>
          <div class="bar happy" style="flex:1"><i style="width:${d.happy}%"></i></div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">${icon('star')}<h3>الصفات</h3><span class="spacer"></span><span class="tiny muted">تتأثر بالزيّ</span></div>
        <div class="special-grid">
          ${SPECIAL.map((sp) => {
            const base = d.sp[sp.k] || 0;
            const eff = statOf(d, sp.k);
            return `<div class="sp ${eff > base ? 'buff' : ''}"><b style="color:${sp.color}">${eff}</b><i>${sp.name}</i></div>`;
          }).join('')}
        </div>
        <p class="tiny muted" style="margin-top:6px;line-height:1.6">القوة: قتال وإنتاج الطاقة · الإدراك: مياه وحرفية · التحمّل: صحة · الجاذبية: سعادة · الذكاء: طب · الرشاقة: مطبخ · الحظ: غنائم وتسريع.</p>
      </div>

      <div class="card">
        <div class="card-head">${icon('gun')}<h3>العتاد</h3></div>
        <div class="item-slot ${d.weapon ? 'filled' : ''}" data-act="equip-slot" data-dw="${d.id}" data-slot="weapon">
          <span class="ic-box">${icon('gun')}</span>
          <div style="flex:1"><b>${d.weapon ? d.weapon.name : 'لا سلاح'}</b><span class="small muted">${d.weapon ? `ضرر ${d.weapon.dmg}` : 'السلاح يزيد الضرر في الغارات'}</span></div>
          <span class="small gold">${d.weapon ? 'تغيير' : 'تجهيز'}</span>
        </div>
        <div class="item-slot ${d.outfit ? 'filled' : ''}" data-act="equip-slot" data-dw="${d.id}" data-slot="outfit">
          <span class="ic-box">${icon('shirt')}</span>
          <div style="flex:1"><b>${d.outfit ? d.outfit.name : 'زيّ عادي'}</b><span class="small muted">${d.outfit ? Object.entries(d.outfit.stats).map(([k, v]) => `+${v} ${SPECIAL_MAP[k].name}`).join(' · ') : 'الزيّ يرفع الصفات'}</span></div>
          <span class="small gold">${d.outfit ? 'تغيير' : 'تجهيز'}</span>
        </div>
      </div>

      <div class="action-grid" style="margin-bottom:6px">
        <button class="btn btn-sm" type="button" data-act="stim" data-dw="${d.id}" ${s.stims <= 0 || dead ? 'disabled' : ''}>${icon('stim')} حقنة (${s.stims})</button>
        <button class="btn btn-sm" type="button" data-act="rad" data-dw="${d.id}" ${s.rads <= 0 || dead ? 'disabled' : ''}>${icon('rad')} مضاد إشعاع (${s.rads})</button>
        ${dead ? `<button class="btn btn-primary btn-sm" type="button" data-act="revive" data-dw="${d.id}">${icon('heart')} إحياء · ${fmt(reviveCost)}</button>`
    : `<button class="btn btn-sm" type="button" data-act="assign-pick" data-dw="${d.id}">${icon('bed')} ${room ? 'تغيير المهمة' : 'تعيين في غرفة'}</button>`}
        ${!dead && !exploring ? `<button class="btn btn-sm" type="button" data-act="send-pick" data-dw="${d.id}">${icon('compass')} إرسال للخارج</button>` : ''}
      </div>

      ${exploring ? `<div class="card tight"><div class="row between small"><span>في ${d.exp.zoneName}</span><span class="tnum">${fmtTime(d.exp.left)}</span></div><div class="bar" style="margin-top:5px"><i style="width:${Math.min(100, ((d.exp.total - d.exp.left) / d.exp.total) * 100)}%"></i></div></div>` : ''}
      ${dead ? `<p class="tiny muted center">الإحياء يعيد الساكن للخدمة بنصف صحته.</p>` : ''}`;
  }

  /* ---------- اختيار غرفة لساكن ---------- */
  openAssignPicker(dwellerId) {
    const s = this.g.s;
    const d = getDweller(s, dwellerId);
    if (!d) return;
    const rooms = s.rooms.filter((r) => r.built);
    const html = `
      <h3 style="font-size:14px;margin-bottom:3px">${icon('bed')} مهمة ${esc(d.name)}</h3>
      <p class="small muted" style="margin-bottom:10px">اختر غرفة. أفضل غرفة لصفة الساكن تزيد الإنتاج.</p>
      ${rooms.length === 0 ? '<div class="empty-note">لا توجد غرف مبنية</div>' : rooms.map((r) => {
    const def = ROOMS[r.type];
    const full = r.workers.length >= workersFor(r.level);
    const mine = d.room === r.id;
    return `<div class="worker-chip" data-act="assign-room" data-dw="${d.id}" data-room="${r.id}" style="${full && !mine ? 'opacity:.45' : ''}">
          <span class="ic-box" style="width:28px;height:28px;border-radius:7px;display:grid;place-items:center;background:rgba(255,255,255,.05);color:${def.color}">${icon(def.icon)}</span>
          <div class="wc-main"><div class="wc-name">${def.name}</div><div class="wc-role">الطابق ${r.floor + 1} · ${r.workers.length}/${workersFor(r.level)} · ${SPECIAL_MAP[def.stat].name}</div></div>
          ${mine ? `<span class="pill good">هنا</span>` : full ? `<span class="pill bad">ممتلئ</span>` : `<span class="pill">${icon('plus')}</span>`}
        </div>`;
  }).join('')}
      ${d.room ? `<button class="btn btn-ghost btn-sm btn-block" style="margin-top:6px" data-act="unassign" data-dw="${d.id}">إعفاء من المهمة</button>` : ''}`;
    this.openModal('assign', html);
  }

  /* ---------- المخزن ---------- */
  openItems() {
    const s = this.g.s;
    const html = () => `
      <h3 style="font-size:14px;margin-bottom:6px">${icon('crate')} مخزن العتاد</h3>
      <p class="small muted" style="margin-bottom:10px">كل غرض في المخزن يمكن تجهيزه لأي ساكن. بيع الغرض يمنحك كابسات.</p>
      ${s.items.length === 0 ? '<div class="empty-note">المخزن فارغ — الورشة وصناديق الغنائم توفّر العتاد.</div>' : s.items.map((it) => `
        <div class="item-slot filled">
          <span class="ic-box" style="color:${TIER_COLORS[it.tier]}">${icon(it.kind === 'weapon' ? 'gun' : 'shirt')}</span>
          <div style="flex:1">
            <b>${it.name} <span class="pill" style="color:${TIER_COLORS[it.tier]};border-color:${TIER_COLORS[it.tier]}55">${RARITY_LABEL[it.tier]}</span></b>
            <span class="small muted">${it.kind === 'weapon' ? `ضرر ${it.dmg}` : Object.entries(it.stats).map(([k, v]) => `+${v} ${SPECIAL_MAP[k].name}`).join(' · ')}</span>
          </div>
          <button class="btn btn-sm" type="button" data-act="sell" data-item="${it.uid}">بيع ${40 * it.tier}</button>
        </div>`).join('')}`;
    this.openModal('items', html(), { wide: true });
    this.modalOpen.refresh = () => { document.getElementById('modalBody').innerHTML = html(); };
  }

  openEquipPicker(dwellerId, slot) {
    const s = this.g.s;
    const d = getDweller(s, dwellerId);
    if (!d) return;
    const items = s.items.filter((i) => i.kind === slot);
    const equipped = d[slot];
    const html = () => `
      <h3 style="font-size:14px;margin-bottom:3px">${icon(slot === 'weapon' ? 'gun' : 'shirt')} ${slot === 'weapon' ? 'اختر سلاحًا' : 'اختر زيّاً'}</h3>
      <p class="small muted" style="margin-bottom:10px">${esc(d.name)} — ${slot === 'weapon' ? 'الضرر يزيد في الغارات والحوادث' : 'الزيّ يرفع الصفات'}</p>
      ${equipped ? `<div class="item-slot filled">
        <span class="ic-box" style="color:${TIER_COLORS[equipped.tier]}">${icon(slot === 'weapon' ? 'gun' : 'shirt')}</span>
        <div style="flex:1"><b>${equipped.name}</b><span class="small muted">${slot === 'weapon' ? `ضرر ${equipped.dmg}` : Object.entries(equipped.stats).map(([k, v]) => `+${v} ${SPECIAL_MAP[k].name}`).join(' · ')}</span></div>
        <button class="btn btn-sm" data-act="unequip" data-dw="${d.id}" data-slot="${slot}">نزع</button>
      </div>` : ''}
      ${items.length === 0 ? '<div class="empty-note">لا يوجد عتاد من هذا النوع في المخزن</div>' : items.map((it) => `
        <div class="item-slot filled" data-act="equip" data-dw="${d.id}" data-item="${it.uid}">
          <span class="ic-box" style="color:${TIER_COLORS[it.tier]}">${icon(it.kind === 'weapon' ? 'gun' : 'shirt')}</span>
          <div style="flex:1"><b>${it.name}</b><span class="small muted">${it.kind === 'weapon' ? `ضرر ${it.dmg}` : Object.entries(it.stats).map(([k, v]) => `+${v} ${SPECIAL_MAP[k].name}`).join(' · ')}</span></div>
          <span class="pill" style="color:${TIER_COLORS[it.tier]}">${RARITY_LABEL[it.tier]}</span>
        </div>`).join('')}`;
    this.openModal('equip', html(), { wide: true });
    this.modalOpen.refresh = () => { document.getElementById('modalBody').innerHTML = html(); };
  }

  /* ---------- إرسال للخارج ---------- */
  openSendPicker(dwellerId) {
    const d = getDweller(this.g.s, dwellerId);
    if (!d) return;
    const html = `
      <h3 style="font-size:14px;margin-bottom:3px">${icon('compass')} إلى أين؟</h3>
      <p class="small muted" style="margin-bottom:10px">${esc(d.name)} · صحته ${Math.round((d.hp / d.maxHp) * 100)}% — الرحلات الأطول تعطي غنائم أفضل وخطرًا أكبر.</p>
      ${ZONES.map((z) => `
        <div class="zone" data-act="send" data-dw="${d.id}" data-zone="${z.key}">
          <span class="zone-ico">${icon(z.icon)}</span>
          <div class="zone-main">
            <div class="zone-name">${z.name}</div>
            <div class="zone-desc">${z.desc}</div>
            <div class="zone-meta"><span class="pill">${fmtTime(z.time)}</span><span class="pill ${z.danger > 0.4 ? 'bad' : ''}">خطر ${Math.round(z.danger * 100)}%</span></div>
          </div>
          <span class="zone-go">${icon('chevronLeft')}</span>
        </div>`).join('')}`;
    this.openModal('send', html, { wide: true });
  }

  /* ============================ الاستكشاف ============================ */
  /* ============================ الأحداث القصصية ============================ */
  openEvent() {
    const ev = this.g.eventDef();
    if (!ev) return;
    this.g.eventVisible = true;
    this.openModal('event', this.eventHTML(), { wide: false });
  }

  refreshEvent() {
    if (!this.modalOpen || this.modalOpen.kind !== 'event') return;
    const s = this.g.s;
    const ev = this.g.eventDef();
    if (!ev) { this.closeModal(); return; }
    const bar = document.querySelector('.ev-timer i');
    if (bar && s.pendingEvent) {
      const pct = Math.max(0, Math.min(100, (s.pendingEvent.t / 95) * 100));
      bar.style.width = `${pct}%`;
    }
    // إعادة الرسم فقط إذا تغيّرت أهلية الخيارات (تجنّب إعادة بناء الأزرار أثناء اللمس)
    const sig = ev.choices.map((c) => {
      const cost = c.cost || {};
      let ok = true;
      if (cost.caps && s.caps < cost.caps) ok = false;
      if (cost.food && s.res.food < cost.food) ok = false;
      if (cost.water && s.res.water < cost.water) ok = false;
      if (cost.power && s.res.power < cost.power) ok = false;
      if (cost.stims && s.stims < cost.stims) ok = false;
      if (cost.rads && s.rads < cost.rads) ok = false;
      if (c.need && !c.need(s)) ok = false;
      return ok ? 1 : 0;
    }).join('');
    if (sig !== this._evSig) {
      this._evSig = sig;
      document.getElementById('modalBody').innerHTML = this.eventHTML();
    }
  }

  eventHTML() {
    const s = this.g.s;
    const ev = this.g.eventDef();
    if (!ev) return '';
    const t = Math.max(0, s.pendingEvent ? s.pendingEvent.t : 0);
    const pct = Math.max(0, Math.min(100, (t / 95) * 100));
    return `
      <div class="ev-hero" style="--c:${ev.color || '#f0b64a'}">
        <span class="ev-ico">${icon(ev.ico || 'sparkles')}</span>
        <div class="ev-timer"><i style="width:${pct}%"></i></div>
      </div>
      <h2 class="ev-title">${esc(ev.title)}</h2>
      <p class="ev-text">${esc(ev.text)}</p>
      <div class="ev-choices">
        ${ev.choices.map((c, i) => {
    const cost = c.cost || {};
    let ok = true;
    if (cost.caps && s.caps < cost.caps) ok = false;
    if (cost.food && s.res.food < cost.food) ok = false;
    if (cost.water && s.res.water < cost.water) ok = false;
    if (cost.power && s.res.power < cost.power) ok = false;
    if (cost.stims && s.stims < cost.stims) ok = false;
    if (cost.rads && s.rads < cost.rads) ok = false;
    if (c.need && !c.need(s)) ok = false;
    return `<button class="ev-choice ${ok ? '' : 'off'}" type="button" data-act="event-pick" data-i="${i}" ${ok ? '' : 'disabled'}>
            <span class="ec-main"><b>${esc(c.label)}</b>${c.hint ? `<em>${esc(c.hint)}</em>` : ''}</span>
            <span class="ec-go">${ok ? icon('chevronLeft') : icon('lock')}</span>
          </button>`;
  }).join('')}
      </div>
      <p class="tiny muted center" style="margin-top:8px">القرار يبقى بيدك — الوقت ينفد فتتخذ القلعة الخيار الآمن</p>`;
  }

  /* ============================ السجل والإنجازات ============================ */
  openRecords() {
    const render = () => this.recordsHTML();
    this.openSheet('records', 'سجل القلعة', render(), render);
  }

  recordsHTML() {
    const s = this.g.s;
    const st = s.stats || {};
    const list = this.g.achList ? this.g.achList() : [];
    const done = list.filter((a) => a.done).length;
    const alive = s.dwellers.filter((d) => d.state !== 'dead').length;
    const dead = s.dwellers.filter((d) => d.state === 'dead').length;
    const days = Math.floor(s.t / 86400);
    const hours = Math.floor((s.t % 86400) / 3600);
    const mins = Math.floor((s.t % 3600) / 60);
    const playStr = days > 0
      ? `${arCount(days, 'يوم', 'يومان', 'أيام', 'يومًا')} و${hours} ساعة`
      : hours > 0 ? `${hours} ساعة و${mins} دقيقة` : `${arCount(mins, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة')}`;
    const kv = (ico, label, value) => `<div class="kv"><span class="kv-l">${icon(ico)} ${label}</span><b class="num">${value}</b></div>`;
    return `
      <div class="rec-hero">
        <div class="rec-badge">${done}<em>/${list.length}</em></div>
        <div class="rec-main"><b>الإنجازات</b><span>كل إنجاز يوثّق فصلًا من قصّة قلعتك</span></div>
      </div>
      <div class="card" style="margin-top:10px">
        <div class="card-head">${icon('clipboard')}<h3>أرقام القلعة</h3></div>
        ${kv('clock', 'وقت اللعب', playStr)}
        ${kv('caps', 'الكابس المُحصّل', fmt(st.collectedCaps || 0))}
        ${kv('people', 'السكان', `${alive}${dead ? ` · ${dead} فُقدوا` : ''}`)}
        ${kv('hammer', 'غرف بُنيت', fmt(st.built || 0))}
        ${kv('flame', 'حوادث أُخمدت', fmt(st.resolved || 0))}
        ${kv('shield', 'غارات صُدّت', fmt(st.raidWins || 0))}
        ${kv('compass', 'رحلات استكشاف', fmt(st.sent || 0))}
        ${kv('clipboard', 'مهام أُنجزت', fmt(st.quests || 0))}
        ${kv('sparkles', 'قرارات اتُّخذت', fmt(st.events || 0))}
      </div>
      <div class="card" style="margin-top:10px">
        <div class="card-head">${icon('star')}<h3>الإنجازات</h3></div>
        <div class="ach-grid">
          ${list.map((a) => `
            <div class="ach ${a.done ? 'done' : ''}">
              <span class="ach-ico">${icon(a.done ? 'check' : a.ico)}</span>
              <b>${a.name}</b>
              <span class="ach-desc">${a.desc}</span>
              <span class="ach-bar"><i style="width:${Math.round((a.value / a.goal) * 100)}%"></i></span>
              <span class="ach-val num">${fmt(a.value)} / ${fmt(a.goal)}</span>
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* ============================ المقدمة السينمائية ============================ */
  showIntro(done) {
    const layer = document.createElement('div');
    layer.className = 'intro';
    layer.id = 'introLayer';
    const slides = INTRO_SLIDES.map((sl, i) => `
      <section class="intro-slide ${i === 0 ? 'on' : ''}" data-slide="${i}">
        <span class="is-ico">${icon(sl.ico)}</span>
        <h2>${sl.title}</h2>
        <p>${sl.text}</p>
      </section>`).join('');
    layer.innerHTML = `
      <div class="intro-stars"></div>
      <div class="intro-dust"></div>
      <div class="intro-stage">${slides}</div>
      <div class="intro-dots">${INTRO_SLIDES.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>
      <button class="btn btn-primary intro-next" type="button" id="introNext">التالي</button>
      <button class="intro-skip" type="button" id="introSkip">تخطّي</button>`;
    document.body.appendChild(layer);
    let idx = 0;
    let timer = null;
    const finish = () => {
      clearTimeout(timer);
      layer.classList.add('out');
      setTimeout(() => { layer.remove(); if (done) done(); }, 420);
    };
    const go = () => {
      const slidesEls = layer.querySelectorAll('.intro-slide');
      const dots = layer.querySelectorAll('.intro-dots i');
      if (idx >= INTRO_SLIDES.length - 1) { finish(); return; }
      slidesEls[idx].classList.remove('on');
      dots[idx].classList.remove('on');
      idx += 1;
      slidesEls[idx].classList.add('on');
      dots[idx].classList.add('on');
      const btn = document.getElementById('introNext');
      if (btn) btn.textContent = idx === INTRO_SLIDES.length - 1 ? 'ابدأ البناء' : 'التالي';
      clearTimeout(timer);
      timer = setTimeout(go, 6200);
    };
    layer.addEventListener('click', (e) => {
      const sk = e.target.closest('#introSkip');
      if (sk) { finish(); return; }
      go();
    });
    if (document.getElementById('introNext')) document.getElementById('introNext').textContent = 'التالي';
    timer = setTimeout(go, 6200);
  }

  openDashboard() {
    const render = () => this.dashboardHTML();
    this.openSheet('dashboard', 'لوحة القيادة', render(), render);
  }

  dashboardHTML() {
    const s = this.g.s;
    const r = rates(s).net;
    const rooms = s.rooms;
    const idle = s.dwellers.filter((d) => d.state === 'idle');
    const hurt = s.dwellers.filter((d) => d.state !== 'dead' && d.hp < d.maxHp * 0.65);
    const incidents = rooms.filter((x) => x.incident);
    const noStaff = rooms.filter((x) => ROOMS[x.type].produces && x.workers.length === 0);
    const building = rooms.filter((x) => x.building).length;
    const scores = {
      power: Math.min(1, s.res.power / Math.max(1, resCap(s, 'power'))),
      food: Math.min(1, s.res.food / Math.max(1, resCap(s, 'food'))),
      water: Math.min(1, s.res.water / Math.max(1, resCap(s, 'water'))),
    };
    const resAvg = (scores.power + scores.food + scores.water) / 3;
    let score = Math.round(resAvg * 42 + (s.happiness / 100) * 28 + (s.dwellers.length && !idle.length ? 18 : Math.max(0, 18 - idle.length * 5)) + 12);
    score -= incidents.length * 14 + noStaff.length * 6 + hurt.length * 4;
    if (s.raid) score -= 12;
    score = Math.max(6, Math.min(100, score));
    const mood = score >= 85 ? 'القلعة مزدهرة' : score >= 65 ? 'القلعة مستقرة' : score >= 40 ? 'تحتاج بعض الاهتمام' : 'القلعة في خطر';
    const alerts = [];
    if (incidents.length) alerts.push({ ico: 'flame', hot: true, txt: `${arCount(incidents.length, 'حادث واحد', 'حادثان', 'حوادث', 'حادثًا')} داخل القلعة`, act: 'go-incident' });
    if (noStaff.length) alerts.push({ ico: 'people', hot: false, txt: `${arCount(noStaff.length, 'غرفة بلا عمّال', 'غرفتان بلا عمّال', 'غرف بلا عمّال', 'غرفة بلا عمّال')}`, act: 'open-dwellers' });
    if (idle.length) alerts.push({ ico: 'hand', hot: false, txt: `${arCount(idle.length, 'ساكن عاطل', 'ساكنان عاطلان', 'سكان عاطلون', 'ساكنًا عاطلًا')} بلا عمل — عيّنهم ليزيد الإنتاج`, act: 'auto-assign-all' });
    if (hurt.length) alerts.push({ ico: 'heart', hot: false, txt: `${arCount(hurt.length, 'مصاب يحتاج علاجًا', 'مصابان يحتاجان علاجًا', 'مصابون يحتاجون علاجًا', 'مصابًا يحتاج علاجًا')}`, act: 'open-dwellers' });
    if (s.stims + s.rads === 0) alerts.push({ ico: 'stim', hot: false, txt: 'لا توجد حقن ولا مضادات إشعاع', act: 'open-items' });
    if (r.power < 0.5) alerts.push({ ico: 'bolt', hot: true, txt: 'الطاقة على وشك النفاد — عيّن عمالًا في المولّد', act: 'open-dwellers' });
    if (r.food < 0.5) alerts.push({ ico: 'pot', hot: true, txt: 'الطعام على وشك النفاد — عزّز المطبخ', act: 'open-dwellers' });
    if (r.water < 0.5) alerts.push({ ico: 'drop', hot: true, txt: 'الماء على وشك النفاد — عزّز المضخة', act: 'open-dwellers' });
    if (!alerts.length) alerts.push({ ico: 'check', hot: false, ok: true, txt: 'لا شيء يحتاج تدخّلك الآن — استمر في التوسّع', act: 'build' });
    const row = (k, label, ico) => `
      <div class="dash-row">
        <span class="dr-ico">${icon(ico)}</span>
        <div class="dr-main"><b>${label}</b><span class="bar"><i style="width:${Math.round(scores[k] * 100)}%;background:${scores[k] < .2 ? 'var(--red)' : scores[k] < .5 ? 'var(--amber)' : 'var(--green)'}"></i></span></div>
        <span class="dr-val num ${r[k] < 0 ? 'red' : 'green'}">${r[k] > 0 ? '+' : ''}${r[k].toFixed(1)}<em>/د</em></span>
      </div>`;
    return `
      <div class="dash-score ${score >= 65 ? 'good' : score >= 40 ? 'mid' : 'bad'}">
        <div class="ds-ring" style="--p:${score}"><span class="num">${score}</span></div>
        <div class="ds-main"><b>${mood}</b><span>${arCount(s.dwellers.length, 'ساكن واحد', 'ساكنان', 'سكان', 'ساكنًا')} · الرضا ${Math.round(s.happiness)}% · ${arCount(s.floors, 'طابق واحد', 'طابقان', 'طوابق', 'طابقًا')}</span></div>
      </div>

      <div class="card" style="margin-top:10px">
        <div class="card-head">${icon('bolt')}<h3>ما يحتاج انتباهك</h3></div>
        <div class="alert-list">
          ${alerts.slice(0, 5).map((a) => `<button class="alert-row ${a.hot ? 'hot' : ''} ${a.ok ? 'ok' : ''}" type="button" data-act="${a.act}" ${a.go ? `data-go="${a.go}"` : ''}>
            <span class="ar-ico">${icon(a.ico)}</span><span class="ar-txt">${a.txt}</span><span class="ar-go">${icon('chevronLeft')}</span>
          </button>`).join('')}
        </div>
      </div>

      <div class="card" style="margin-top:10px">
        <div class="card-head">${icon('drop')}<h3>الموارد والإنتاج</h3></div>
        ${row('power', 'الطاقة', 'bolt')}
        ${row('food', 'الطعام', 'pot')}
        ${row('water', 'الماء', 'drop')}
        <div class="dash-foot">
          <span>${icon('caps')} <b class="num">${fmt(s.caps)}</b> كابس</span>
          <span>${icon('hammer')} ${arCount(building, 'غرفة قيد الإنشاء', 'غرفتان قيد الإنشاء', 'غرف قيد الإنشاء', 'غرفة قيد الإنشاء')}</span>
        </div>
      </div>

      <div class="card" style="margin-top:10px">
        <div class="card-head">${icon('star')}<h3>الإنجازات</h3><button class="link-btn" data-act="open-records">الكل ${icon('chevronLeft')}</button></div>
        <div class="ach-strip">
          ${(this.g.achList ? this.g.achList() : []).slice(0, 6).map((a) => `<span class="ach-mini ${a.done ? 'done' : ''}" title="${a.name}">${icon(a.done ? 'check' : a.ico)}</span>`).join('')}
          <span class="tiny muted" style="margin-inline-start:auto">${(this.g.achList ? this.g.achList().filter((a) => a.done).length : 0)}/${ACHIEVEMENTS.length}</span>
        </div>
      </div>

      <div class="action-grid" style="margin-top:10px">
        <button class="btn btn-sm" type="button" data-act="collect">${icon('caps')} جمع الكل (${this.g.readyCount()})</button>
        <button class="btn btn-sm" type="button" data-act="open-build">${icon('hammer')} بناء غرفة</button>
        <button class="btn btn-sm" type="button" data-act="open-dwellers">${icon('people')} السكان</button>
        <button class="btn btn-sm" type="button" data-act="explore">${icon('compass')} الخارج</button>
      </div>
      <p class="tiny muted center" style="margin-top:8px">اضغط شعار القلعة في الأعلى لفتح هذه اللوحة في أي وقت</p>`;
  }

  openExplore() {
    this.pendingResults = this.g.takeExpResults ? this.g.takeExpResults() : [];
    const render = () => this.exploreHTML();
    this.openSheet('explore', 'الخارج', render(), render);
  }

  exploreHTML() {
    const s = this.g.s;
    const explorers = s.dwellers.filter((d) => d.state === 'exploring');
    const available = s.dwellers.filter((d) => d.state !== 'dead' && d.state !== 'exploring');
    const pending = this.pendingResults || [];
    return `
      ${pending.length ? `<div class="card" style="border-color:rgba(240,182,74,.3)">
        <div class="card-head">${icon('check')}<h3>عادوا مؤخرًا</h3></div>
        ${pending.slice(-4).reverse().map((r) => `
          <div class="kv"><span>${esc(r.dweller)} · ${r.zone}</span><b class="${r.dead ? 'red' : 'green'}">${r.dead ? 'فُقد' : `+${fmt(r.caps)} كابس${r.item ? ' · عتاد' : ''}`}</b></div>`).join('')}
      </div>` : ''}
      <div class="card tight">
        <div class="row between small"><span class="muted">${icon('compass')} أرسل سكانك للبحث عن عتاد وكابسات</span><span class="pill amber">${explorers.length} في الخارج</span></div>
      </div>
      ${explorers.length ? `<div class="card"><div class="card-head">${icon('clock')}<h3>المستكشفون</h3></div>
        ${explorers.map((d) => `
          <div class="explorer-card">
            ${avatarHTML(d)}
            <div class="exp-progress">
              <div class="exp-head"><b>${esc(d.name)}</b><span class="pill tiny tnum">${fmtTime(d.exp.left)}</span></div>
              <div class="exp-zone">${icon('map')} ${d.exp.zoneName}</div>
              <div class="exp-bar"><i style="width:${Math.min(100, ((d.exp.total - d.exp.left) / d.exp.total) * 100)}%"></i></div>
              <div class="exp-log">${d.exp.log[0] || 'في الطريق…'}</div>
            </div>
          </div>`).join('')}
      </div>` : ''}
      <div class="card-head" style="margin:2px 2px 7px">${icon('map')}<h3>مناطق الاستكشاف</h3></div>
      ${ZONES.map((z) => `
        <div class="zone" data-act="zone" data-zone="${z.key}">
          <span class="zone-ico">${icon(z.icon)}</span>
          <div class="zone-main">
            <div class="zone-name">${z.name}</div>
            <div class="zone-desc">${z.desc}</div>
            <div class="zone-meta"><span class="pill">${fmtTime(z.time)}</span><span class="pill ${z.danger > 0.4 ? 'bad' : ''}">خطر ${Math.round(z.danger * 100)}%</span><span class="pill amber">غنائم ×${z.mult}</span></div>
          </div>
          <span class="zone-go">${icon('chevronLeft')}</span>
        </div>`).join('')}
      <p class="tiny muted" style="line-height:1.7;margin-top:6px">الاستكشاف يستمر أثناء إغلاق اللعبة. المستكشفون المصابون يحتاجون حقنًا، والموت ممكن في المناطق الخطرة.</p>
      ${available.length ? `<button class="btn btn-primary btn-block" style="margin-top:8px" data-act="pick-explorer">${icon('send')} إرسال مستكشف</button>` : ''}`;
  }

  openZonePicker(zoneKey) {
    const s = this.g.s;
    const zone = ZONES.find((z) => z.key === zoneKey);
    const cands = s.dwellers.filter((d) => d.state !== 'dead' && d.state !== 'exploring');
    const html = `
      <h3 style="font-size:14px;margin-bottom:3px">${icon(zone.icon)} ${zone.name}</h3>
      <p class="small muted" style="margin-bottom:10px">${zone.desc}</p>
      ${cands.length === 0 ? '<div class="empty-note">لا يوجد ساكن متاح</div>' : cands.map((d) => `
        <div class="worker-chip" data-act="send" data-dw="${d.id}" data-zone="${zone.key}">
          ${avatarHTML(d)}
          <div class="wc-main"><div class="wc-name">${esc(d.name)} <span class="small muted">Lv ${d.level}</span></div>
            <div class="wc-role">صحة ${Math.round((d.hp / d.maxHp) * 100)}% · حظ ${statOf(d, 'L')} · ${dmgOf(d) ? `سلاح ${dmgOf(d)}` : 'بلا سلاح'}</div></div>
          <span class="pill">${icon('send')}</span>
        </div>`).join('')}
      <p class="tiny muted" style="margin-top:6px">السكان المصابون بأقل من 35% صحة لا يستطيعون السفر.</p>`;
    this.openModal('zone', html, { wide: true });
  }

  /* ============================ المهام ============================ */
  openQuests() {
    const render = () => this.questsHTML();
    this.openSheet('quests', 'المهام', render(), render);
  }

  questsHTML() {
    const s = this.g.s;
    return `
      <div class="card" style="background:linear-gradient(180deg,rgba(240,182,74,.09),rgba(240,182,74,.02));border-color:rgba(240,182,74,.25)">
        <div class="row between">
          <div><div class="small gold" style="font-weight:700">${icon('gift')} صناديق الغنائم</div><div class="tiny muted">كل صندوق يحوي 3 جوائز</div></div>
          <button class="btn btn-primary btn-sm" data-act="open-lunchbox" ${s.lunchboxes <= 0 ? 'disabled' : ''}>فتح (${s.lunchboxes})</button>
        </div>
      </div>
      <div class="card-head">${icon('clipboard')}<h3>المهام الحالية</h3></div>
      ${s.objectives.map((q) => `
        <div class="quest">
          <div class="quest-top">
            <span>${icon(q.icon)}</span>
            <span class="quest-text">${q.text}</span>
            <span class="pill tiny num">${fmt(Math.min(q.progress, q.target))}/${fmt(q.target)}</span>
          </div>
          <div class="quest-bar"><i style="width:${Math.min(100, (q.progress / q.target) * 100)}%"></i></div>
          <div class="quest-foot">
            <span>أكمل المهمة لتحصل على الجائزة تلقائيًا</span>
            <span class="rew">${icon('caps')} ${fmt(q.reward.caps)} ${q.reward.lunch ? ' + صندوق' : ''}</span>
          </div>
        </div>`).join('')}
      <div class="card" style="margin-top:8px">
        <div class="card-head">${icon('star')}<h3>إحصاءات القلعة</h3></div>
        <div class="kv"><span>السكان الأحياء</span><b class="num">${alivePop(s)} / ${popCap(s)}</b></div>
        <div class="kv"><span>الغرف المبنية</span><b>${s.rooms.filter((r) => r.built).length}</b></div>
        <div class="kv"><span>الطوابق</span><b>${s.floors}</b></div>
        <div class="kv"><span>الغارات الصدّودة</span><b>${s.stats.raids}</b></div>
        <div class="kv"><span>الحوادث المخمدة</span><b>${s.stats.incidents}</b></div>
        <div class="kv"><span>الرحلات المكتملة</span><b>${s.stats.explored}</b></div>
        <div class="kv"><span>الموارد المجموعة</span><b>${fmt(s.stats.collected)}</b></div>
        <div class="kv"><span>الغارة القادمة بعد</span><b>${fmtTime(Math.max(0, s.timers.raid))}</b></div>
      </div>`;
  }

  /* ============================ الموارد والسعادة ============================ */
  openResource(key) {
    const s = this.g.s;
    const r = rates(s);
    const defMap = { power: { name: 'الطاقة', icon: 'bolt', color: '#f0c34a' }, food: { name: 'الطعام', icon: 'pot', color: '#e08a4a' }, water: { name: 'الماء', icon: 'drop', color: '#54b6e6' } };
    const d = defMap[key];
    const rooms = s.rooms.filter((x) => x.built && ROOMS[x.type].produces === key);
    const html = `
      <h3 style="font-size:15px;display:flex;align-items:center;gap:6px;margin-bottom:8px;color:${d.color}">${icon(d.icon)} ${d.name}</h3>
      <div class="card">
        <div class="kv"><span>المخزون</span><b>${fmt(s.res[key])} / ${resCap(s)}</b></div>
        <div class="kv"><span>الإنتاج</span><b class="green">+${r.prod[key].toFixed(1)} / دقيقة</b></div>
        <div class="kv"><span>الاستهلاك</span><b class="red">-${r.cons[key].toFixed(1)} / دقيقة</b></div>
        <div class="kv"><span>الصافي</span><b class="${r.net[key] >= 0 ? 'green' : 'red'}">${r.net[key] >= 0 ? '+' : ''}${r.net[key].toFixed(1)} / دقيقة</b></div>
      </div>
      <div class="card">
        <div class="card-head">${icon('bed')}<h3>الغرف المنتجة</h3></div>
        ${rooms.length ? rooms.map((x) => {
      const ws = workersOf(s, x);
      const per = ws.length ? roomBatch(s, x) * (60 / cycleFor(x.type, x.level)) : 0;
      return `<div class="kv"><span>${ROOMS[x.type].name} · طابق ${x.floor + 1}</span><b class="${per ? 'gold' : 'red'}">${per.toFixed(1)}/د ${ws.length ? '' : '— معطّلة'}</b></div>`;
    }).join('') : '<p class="small muted">لا توجد غرفة تنتج هذا المورد بعد.</p>'}
      </div>
      <p class="tiny muted" style="line-height:1.7">${key === 'power' ? 'انقطاع الطاقة يبطئ كل الغرف إلى النصف.' : 'عند نفاد هذا المورد تبدأ السعادة والصحة بالانهيار. أضف عمالًا إلى الغرف أو طوّرها.'}</p>
      <div class="row" style="gap:6px;margin-top:8px">
        <button class="btn btn-primary btn-sm" data-act="open-build">${icon('hammer')} بناء غرفة</button>
        <button class="btn btn-ghost btn-sm" data-act="open-dwellers">${icon('people')} تعديل العمال</button>
      </div>`;
    this.openModal('resource', html);
  }

  openHappy() {
    const s = this.g.s;
    const sorted = [...s.dwellers].filter((d) => d.state !== 'dead').sort((a, b) => a.happy - b.happy).slice(0, 5);
    const r = rates(s);
    const shortage = s.res.food <= 0.6 || s.res.water <= 0.6;
    const html = `
      <h3 style="font-size:15px;display:flex;align-items:center;gap:6px;margin-bottom:8px">${icon('smile')} سعادة القلعة</h3>
      <div class="card" style="text-align:center;padding:14px">
        <div style="color:${(s.happiness || 0) > 60 ? 'var(--green)' : (s.happiness || 0) > 40 ? 'var(--amber)' : 'var(--red)'}"><span style="display:inline-block;width:40px;height:40px">${icon((s.happiness || 0) > 72 ? 'smile' : (s.happiness || 0) > 45 ? 'meh' : 'frown')}</span></div>
        <div style="font-family:var(--mono);font-size:26px;font-weight:700;color:${(s.happiness || 0) > 60 ? 'var(--green)' : 'var(--amber)'}">${Math.round(s.happiness || 0)}%</div>
        <div class="small muted">متوسط سعادة السكان</div>
      </div>
      <div class="card">
        <div class="card-head">${icon('info')}<h3>ما يؤثر في السعادة</h3></div>
        <div class="kv"><span>عمل في غرفة</span><b class="green">+18</b></div>
        <div class="kv"><span>غرفة راديو تعمل</span><b class="green">+7 للجميع</b></div>
        <div class="kv"><span>نقص طعام أو ماء</span><b class="red">−26</b></div>
        <div class="kv"><span>حادث داخل الغرفة</span><b class="red">−18</b></div>
        <div class="kv"><span>انقطاع الطاقة</span><b class="red">−10</b></div>
      </div>
      ${shortage ? `<div class="banner" style="position:static;margin-bottom:8px">${icon('pot')}<b>نقص في الموارد!</b><span class="small">السعادة تنهار</span></div>` : ''}
      <div class="card">
        <div class="card-head">${icon('people')}<h3>الأقل سعادة</h3></div>
        ${sorted.length ? sorted.map((d) => `<div class="kv"><span>${esc(d.name)} ${d.state === 'dead' ? '(متوفّى)' : ''}</span><b class="${d.happy < 40 ? 'red' : ''}">${Math.round(d.happy)}%</b></div>`).join('') : '<p class="small muted">لا يوجد سكان.</p>'}
      </div>`;
    this.openModal('happy', html);
  }

  openMeds(kind) {
    const s = this.g.s;
    const hurt = [...s.dwellers].filter((d) => d.state !== 'dead').sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    const isStim = kind === 'stim';
    const html = `
      <h3 style="font-size:15px;display:flex;align-items:center;gap:6px;margin-bottom:3px">${icon(isStim ? 'stim' : 'rad')} ${isStim ? 'الحقن العلاجية' : 'مضاد الإشعاع'}</h3>
      <p class="small muted" style="margin-bottom:8px">${isStim ? 'تعيد 35 نقطة صحة فورًا.' : 'تعيد 20 صحة وترفع السعادة.'} المتوفّر: <b class="gold">${isStim ? s.stims : s.rads}</b></p>
      ${hurt.length ? hurt.map((d) => `
        <div class="worker-chip">
          ${avatarHTML(d)}
          <div class="wc-main"><div class="wc-name">${esc(d.name)}</div><div class="wc-role">صحة <span class="num">${Math.round(d.hp)} / ${d.maxHp}</span></div></div>
          <button class="btn btn-sm" data-act="${isStim ? 'stim' : 'rad'}" data-dw="${d.id}" ${(isStim ? s.stims : s.rads) <= 0 ? 'disabled' : ''}>${icon(isStim ? 'stim' : 'rad')} استخدام</button>
        </div>`).join('') : '<div class="empty-note">لا يوجد سكان</div>'}
      <p class="tiny muted" style="margin-top:8px">تُنتج الحقن في العيادة، ومضاد الإشعاع في المختبر. أرسل عمالًا إليهما لزيادة الإنتاج.</p>`;
    this.openModal('meds', html, { wide: true });
  }

  openCaps() {
    const s = this.g.s;
    const html = `
      <h3 style="font-size:15px;display:flex;align-items:center;gap:6px;margin-bottom:8px">${icon('caps')} الكابسات</h3>
      <div class="card" style="text-align:center;padding:14px">
        <div style="font-family:var(--mono);font-size:30px;font-weight:700;color:var(--amber)">${fmt(s.caps)}</div>
        <div class="small muted">رصيدك الحالي</div>
      </div>
      <div class="card">
        <div class="card-head">${icon('info')}<h3>طرق الحصول عليها</h3></div>
        <div class="kv"><span>المهام المكتملة</span><b>100 – 400</b></div>
        <div class="kv"><span>صدّ الغارات</span><b>+100 وأكثر</b></div>
        <div class="kv"><span>رحلات الاستكشاف</span><b>حسب المنطقة</b></div>
        <div class="kv"><span>صناديق الغنائم</span><b>90 – 320</b></div>
        <div class="kv"><span>بيع العتاد من المخزن</span><b>40 – 160</b></div>
        <div class="kv"><span>هدم غرفة</span><b>استرداد 35%</b></div>
      </div>`;
    this.openModal('caps', html);
  }

  /* ============================ السجل ============================ */
  openLog() {
    const s = this.g.s;
    const render = () => `
      <div class="log-list">
        ${s.log.length ? s.log.map((l) => `
          <div class="log-item ${l.tone}">
            ${icon(l.icon)}
            <span class="lt">${esc(l.text)}</span>
            <span class="lk">${fmtTime(l.t)}</span>
          </div>`).join('') : '<div class="empty-note">لا أحداث بعد</div>'}
      </div>`;
    this.openSheet('log', 'سجل الأحداث', render(), render);
  }

  /* ============================ الإعدادات ============================ */
  openSettings() {
    const s = this.g.s;
    const render = () => `
      <div class="card">
        <div class="card-head">${icon('gear')}<h3>الإعدادات</h3></div>
        <div class="row between" style="padding:6px 0">
          <span class="small">المؤثرات الصوتية</span>
          <button class="btn btn-sm ${s.settings.sound ? '' : 'btn-ghost'}" data-act="toggle-sound">${icon(s.settings.sound ? 'sound' : 'mute')} ${s.settings.sound ? 'مفعّلة' : 'مكتومة'}</button>
        </div>
        <div class="row between" style="padding:6px 0;border-top:1px solid var(--line)">
          <span class="small">التحصيل التلقائي<em class="tiny muted" style="display:block;font-style:normal">يجمع الإنتاج فور جهوزه</em></span>
          <button class="btn btn-sm ${s.settings.autoCollect ? '' : 'btn-ghost'}" data-act="toggle-auto">${icon(s.settings.autoCollect ? 'check' : 'hand')} ${s.settings.autoCollect ? 'مفعّل' : 'يدوي'}</button>
        </div>
        <div class="row between" style="padding:6px 0;border-top:1px solid var(--line)">
          <span class="small">الاهتزاز</span>
          <button class="btn btn-sm ${s.settings.haptics !== false ? '' : 'btn-ghost'}" data-act="toggle-haptics">${icon(s.settings.haptics !== false ? 'check' : 'mute')} ${s.settings.haptics !== false ? 'مفعّل' : 'مغلق'}</button>
        </div>
        <div class="row between" style="padding:6px 0;border-top:1px solid var(--line)">
          <span class="small">الأجواء الصوتية<em class="tiny muted" style="display:block;font-style:normal">درون هادئ في الخلفية</em></span>
          <button class="btn btn-sm ${s.settings.ambient !== false ? '' : 'btn-ghost'}" data-act="toggle-ambient">${icon(s.settings.ambient !== false ? 'check' : 'mute')} ${s.settings.ambient !== false ? 'مفعّلة' : 'مغلقة'}</button>
        </div>
        <div class="row between" style="padding:6px 0;border-top:1px solid var(--line)">
          <span class="small">حجم الخط</span>
          <button class="btn btn-sm" data-act="text-size">${icon('list')} ${s.settings.textSize === 'lg' ? 'كبير' : s.settings.textSize === 'xl' ? 'كبير جدًا' : 'عادي'}</button>
        </div>
        <div class="row between" style="padding:6px 0;border-top:1px solid var(--line)">
          <span class="small">الحركات والتأثيرات<em class="tiny muted" style="display:block;font-style:normal">أوقفها لتوفير البطارية</em></span>
          <button class="btn btn-sm ${s.settings.motion !== false ? '' : 'btn-ghost'}" data-act="toggle-motion">${icon(s.settings.motion !== false ? 'check' : 'mute')} ${s.settings.motion !== false ? 'مفعّلة' : 'محدودة'}</button>
        </div>
        <div class="kv"><span>حجم المأوى</span><b>${arCount(s.floors, 'طابق واحد', 'طابقان', 'طوابق', 'طابقًا')} · ${arCount(s.rooms.filter((r) => r.built).length, 'غرفة واحدة', 'غرفتان', 'غرف', 'غرفة')}</b></div>
        <div class="kv"><span>وقت اللعب</span><b>${fmtTime(s.t)}</b></div>
        <div class="kv"><span>آخر حفظ</span><b>${(() => { const dt = new Date(s.lastSave || Date.now()); const h24 = dt.getHours(); const h12 = h24 % 12 || 12; return `<span class="num">${h12}:${String(dt.getMinutes()).padStart(2, '0')}</span> ${h24 < 12 ? 'ص' : 'م'}`; })()}</b></div>
      </div>
      <div class="card">
        <div class="card-head">${icon('refresh')}<h3>الحفظ</h3></div>
        <p class="small muted" style="line-height:1.6;margin-bottom:8px">تُحفظ اللعبة تلقائيًا كل بضع ثوانٍ في متصفحك، ويُحسب تقدّم الموارد أثناء غيابك (حتى 6 ساعات).</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <button class="btn btn-sm" data-act="save-now">${icon('check')} حفظ الآن</button>
          <button class="btn btn-sm" data-act="replay-tut">${icon('info')} الشرح</button>
          <button class="btn btn-sm" data-act="replay-intro">${icon('play')} المقدمة</button>
          <button class="btn btn-danger btn-sm" data-act="reset">${icon('trash')} مأوى جديد</button>
        </div>
      </div>
      <div class="card">
        <div class="card-head">${icon('star')}<h3>السجل والتطبيق</h3></div>
        <button class="btn btn-block btn-sm" data-act="open-records" style="margin-bottom:6px">${icon('clipboard')} سجل القلعة والإنجازات (${this.g.achList ? this.g.achList().filter((a) => a.done).length : 0}/${ACHIEVEMENTS.length})</button>
        <button class="btn btn-block btn-sm btn-ghost" data-act="install-app">${icon('play')} تثبيت اللعبة على الجهاز</button>
      </div>
      <div class="card">
        <div class="card-head">${icon('crest')}<h3>عن اللعبة</h3></div>
        <p class="small muted" style="line-height:1.7">القلعة — لعبة إدارة مأوى بعد النهاية. ابنِ غرفك، ووظّف سكانك حسب صفاتهم، واجه الحرائق والغزاة، وأرسل مستكشفيك إلى الأنقاض.</p>
        <p class="tiny muted" style="margin-top:6px;line-height:1.7">تصميم وتطوير: AL QALAA Studio · الإصدار 1.0 · يعمل بدون إنترنت بعد التحميل.</p>
      </div>`;
    this.openSheet('settings', 'خيارات', render(), render);
  }

  /* ============================ التفضيلات ============================ */
  shake(strength = 1) {
    if ((this.g.s.settings || {}).motion === false) return;
    const el = document.querySelector('.device');
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.style.setProperty('--shake', String(strength));
    el.classList.add('shake');
    clearTimeout(this._shakeT);
    this._shakeT = setTimeout(() => el.classList.remove('shake'), 460);
  }

  applyPrefs() {
    const st = this.g.s.settings || {};
    document.documentElement.dataset.text = st.textSize || 'md';
    document.documentElement.dataset.motion = st.motion === false ? 'low' : 'full';
  }

  /* ============================ الأحداث ============================ */
  handleEvents() {
    const s = this.g.s;
    for (const e of this.g.drain()) {
      switch (e.type) {
        case 'collect': {
          audio.play('collect');
          if (e.out && e.out.extra && e.out.extra.caps) this.r.burstAt(e.roomId);
          this.r.floatAt(e.roomId, e.label, 'good');
          if (e.out && e.out.capped) this.toast('المخزون ممتلئ — طوّر المستودع', '', 'crate');
          if (s.tutorial === 1) this.advanceTutorial(2);
          break;
        }
        case 'ready': audio.play('ready'); break;
        case 'event': audio.play('alert'); this.haptic(25); break;
        case 'eventDone': this.refreshModals(); break;
        case 'ach': {
          const a = ACHIEVEMENTS.find((x) => x.id === e.id);
          audio.play('levelup');
          this.toast(`إنجاز جديد: ${a ? a.name : ''}`, 'good', 'star', 3200);
          break;
        }
        case 'buildStart': audio.play('build'); this.toast('بدأ البناء… سيستغرق وقتًا', '', 'hammer'); break;
        case 'built': {
          audio.play('upgrade');
          const room = getRoom(s, e.roomId);
          this.toast(`اكتمل ${room ? ROOMS[room.type].name : 'البناء'} في الطابق ${room ? room.floor + 1 : ''}`, 'good', 'check');
          if (s.tutorial === 2) this.advanceTutorial(3);
          break;
        }
        case 'upgraded': audio.play('upgrade'); this.r.floatAt(e.roomId, 'مستوى أعلى!', 'amber'); this.toast('تمت ترقية الغرفة', 'good', 'upgrade'); break;
        case 'demolished': audio.play('build'); break;
        case 'floor': audio.play('build'); this.toast('تم حفر طابق جديد', 'good', 'crate'); this.r.scrollToFloor(s.floors - 1); break;
        case 'rushOk': audio.play('claim'); this.r.pulseRoom(e.roomId); this.toast('نجح التسريع!', 'good', 'bolt', 1800); break;
        case 'rushFail': audio.play('fire'); this.r.pulseRoom(e.roomId); this.shake(1.2); this.toast('فشل التسريع — اندلع حريق!', 'bad', 'flame'); break;
        case 'incident': {
          audio.play('alarm');
          this.haptic(60);
          this.r.pulseRoom(e.roomId);
          this.shake(1);
          const room = getRoom(s, e.roomId);
          const def = INCIDENTS_LABEL[e.kind] || 'حادث';
          this.toast(`${def} في ${room ? ROOMS[room.type].short : ''}!`, 'bad', e.kind === 'fire' ? 'flame' : e.kind === 'roach' ? 'bug' : 'rad', 3200);
          break;
        }
        case 'resolved': audio.play('claim'); this.toast('تم إخماد الحادث', 'good', 'check'); break;
        case 'raidStart':
          audio.play('raid');
          this.shake(1.4);
          this.haptic([30, 60, 30]);
          this.openRaid();
          break;
        case 'raidWin':
          audio.play('win');
          if (this.modalOpen && this.modalOpen.kind === 'raid') this.closeModal();
          this.openModal('raidResult', `
            <div class="center" style="padding:6px 0">
              <div style="font-size:40px;color:var(--green)">${icon('shield')}</div>
              <h2 style="font-size:18px;font-weight:800;color:#a7e6bb">صُدّت الغارة!</h2>
              <p class="small muted" style="margin-top:4px">صمد سكانك أمام الغزاة</p>
              <div class="pill amber" style="margin-top:10px;font-size:13px;padding:6px 12px">${icon('caps')} +${fmt(e.reward)} كابس</div>
              ${e.lunch ? `<div class="pill good" style="margin-top:6px;padding:5px 10px">${icon('gift')} صندوق غنائم!</div>` : ''}
              <button class="btn btn-primary btn-block" style="margin-top:14px" data-act="close-modal">متابعة</button>
            </div>`);
          break;
        case 'raidLose':
          audio.play('lose');
          if (this.modalOpen && this.modalOpen.kind === 'raid') this.closeModal();
          this.openModal('raidResult', `
            <div class="center" style="padding:6px 0">
              <div style="font-size:40px;color:var(--red)">${icon('skull')}</div>
              <h2 style="font-size:18px;font-weight:800;color:#ffb59f">اخترقوا الخزنة</h2>
              <p class="small muted" style="margin-top:4px">سرق الغزاة ${fmt(e.stolen)} كابس قبل أن ينسحبوا</p>
              <p class="tiny muted" style="margin-top:8px">جهّز سكانك بأسلحة أقوى، وأبقِ بعضهم داخل القلعة.</p>
              <button class="btn btn-primary btn-block" style="margin-top:14px" data-act="close-modal">متابعة</button>
            </div>`);
          break;
        case 'death':
          audio.play('death');
          this.haptic(80);
          this.toast('فقدنا أحد السكان…', 'bad', 'skull', 3400);
          break;
        case 'levelup': audio.play('levelup'); {
          const d = getDweller(s, e.dwellerId);
          if (d) this.toast(`${d.name} وصل للمستوى ${e.level}`, 'good', 'star');
          break;
        }
        case 'questDone':
          audio.play('claim');
          this.toast(`مهمة مكتملة +${fmt(e.quest.reward.caps)} كابس`, 'good', 'check', 3200);
          break;
        case 'exploreReturn':
          audio.play(e.result.dead ? 'death' : 'win');
          this.showExploreResult(e.result);
          break;
        case 'recruit': {
          const nd = getDweller(s, e.dwellerId);
          if (nd) {
            audio.play('claim');
            this.toast(e.lone ? `${nd.name} أشعل أضواء القلعة` : `وافد جديد: ${nd.name}`, 'good', 'people', 3200);
          }
          break;
        }
        case 'sent':
          audio.play('send');
          this.toast('انطلق المستكشف إلى الخارج', '', 'compass');
          if (s.tutorial === 4) this.advanceTutorial(5);
          break;
        case 'capped': this.toast('المخزون ممتلئ — الموارد تُهدر', '', 'crate'); break;
        case 'assign':
          if (s.tutorial === 3) this.advanceTutorial(4);
          break;
        case 'heal': audio.play('collect'); this.toast('تم العلاج', 'good', 'stim', 1500); this.refreshModals(); break;
        case 'revived': audio.play('levelup'); this.toast('عاد الساكن للحياة', 'good', 'heart'); this.refreshModals(); break;
        case 'train': audio.play('levelup'); break;
        case 'equip': this.refreshModals(); break;
        case 'shot': audio.play('shoot'); this.updateRaid(); break;
        case 'lunchbox': audio.play('claim'); break;
        case 'explorerLog': this.refreshSheet(); break;
        default: break;
      }
    }
  }

  refreshModals() {
    if (this.modalOpen && this.modalOpen.refresh) this.modalOpen.refresh();
    this.refreshSheet();
  }

  /* ============================ الغارة ============================ */
  openRaid() {
    const s = this.g.s;
    if (!s.raid) return;
    const defenders = s.raid.defenders.map((id) => getDweller(s, id)).filter(Boolean);
    const html = `
      <div class="raid-head">
        <div class="skull">${icon('skull')}</div>
        <h2>غارة على القلعة!</h2>
        <p>غزاة يقتحمون البوابة — اضغط لإطلاق النار ودافع حتى النهاية</p>
      </div>
      <div class="raid-hp"><i id="raidHpBar" style="width:${(s.raid.hp / s.raid.maxHp) * 100}%"></i><span class="num" id="raidHpTxt">${Math.ceil(s.raid.hp)} / ${Math.ceil(s.raid.maxHp)}</span></div>
      <div style="margin:10px 0 6px" class="tiny muted">المدافعون</div>
      ${defenders.map((d) => `
        <div class="defender">
          ${dwellerSVG(d)}
          <div class="d-main">
            <div class="row between">
              <span class="d-name">${esc(d.name)} <span class="muted">${dmgOf(d) ? `· ضرر ${dmgOf(d)}` : ''}</span></span>
              <span class="d-hp num" data-hp="${d.id}">${Math.round(d.hp)} / ${d.maxHp}</span>
            </div>
            <div class="bar hp ${d.hp / d.maxHp < 0.4 ? 'low' : ''}"><i data-def="${d.id}" style="width:${(d.hp / d.maxHp) * 100}%"></i></div>
          </div>
        </div>`).join('')}
      <div class="raid-log" id="raidLog">${(s.raid.log || []).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <button class="raid-fire" type="button" data-act="raid-fire">${icon('gun')} أطلق النار!</button>
      <p class="tiny muted center" style="margin-top:7px">المدافعون يطلقون النار تلقائيًا. الضغط يزيد الضرر.</p>`;
    this.openModal('raid', html, { wide: true });
    this.updateRaid();
  }

  updateRaid() {
    const s = this.g.s;
    if (!s.raid) { if (this.modalOpen && this.modalOpen.kind === 'raid') this.closeModal(); return; }
    if (!this.modalOpen || this.modalOpen.kind !== 'raid') return;
    const bar = document.getElementById('raidHpBar');
    if (!bar) return;
    bar.style.width = `${Math.max(0, (s.raid.hp / s.raid.maxHp) * 100)}%`;
    document.getElementById('raidHpTxt').textContent = `${Math.max(0, Math.ceil(s.raid.hp))} / ${Math.ceil(s.raid.maxHp)}`;
    s.raid.defenders.forEach((id) => {
      const d = getDweller(s, id);
      const el = document.querySelector(`[data-def="${id}"]`);
      if (el && d) {
        el.style.width = `${Math.max(0, (d.hp / d.maxHp) * 100)}%`;
        el.parentElement.classList.toggle('low', d.hp / d.maxHp < 0.4);
      }
      const hp = document.querySelector(`[data-hp="${id}"]`);
      if (hp && d) hp.textContent = `${Math.round(d.hp)} / ${d.maxHp}`;
    });
    const log = document.getElementById('raidLog');
    if (log) log.innerHTML = (s.raid.log || []).slice(0, 3).map((l) => `<div>${esc(l)}</div>`).join('');
  }

  /* ============================ نتائج الاستكشاف ============================ */
  showExploreResult(res) {
    const s = this.g.s;
    this.openModal('expResult', `
      <div class="center" style="padding:4px 0 2px">
        <div style="font-size:38px;color:${res.dead ? 'var(--red)' : 'var(--green)'}">${icon(res.dead ? 'skull' : 'compass')}</div>
        <h2 style="font-size:16px;font-weight:800;margin-top:2px">${res.dead ? 'لم يعد المستكشف' : 'عاد المستكشف'}</h2>
        <p class="small muted" style="margin-top:2px">${esc(res.dweller)} · ${res.zone}</p>
      </div>
      <div class="lunch-grid" style="grid-template-columns:repeat(2,1fr)">
        <div class="loot-card reveal">
          <span class="l-ico">${icon('caps')}</span>
          <b>${fmt(res.caps)} كابس</b>
          <span class="small">غنائم الرحلة</span>
        </div>
        <div class="loot-card reveal" style="animation-delay:.08s">
          <span class="l-ico">${icon(res.item ? 'gun' : 'star')}</span>
          <b>${res.item ? res.item.name : `${res.xp} خبرة`}</b>
          <span class="small">${res.item ? RARITY_LABEL[res.item.tier] : 'خبرة مكتسبة'}</span>
        </div>
        ${res.stims ? `<div class="loot-card"><span class="l-ico">${icon('stim')}</span><b>${res.stims} حقنة</b><span class="small">إمدادات</span></div>` : ''}
        ${res.rads ? `<div class="loot-card"><span class="l-ico">${icon('rad')}</span><b>${res.rads} مضاد</b><span class="small">إمدادات</span></div>` : ''}
      </div>
      ${res.hurt ? `<div class="banner" style="position:static;margin-bottom:8px">${icon('heart')}<b>أصيب المستكشف</b><span class="small">−${res.hurt} صحة</span></div>` : ''}
      ${res.dead ? '<p class="small muted center" style="line-height:1.7">يمكنك إحياءه من قائمة السكان مقابل كابسات.</p>' : ''}
      <button class="btn btn-primary btn-block" data-act="close-modal">تمام</button>`);
  }

  /* ============================ الصندوق ============================ */
  openLunchbox() {
    const s = this.g.s;
    if (s.lunchboxes <= 0) return;
    const res = this.g.openLunchbox();
    if (!res.ok) return;
    audio.play('open');
    const html = `
      <div class="center">
        <div style="font-size:34px;color:var(--amber)">${icon('gift')}</div>
        <h2 style="font-size:17px;font-weight:800;margin-top:2px">صندوق غنائم</h2>
        <p class="small muted">ثلاث جوائز من أنقاض العالم القديم</p>
      </div>
      <div class="lunch-grid">
        ${res.got.map((g, i) => `
          <div class="loot-card reveal" style="animation-delay:${i * 0.12}s">
            <span class="l-ico">${icon(g.icon)}</span>
            <b>${g.label}</b>
            <span class="small">${g.kind === 'dweller' ? 'وافد جديد' : g.kind === 'item' ? (g.item.kind === 'weapon' ? `ضرر ${g.item.dmg}` : Object.entries(g.item.stats).map(([k, v]) => `+${v} ${SPECIAL_MAP[k].name}`).join('·')) : 'جائزة'}</span>
          </div>`).join('')}
      </div>
      <button class="btn btn-primary btn-block" data-act="close-modal">استلام</button>`;
    this.openModal('lunchbox', html, { wide: true });
  }

  /* ============================ تقرير الغياب ============================ */
  showOfflineReport(rep) {
    const results = this.g.takeExpResults ? this.g.takeExpResults() : [];
    const retCaps = results.reduce((a, r) => a + (r.caps || 0), 0);
    const lost = results.filter((r) => r.dead).length;
    if (retCaps) rep = { ...rep, caps: (rep.caps || 0) + retCaps };
    const h = Math.floor(rep.seconds / 3600);
    const m = Math.floor((rep.seconds % 3600) / 60);
    const list = [
      ['caps', rep.caps, 'كابس'],
      ['bolt', Math.round(rep.power), 'طاقة'],
      ['pot', Math.round(rep.food), 'طعام'],
      ['drop', Math.round(rep.water), 'ماء'],
      ['stim', rep.stims, 'حقن'],
      ['rad', rep.rads, 'مضاد إشعاع'],
      ['gun', rep.items, 'عتاد'],
    ].filter((x) => x[1] > 0);
    const html = `
      <div class="center">
        <div style="font-size:32px;color:var(--amber)">${icon('clock')}</div>
        <h2 style="font-size:17px;font-weight:800;margin-top:2px">أثناء غيابك</h2>
        <p class="small muted">${h ? `${h} ساعة و` : ''}${m} دقيقة من العمل في القلعة</p>
      </div>
      <div class="card" style="margin-top:10px">
        ${list.length ? list.map(([ico, v, l]) => `<div class="kv">${icon(ico)}<span style="flex:1;margin-inline-start:6px">${l}</span><b class="green">+${fmt(v)}</b></div>`).join('') : '<p class="small muted center">لم يُجمع شيء — الغرف تحتاج عمالًا.</p>'}
        ${rep.levels ? `<div class="kv">${icon('star')}<span style="flex:1;margin-inline-start:6px">مستويات مكتسبة</span><b class="green">+${rep.levels}</b></div>` : ''}
        ${rep.returned ? `<div class="kv">${icon('compass')}<span style="flex:1;margin-inline-start:6px">مستكشفون عادوا</span><b>${rep.returned}${lost ? ` <span class="red">(${lost} فُقد)</span>` : ''}</b></div>` : ''}
      </div>
      <p class="tiny muted center">أقصى فترة تُحسب أثناء الغياب: 6 ساعات.</p>
      <button class="btn btn-primary btn-block" data-act="close-modal" style="margin-top:8px">متابعة</button>`;
    this.openModal('offline', html);
  }

  /* ============================ الشرح ============================ */
  tutorial() {
    const s = this.g.s;
    const step = s.tutorial || 0;
    if (step >= 5) { this.hideTutorial(); return; }
    const steps = [
      {
        title: 'مرحبًا بك في القلعة',
        text: 'أنت الآن قائد المأوى الأخير. مواردك محدودة، والبشرية تعتمد عليك. لنبدأ بجولة سريعة.',
        target: null,
      },
      {
        title: 'اجمع الموارد',
        text: 'الغرف تنتج تلقائيًا. عندما يظهر رمز المورد فوق الغرفة، اضغط عليه لجمع الإنتاج. زر «جمع الكل» يوفّر وقتك.',
        target: '.vault',
      },
      {
        title: 'ابنِ وطوّر',
        text: 'اضغط «البناء» في الأسفل، ثم اختر فتحة فارغة. ابدأ بمولّد طاقة أو مطبخ إضافي.',
        target: '[data-nav="build"]',
      },
      {
        title: 'وظّف السكان',
        text: 'افتح قائمة السكان واضغط على أي ساكن لتغيير مهمته. ضع القوة في المولّد، والرشاقة في المطبخ، والإدراك في المياه.',
        target: '[data-nav="dwellers"]',
      },
      {
        title: 'استكشف الخارج',
        text: 'أرسل مستكشفًا إلى الأنقاض لجمع الكابسات والعتاد. الرحلات تستمر أثناء غيابك.',
        target: '[data-nav="explore"]',
      },
    ];
    const cur = steps[Math.min(step, steps.length - 1)];
    this.hideTutorial();
    document.querySelectorAll('.tut-highlight').forEach((e) => e.classList.remove('tut-highlight'));
    const target = cur.target ? document.querySelector(cur.target) : null;
    if (target) target.classList.add('tut-highlight');
    this.refs.tutLayer.hidden = false;
    const card = this.refs.tutCard;
    card.innerHTML = `
      <div class="tut-step">الجولة التعريفية · ${step}/${steps.length - 1}</div>
      <div class="tut-title">${cur.title}</div>
      <div class="tut-text">${cur.text}</div>
      <div class="tut-foot">
        <span class="tut-dots">${steps.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('')}</span>
        <button class="btn btn-ghost btn-sm" data-act="tut-skip">تخطّي</button>
        <button class="btn btn-primary btn-sm" data-act="tut-next">${step === 0 ? 'ابدأ' : 'التالي'}</button>
      </div>`;
    this.tutorialEl = target;
  }

  hideTutorial() {
    this.refs.tutLayer.hidden = true;
    document.querySelectorAll('.tut-highlight').forEach((e) => e.classList.remove('tut-highlight'));
  }

  advanceTutorial(to) {
    const s = this.g.s;
    if (s.tutorial >= 5) return;
    if (to && to > s.tutorial) s.tutorial = to;
    else s.tutorial = (s.tutorial || 0) + 1;
    if (s.tutorial > 5) s.tutorial = 5;
    if (s.tutorial >= 5) { this.hideTutorial(); this.toast('أنت جاهز — القلعة بين يديك', 'good', 'crest', 3200); }
    else this.tutorial();
    this.onSave();
  }

  /* ============================ أحداث UI العامة ============================ */
  onClick(e) {
    const navBtn = e.target.closest('.nav [data-nav]');
    if (navBtn) return;

    // الغرفة
    const roomEl = e.target.closest('.room[data-room]');
    if (roomEl) {
      const actEl = e.target.closest('[data-act]');
      if (actEl) { this.action(actEl.dataset.act, actEl); return; }
      const roomId = roomEl.dataset.room;
      if (e.target.closest('.room-incident')) { this.assist(roomId); return; }
      audio.play('tap');
      this.openRoom(roomId);
      return;
    }
    const slotEl = e.target.closest('[data-act]');
    if (!slotEl) return;
    const act = slotEl.dataset.act;
    if (act === 'build-slot') {
      audio.play('tap');
      this.openBuildPicker(Number(slotEl.dataset.floor), Number(slotEl.dataset.slot));
      return;
    }
    this.action(act, slotEl);
  }

  action(act, el) {
    const g = this.g;
    const s = g.s;
    const d = el.dataset;
    switch (act) {
      case 'build':
        this.buildRoom(d.type);
        break;
      case 'explore':
        this.closeModal();
        this.openExplore();
        break;
      case 'choose-build':
        if (!this.buildSlot) { this.toast('اختر فتحة فارغة أولًا', '', 'info'); this.navAction('build'); break; }
        this.buildRoom(d.type);
        break;
      case 'add-floor': {
        const cost = 260 + (s.floors - 2) * 160;
        this.confirmModal('حفر طابق جديد', `سيضيف الطابق ${s.floors + 1} بمساحة ثلاث غرف مقابل <b class="gold">${fmt(cost)}</b> كابس.`, 'ابدأ الحفر', () => {
          const r = g.buildFloor();
          if (!r.ok) this.toast(r.msg || 'تعذّر', 'bad');
          else {
            audio.play('build');
            this.closeModal();
            this.setBuildMode(true);
            this.openBuildPicker(s.floors - 1, 0);
            setTimeout(() => this.r.scrollToFloor(s.floors - 1), 120);
          }
        });
        break;
      }
      case 'rush-build': {
        const r = g.rushBuild(el.dataset.room);
        if (!r.ok) this.toast(r.msg || 'تعذّر', 'bad');
        else { this.toast(`تسريع مقابل ${fmt(r.cost)} كابس`, 'good', 'bolt'); audio.play('claim'); }
        break;
      }
      case 'room-info': audio.play('tap'); this.openRoom(el.dataset.room); break;
      case 'collect': {
        const o = g.collect(el.dataset.room);
        if (!o) audio.play('error');
        break;
      }
      case 'rush-room': {
        const res = g.rush(el.dataset.room);
        if (res.msg) this.toast(res.msg, 'bad', 'info');
        this.refreshSheet();
        break;
      }
      case 'upgrade': {
        const res = g.upgradeRoom(el.dataset.room);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { audio.play('upgrade'); this.toast('بدأ التطوير…', 'good', 'upgrade'); }
        this.refreshSheet();
        break;
      }
      case 'demolish': {
        const room = getRoom(s, el.dataset.room);
        if (!room) break;
        this.confirmModal('هدم الغرفة', `سيُهدم ${ROOMS[room.type].name} وتُسترد بعض الكابسات. سيُعفى العمال.`, 'هدم', () => {
          g.demolish(room.id);
          this.closeModal();
          this.closeSheet();
        }, true);
        break;
      }
      case 'train': {
        const room = s.rooms.find((r) => r.id === d.room);
        if (room) { room.train = d.stat; audio.play('tap'); this.refreshSheet(); }
        break;
      }
      case 'auto-worker': {
        const room = getRoom(s, d.room);
        if (!room) break;
        const def = ROOMS[room.type];
        const cands = s.dwellers.filter((x) => x.state === 'idle' || (x.state === 'working' && x.room !== room.id));
        cands.sort((a, b) => statOf(b, def.stat) - statOf(a, def.stat));
        const best = cands[0];
        if (!best) { this.toast('لا يوجد ساكن متاح', 'bad'); break; }
        const res = g.assign(best.id, room.id);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { audio.play('claim'); this.toast(`${best.name} انضم إلى ${def.name}`, 'good', 'people', 1900); this.refreshSheet(); }
        break;
      }
      case 'event-pick': {
        const idx = Number(d.i);
        const res = g.resolveEvent(idx);
        if (!res.ok) { this.toast(res.msg || 'تعذّر', 'bad'); this.refreshEvent(); break; }
        audio.play('claim');
        this.modalOpen = null;
        this.modalLayer.hidden = true;
        document.getElementById('modalBody').innerHTML = '';
        g.eventVisible = false;
        this.toast(res.msg || 'تم اتخاذ القرار', 'good', 'check', 3000);
        break;
      }
      case 'open-records': this.openRecords(); break;
      case 'replay-intro': this.closeSheet(); setTimeout(() => this.showIntro(() => this.advanceTutorial(this.g.s.tutorial)), 200); break;
      case 'text-size': {
        const order = ['md', 'lg', 'xl'];
        const cur = order.indexOf(s.settings.textSize || 'md');
        s.settings.textSize = order[(cur + 1) % order.length];
        this.applyPrefs();
        this.toast(`حجم الخط: ${s.settings.textSize === 'md' ? 'عادي' : s.settings.textSize === 'lg' ? 'كبير' : 'كبير جدًا'}`, '', 'list');
        this.refreshSheet();
        break;
      }
      case 'toggle-ambient': {
        s.settings.ambient = s.settings.ambient === false;
        audio.setAmbient(s.settings.ambient && s.settings.sound !== false);
        this.toast(s.settings.ambient ? 'الأجواء الصوتية مفعّلة' : 'الأجواء الصوتية مغلقة', '', 'sound');
        this.refreshSheet();
        break;
      }
      case 'toggle-motion': {
        s.settings.motion = !s.settings.motion;
        this.applyPrefs();
        this.toast(s.settings.motion ? 'الحركة مفعّلة' : 'تم تقليل الحركة', '', 'sparkles');
        this.refreshSheet();
        break;
      }
      case 'install-app': {
        if (this.installPrompt) {
          this.installPrompt.prompt();
          this.installPrompt.userChoice.finally(() => { this.installPrompt = null; this.refreshSheet(); });
        } else {
          this.toast('افتح قائمة المتصفح واختر «تثبيت التطبيق»', '', 'info');
        }
        break;
      }
      case 'auto-assign-all': {
        let n = 0;
        s.dwellers.filter((x) => x.state === 'idle' || x.state === 'hurt').forEach((dw) => {
          const room = bestRoomFor(s, dw);
          if (room && g.assign(dw.id, room.id).ok) n += 1;
        });
        if (!n) this.toast('لا توجد غرفة مناسبة الآن', 'bad');
        else { audio.play('claim'); this.toast(`وُظّف ${arCount(n, 'ساكن واحد', 'ساكنان', 'سكان', 'ساكنًا')}`, 'good', 'check'); }
        this.refreshModals();
        break;
      }
      case 'go-incident': {
        const room = s.rooms.find((x) => x.incident);
        this.closeSheet();
        if (room) { this.r.scrollToFloor(room.floor - 1); setTimeout(() => this.openRoom(room.id), 320); }
        break;
      }
      case 'auto-assign': {
        const dw = getDweller(s, d.dw);
        if (!dw) break;
        const room = bestRoomFor(s, dw);
        if (!room) { this.toast('لا توجد غرفة مناسبة', 'bad'); break; }
        const res = g.assign(dw.id, room.id);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { audio.play('claim'); this.toast(`${dw.name} → ${ROOMS[room.type].name}`, 'good', 'check', 1700); this.refreshModals(); }
        break;
      }
      case 'assist-room': this.assist(d.room); this.refreshSheet(); break;
      case 'floor-prev': this.r.scrollByFloor(-1); break;
      case 'floor-next': this.r.scrollByFloor(1); break;
      case 'unassign': g.unassign(d.dw); audio.play('tap'); this.refreshModals(); break;
      case 'add-worker': this.openWorkerPicker(d.room); break;
      case 'assign-room': {
        const r = s.rooms.find((x) => x.id === d.room);
        if (r && r.workers.length >= workersFor(r.level) && getDweller(s, d.dw).room !== r.id) { this.toast('الغرفة ممتلئة', 'bad'); break; }
        const res = g.assign(d.dw, d.room);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { audio.play('claim'); this.toast('تم التعيين', 'good', 'check', 1400); this.closeModal(); this.refreshSheet(); }
        break;
      }
      case 'assign-pick': this.openAssignPicker(d.dw); break;
      case 'send-pick': this.openSendPicker(d.dw); break;
      case 'send': {
        const res = g.sendExplorer(d.dw, d.zone);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { this.closeModal(); audio.play('send'); this.refreshSheet(); }
        break;
      }
      case 'zone': audio.play('tap'); this.openZonePicker(d.zone); break;
      case 'pick-explorer': this.openZonePicker('edge'); break;
      case 'dweller': audio.play('tap'); this.openDweller(d.dw); break;
      case 'stim': case 'rad': {
        const res = act === 'stim' ? g.useStim(d.dw) : g.useRad(d.dw);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { audio.play('collect'); this.refreshModals(); }
        break;
      }
      case 'revive': {
        const res = g.revive(d.dw);
        if (!res.ok) this.toast(res.msg || 'تعذّر', 'bad');
        else { audio.play('levelup'); this.refreshModals(); }
        break;
      }
      case 'equip-slot': this.openEquipPicker(d.dw, d.slot); break;
      case 'equip': {
        const res = g.equip(d.dw, d.item);
        if (!res.ok) this.toast('تعذّر التجهيز', 'bad');
        else { audio.play('claim'); this.refreshModals(); }
        break;
      }
      case 'unequip': g.unequip(d.dw, d.slot); audio.play('tap'); this.refreshModals(); break;
      case 'sell': {
        const idx = s.items.findIndex((i) => i.uid === d.item);
        if (idx < 0) break;
        const it = s.items[idx];
        s.caps += 40 * it.tier;
        s.items.splice(idx, 1);
        audio.play('claim');
        this.toast(`بيع ${it.name} مقابل ${40 * it.tier} كابس`, 'good', 'caps', 1800);
        this.refreshModals();
        break;
      }
      case 'open-items': this.openItems(); break;
      case 'filter': this.dwellerFilter = d.filter; audio.play('tap'); this.refreshSheet(); break;
      case 'open-lunchbox': this.openLunchbox(); this.refreshSheet(); break;
      case 'open-build': this.closeModal(); this.openBuildList(); this.setBuildMode(true); break;
      case 'open-dwellers': this.closeModal(); this.openDwellersSheet(); break;
      case 'raid-fire': {
        const res = g.raidFire();
        if (res.ok) audio.play('shoot');
        this.updateRaid();
        break;
      }
      case 'raid-open': this.openRaid(); break;
      case 'close-modal': this.closeModal(); break;
      case 'close-sheet': this.closeSheet(); break;
      case 'toggle-sound': {
        s.settings.sound = !s.settings.sound;
        audio.setMuted(!s.settings.sound);
        if (s.settings.sound) audio.play('tap');
        this.refreshSheet();
        this.onSave();
        break;
      }
      case 'toggle-auto': {
        s.settings.autoCollect = !s.settings.autoCollect;
        this.toast(s.settings.autoCollect ? 'التحصيل التلقائي مفعّل' : 'التحصيل اليدوي', 'good', s.settings.autoCollect ? 'check' : 'hand', 1700);
        this.refreshSheet();
        this.onSave();
        break;
      }
      case 'toggle-haptics': {
        s.settings.haptics = s.settings.haptics === false;
        this.haptic(18);
        this.refreshSheet();
        this.onSave();
        break;
      }
      case 'save-now': this.onSave(); this.toast('تم الحفظ', 'good', 'check', 1500); break;
      case 'reset':
        this.confirmModal('مأوى جديد', 'سيُحذف المأوى الحالي وكل تقدّمك نهائيًا. هل أنت متأكد؟', 'حذف وبدء جديد', () => this.onReset(), true);
        break;
      case 'tut-next': this.advanceTutorial(); break;
      case 'replay-tut':
        s.tutorial = 0;
        this.closeSheet();
        this.closeModal();
        this.tutorial();
        break;
      case 'tut-skip': {
        s.tutorial = 5;
        this.hideTutorial();
        this.onSave();
        break;
      }
      default: break;
    }
  }

  assist(roomId) {
    const s = this.g.s;
    const room = getRoom(s, roomId);
    if (!room || !room.incident) return;
    const now = performance.now();
    if (this._assistAt && now - this._assistAt < 520) return;
    this._assistAt = now;
    const dmg = 7 + Math.random() * 5;
    room.incident.hp -= dmg;
    audio.play('shoot');
    this.haptic(14);
    this.r.floatAt(roomId, `-${Math.round(dmg)}`, 'bad');
    this.r.pulseRoom(roomId);
  }

  buildRoom(type) {
    const s = this.g.s;
    const def = ROOMS[type];
    if (!this.buildSlot) {
      this.toast('اختر فتحة فارغة من القلعة', '', 'info');
      this.setBuildMode(true);
      this.closeSheet();
      return;
    }
    const res = this.g.startBuild(type, this.buildSlot.floor, this.buildSlot.slot);
    if (!res.ok) { audio.play('error'); this.toast(res.msg || 'تعذّر البناء', 'bad'); return; }
    audio.play('build');
    this.toast(`بدء بناء ${def.name}`, 'good', 'hammer');
    this.closeSheet();
    this.buildSlot = null;
    this.setBuildMode(true);
    this.r.scrollToFloor(res.room.floor);
  }

  openWorkerPicker(roomId) {
    const s = this.g.s;
    const room = getRoom(s, roomId);
    if (!room) return;
    const def = ROOMS[room.type];
    const cands = s.dwellers.filter((d) => d.state === 'idle' || (d.state === 'working' && d.room !== roomId));
    cands.sort((a, b) => statOf(b, def.stat) - statOf(a, def.stat));
    const html = `
      <h3 style="font-size:14px;margin-bottom:3px">${icon('people')} عاملون لـ${def.name}</h3>
      <p class="small muted" style="margin-bottom:10px">الأعلى في ${SPECIAL_MAP[def.stat].name} ينتجون أكثر. الفتحات: ${workersFor(room.level) - room.workers.length}</p>
      ${cands.length ? cands.map((d) => `
        <div class="worker-chip" data-act="assign-room" data-dw="${d.id}" data-room="${room.id}">
          ${avatarHTML(d)}
          <div class="wc-main"><div class="wc-name">${esc(d.name)} <span class="small muted">Lv ${d.level}</span></div>
            <div class="wc-role">${SPECIAL_MAP[def.stat].name} ${statOf(d, def.stat)} · ${d.room ? 'يعمل حاليًا' : 'عاطل'}</div></div>
          <span class="pill amber">${icon('plus')}</span>
        </div>`).join('') : '<div class="empty-note">لا يوجد ساكن متاح</div>'}`;
    this.openModal('workers', html, { wide: true });
  }

  confirmModal(title, body, okLabel, onOk, danger = false) {
    this.openModal('confirm', `
      <h3 style="font-size:15px;margin-bottom:6px">${title}</h3>
      <p class="small muted" style="line-height:1.8;margin-bottom:12px">${body}</p>
      <div class="row" style="gap:6px">
        <button class="btn btn-ghost btn-sm" style="flex:1" data-act="close-modal">إلغاء</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" style="flex:1" id="confirmOk">${okLabel}</button>
      </div>`);
    setTimeout(() => {
      const btn = document.getElementById('confirmOk');
      if (btn) btn.addEventListener('click', () => { audio.play('tap'); onOk(); });
    }, 0);
  }

  /* ============================ الحلقة ============================ */
  tick(dt) {
    this.handleEvents();
    this.refreshTimer += dt;
    this.alertTimer += dt;

    if (this.open && this.open.renderFn && this.refreshTimer > 1.1) this.refreshSheet();
    if (this.modalOpen && this.modalOpen.kind === 'raid') this.updateRaid();
    if (this.modalOpen && this.modalOpen.refresh && this.modalOpen.kind === 'dweller' && this.refreshTimer > 1.2) this.modalOpen.refresh();

    if (this.refreshTimer > 1.1) this.refreshTimer = 0;

    // الأزرار العائمة
    const ready = this.g.readyCount();
    this.refs.collectAll.hidden = ready === 0 || this.r.buildMode;
    if (ready > 0) this.refs.collectAll.querySelector('b').textContent = `جمع الكل (${ready})`;

    const qBadge = document.getElementById('questBadge');
    const boxes = this.g.s.lunchboxes || 0;
    qBadge.hidden = boxes <= 0;
    qBadge.textContent = boxes;
    const dot = document.getElementById('brandDot');
    if (dot) {
      const st = this.g.s;
      const rr = rates(st).net;
      dot.hidden = !(st.rooms.some((x) => x.incident) || st.raid || rr.food < 0.5 || rr.water < 0.5 || rr.power < 0.5);
    }
    const expBadge = document.getElementById('expBadge');
    if (expBadge) {
      const pend = (this.g.s.expResults || []).length;
      expBadge.hidden = pend <= 0;
      expBadge.textContent = pend;
    }

    // الأحداث القصصية تفتح نفسها حين لا يكون هناك ما يحجبها
    const pev = this.g.s.pendingEvent;
    if (pev && !this.modalOpen && !this.open) this.openEvent();
    else if (pev && this.modalOpen && this.modalOpen.kind === 'event' && this.refreshTimer === 0) this.refreshEvent();
    else if (!pev && this.modalOpen && this.modalOpen.kind === 'event') this.closeModal();

    if (this.alertTimer > 1.4) { this.alertTimer = 0; this.renderBanners(); }
  }

  renderBanners() {
    const s = this.g.s;
    if (s.res.food <= 0.6) this.addBanner('food', `<b>نفد الطعام!</b> السعادة تنهار — أضف عمالًا للمطبخ`, () => this.openResource('food'), 'pot');
    else this.removeBanner('food');
    if (s.res.water <= 0.6) this.addBanner('water', `<b>نفد الماء!</b> السكان يعانون — أضف عمالًا للمحطة`, () => this.openResource('water'), 'drop');
    else this.removeBanner('water');
    if (s.raid) this.addBanner('raid', `<b>غارة جارية!</b> <span class="num">${Math.ceil(s.raid.hp)} / ${Math.ceil(s.raid.maxHp)}</span> — اضغط للدفاع`, () => this.openRaid(), 'skull');
    else this.removeBanner('raid');
    if (s.res.power <= 0.6) this.addBanner('power', `<b>انقطاع الطاقة!</b> كل الغرف تعمل بنصف السرعة`, () => this.openResource('power'), 'bolt');
    else this.removeBanner('power');
    const incidents = s.rooms.filter((r) => r.incident);
    if (incidents.length) {
      this.addBanner('incident', `<b>${incidents.length} حادث</b> داخل القلعة — اضغط لإخماده`, () => {
        const room = incidents[0];
        this.r.scrollToFloor(room.floor);
        this.r.pulseRoom(room.id);
        this.closeBannerTemp('incident');
      });
    } else this.removeBanner('incident');
  }

  closeBannerTemp(id) { this.removeBanner(id); }

  doCollectAll() {
    const res = this.g.collectAll();
    if (!res.outs.length) return;
    audio.play('collect');
    const total = res.outs.reduce((a, o) => a + (o.amount || 0), 0);
    this.toast(`جمعت ${fmt(total)} من الموارد`, 'good', 'hand', 1600);
  }
}

const INCIDENTS_LABEL = { fire: 'حريق', roach: 'حشرات متحوّلة', radleak: 'تسرّب إشعاعي' };
