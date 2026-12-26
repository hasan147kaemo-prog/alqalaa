/* ============================================================
   القلعة — محرّك اللعبة (الاقتصاد، السكان، الحوادث، الغزوات، الاستكشاف)
   ============================================================ */

import {
  ROOMS, SPECIAL, WEAPONS, OUTFITS, TIER_COLORS,
  FIRST_M, FIRST_F, LAST, SKINS, HAIRS, HAIRSTYLES, SUITS, ACCENTS,
  ZONES, INCIDENTS, QUEST_TEMPLATES, LEVEL_MULT, EVENTS, ACHIEVEMENTS,
  workersFor, batchFor, cycleFor, upgradeCost, buildTime, upgradeTime,
  GAME_VER,
} from './data.js';

export const ITEM_CAP = 80;

/* ------------------------------ أدوات ------------------------------ */
export const rnd = (a, b) => a + Math.random() * (b - a);
export const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let seq = 0;
export const uid = (p = 'x') => `${p}${(++seq).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export function fmt(n) {
  const v = Math.round(n);
  if (Math.abs(v) >= 100000) return Math.round(v / 1000) + 'k';
  if (Math.abs(v) >= 10000) return (v / 1000).toFixed(1) + 'k';
  return v.toLocaleString('en-US');
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ------------------------------ مشتقات ------------------------------ */
export const alivePop = (s) => s.dwellers.filter((d) => d.state !== 'dead').length;
export const deadPop = (s) => s.dwellers.filter((d) => d.state === 'dead').length;
export const popCap = (s) =>
  8 + 2 * s.rooms.filter((r) => r.type === 'living' && r.built).reduce((a, r) => a + r.level, 0);
export const resCap = (s) =>
  Math.round(100 + 60 * s.rooms.filter((r) => r.type === 'storage' && r.built).reduce((a, r) => a + r.level, 0) + 15 * Math.max(0, s.floors - 2));
export const statOf = (d, k) => (d.sp[k] || 0) + ((d.outfit && d.outfit.stats && d.outfit.stats[k]) || 0);
export const dmgOf = (d) => (d.weapon ? d.weapon.dmg : 0);
export const maxHpOf = (d) => Math.round(58 + 4 * statOf(d, 'E') + 6 * (d.level - 1));
export const xpNeed = (level) => 45 + 32 * level;
export const getRoom = (s, id) => s.rooms.find((r) => r.id === id) || null;
export const roomAt = (s, floor, slot) => s.rooms.find((r) => r.floor === floor && r.slot === slot) || null;
export const getDweller = (s, id) => s.dwellers.find((d) => d.id === id) || null;
export const workersOf = (s, room) => room.workers.map((id) => getDweller(s, id)).filter((d) => d && d.state !== 'dead');

export function sumStat(s, room, k) {
  return workersOf(s, room).reduce((a, d) => a + statOf(d, k), 0);
}

export function roomBatch(s, room) {
  const def = ROOMS[room.type];
  if (!def.produces) return 0;
  const raw = batchFor(room.type, room.level) * (1 + 0.1 * sumStat(s, room, def.stat));
  if (def.produces === 'stim' || def.produces === 'rad') {
    return Math.max(1, Math.floor(room.level + sumStat(s, room, def.stat) * 0.1));
  }
  if (def.produces === 'item' || def.produces === 'recruit') return 1;
  return Math.round(raw);
}

export function rates(s) {
  const pop = alivePop(s);
  const built = s.rooms.filter((r) => r.built);
  const prod = { power: 0, food: 0, water: 0 };
  for (const r of built) {
    const def = ROOMS[r.type];
    if (!def.produces || !['power', 'food', 'water'].includes(def.produces)) continue;
    if (!r.workers.length || r.incident) continue;
    prod[def.produces] += roomBatch(s, r) * (60 / cycleFor(r.type, r.level));
  }
  const cons = {
    power: 2.2 * built.length + 0.4 * s.floors,
    food: 1.0 * pop,
    water: 1.0 * pop,
  };
  return { prod, cons, net: { power: prod.power - cons.power, food: prod.food - cons.food, water: prod.water - cons.water } };
}

/* ------------------------------ إنشاء السكان ------------------------------ */
export function makeDweller(s, opts = {}) {
  const female = opts.female !== undefined ? opts.female : Math.random() < 0.5;
  const look = {
    skin: pick(SKINS), hair: pick(HAIRS), style: pick(HAIRSTYLES),
    suit: pick(SUITS), accent: pick(ACCENTS), glasses: Math.random() < 0.18,
  };
  const sp = { S: rndi(1, 5), P: rndi(1, 5), E: rndi(1, 5), C: rndi(1, 5), I: rndi(1, 5), A: rndi(1, 5), L: rndi(1, 5) };
  if (opts.primary) sp[opts.primary] = rndi(6, 8);
  const d = {
    id: uid('d'),
    name: opts.name || `${female ? pick(FIRST_F) : pick(FIRST_M)} ${pick(LAST)}`,
    female, look, sp,
    level: opts.level || 1, xp: 0,
    hp: 1, maxHp: 1, happy: opts.happy !== undefined ? opts.happy : rndi(62, 82),
    room: null, state: 'idle',
    weapon: opts.weapon || null, outfit: opts.outfit || null,
    exp: null, trained: 0, createdAt: s.t,
  };
  d.maxHp = maxHpOf(d);
  d.hp = opts.hp !== undefined ? opts.hp : d.maxHp;
  s.dwellers.push(d);
  return d;
}

export function makeItem(kind, tierMax = 4) {
  const pool = Object.values(kind === 'weapon' ? WEAPONS : OUTFITS).filter((i) => i.tier <= tierMax);
  const it = pick(pool);
  return {
    uid: uid(kind === 'weapon' ? 'w' : 'o'),
    kind, key: it.key,
    name: it.name, desc: it.desc,
    dmg: it.dmg || 0, stats: it.stats || null, tier: it.tier,
  };
}

/* ------------------------------ الحالة ------------------------------ */
function makeRoom(type, floor, slot, level = 1, built = true) {
  return {
    id: uid('r'), type, floor, slot, level,
    workers: [], built,
    build: built ? null : { remain: 0, total: 1 },
    upgrading: null,
    prog: 0, ready: 0, rushFails: 0,
    incident: null, train: 'S', trainProg: 0, recruitCd: 0,
  };
}

export function createState() {
  const s = {
    ver: GAME_VER,
    created: Date.now(), lastSave: Date.now(), t: 0,
    caps: 620,
    res: { power: 80, food: 80, water: 80 },
    stims: 3, rads: 2,
    floors: 2, rooms: [], dwellers: [], items: [],
    objectives: [], lunchboxes: 1,
    log: [],
    tutorial: 0,
    settings: { sound: true, autoCollect: false, haptics: true, textSize: 'md', motion: true },
    stats: { collected: 0, built: 0, rushes: 0, incidents: 0, raids: 0, explored: 0, levels: 0, sent: 0,
      collectedCaps: 0, resolved: 0, raidWins: 0, quests: 0, events: 0 },
    ach: {}, eventCd: 210, eventLog: [], pendingEvent: null,
    timers: { incident: 130, raid: 460, recruit: 240 },
    raid: null, raidCount: 0,
    lastReady: 0, seenIntro: false,
  };

  const power = makeRoom('power', 0, 0);
  const diner = makeRoom('diner', 0, 1);
  const water = makeRoom('water', 0, 2);
  const living = makeRoom('living', 1, 0);
  s.rooms.push(power, diner, water, living);

  const crew = [
    { primary: 'S', room: power }, { primary: 'S', room: power },
    { primary: 'A', room: diner }, { primary: 'P', room: water },
    { primary: 'C', room: null },
  ];
  crew.forEach((c) => {
    const d = makeDweller(s, { primary: c.primary });
    if (c.room) {
      d.room = c.room.id;
      d.state = 'working';
      c.room.workers.push(d.id);
    }
  });
  s.items.push(makeItem('weapon', 1));

  for (let i = 0; i < 3; i++) s.objectives.push(makeObjective(s));
  s.happiness = 74;
  s.cap = resCap(s);
  logMsg(s, 'تم تفعيل قلعتك. الناجون في انتظار قيادتك.', 'crest', 'good');
  return s;
}

/* ------------------------------ سجل / إشعارات ------------------------------ */
export function logMsg(s, text, icon = 'info', tone = '') {
  s.log.unshift({ t: s.t, text, icon, tone });
  if (s.log.length > 70) s.log.length = 70;
}

/* ------------------------------ المهام ------------------------------ */
export function makeObjective(s) {
  const kinds = QUEST_TEMPLATES.map((q) => q.kind);
  const active = new Set((s.objectives || []).map((o) => o.kind));
  let kind = pick(kinds);
  for (let i = 0; i < 8 && active.has(kind); i++) kind = pick(kinds);
  const pop = alivePop(s);
  let target = 1, text = '', icon = 'clipboard', reward = 120;
  switch (kind) {
    case 'collect': target = 80 + Math.round(s.t / 120) * 8 + pop * 6; text = `اجمع ${fmt(target)} من الموارد`; icon = 'hand'; reward = Math.round(target * 1.1); break;
    case 'build': target = 1; text = 'ابنِ غرفة جديدة داخل القلعة'; icon = 'hammer'; reward = 170; break;
    case 'upgrade': target = 1; text = 'طوّر غرفة إلى المستوى التالي'; icon = 'upgrade'; reward = 220; break;
    case 'assign': target = 2; text = 'وظّف ساكنين في الغرف'; icon = 'people'; reward = 130; break;
    case 'rush': target = 2; text = 'نجح في تسريع الإنتاج مرتين'; icon = 'bolt'; reward = 160; break;
    case 'incident': target = 1; text = 'أخمد حادثًا داخل القلعة'; icon = 'flame'; reward = 170; break;
    case 'explore': target = 1; text = 'أعد مستكشفًا من الخارج'; icon = 'compass'; reward = 200; break;
    case 'level': target = 2; text = 'ارفع مستوى ساكنين'; icon = 'star'; reward = 190; break;
    case 'pop': {
      const cap = popCap(s);
      target = Math.min(cap, Math.max(7, pop + 2));
      if (target <= pop) { target = 1; text = 'وظّف ساكنين في الغرف'; icon = 'people'; reward = 150; kind = 'assign'; }
      else { text = `اجعل عدد السكان ${target}`; icon = 'people'; reward = 210; }
      break;
    }
    case 'stim': target = 2; text = 'استخدم حقنتين علاجيتين'; icon = 'stim'; reward = 120; break;
    default: target = 1; text = 'أكمل مهمة'; break;
  }
  return {
    id: uid('q'), kind, text, icon, target,
    progress: kind === 'pop' ? pop : 0,
    done: false,
    reward: { caps: reward, lunch: Math.random() < 0.2 },
  };
}

/* ------------------------------ اللعبة ------------------------------ */
export class Game {
  constructor(state) {
    this.s = state || createState();
    this.events = [];
    this.slowAcc = 0;
    this.eventVisible = false;
    this.offline = false;
    this.offlineReport = null;
    this.readySoundCd = 0;
    this.readySoundAcc = 0;
    while (this.s.objectives.length < 3) this.s.objectives.push(makeObjective(this.s));
  }

  emit(e) { this.events.push(e); }
  drain() { const e = this.events; this.events = []; return e; }

  /* ---------- الحلقة الرئيسية ---------- */
  update(dt) {
    if (!(dt > 0)) return;
    let remain = Math.min(dt, 6 * 3600);
    const maxStep = this.offline ? 1 : 0.25;
    let guard = 0;
    while (remain > 0.0001 && guard++ < 40000) {
      const step = Math.min(maxStep, remain);
      this.step(step);
      remain -= step;
    }
  }

  fastForward(seconds) {
    const s = this.s;
    const capped = Math.min(seconds, 6 * 3600);
    if (capped < 30) return null;
    const before = { caps: s.caps, ...s.res, stims: s.stims, rads: s.rads, items: s.items.length, levels: s.stats.levels };
    this.offline = true;
    this.offlineReport = { seconds: capped, caps: 0, power: 0, food: 0, water: 0, stims: 0, rads: 0, items: 0, levels: 0, returned: 0 };
    this.update(capped);
    this.offline = false;
    const rep = this.offlineReport;
    rep.ach = this.events.filter((e) => e.type === 'ach').map((e) => e.id);
    this.offlineReport = null;
    this.events = [];
    // الفوائد الصافية فعلًا بعد الاستهلاك والسعة
    rep.caps = Math.max(0, Math.round(s.caps - before.caps));
    rep.power = Math.max(0, Math.round(s.res.power - before.power));
    rep.food = Math.max(0, Math.round(s.res.food - before.food));
    rep.water = Math.max(0, Math.round(s.res.water - before.water));
    rep.stims = Math.max(0, s.stims - before.stims);
    rep.rads = Math.max(0, s.rads - before.rads);
    rep.items = Math.max(0, s.items.length - before.items);
    rep.levels = Math.max(0, s.stats.levels - before.levels);
    s.lastSave = Date.now();
    return rep;
  }

  step(dt) {
    const s = this.s;
    s.t += dt;
    const capsBefore = s.caps;
    this.stepConstruction(dt);
    this.stepResources(dt);
    this.stepIncidents(dt);
    this.stepRaid(dt);
    this.stepExplorers(dt);
    this.stepTimers(dt);
    this.stepEvents(dt);
    this.slowAcc += dt;
    if (this.slowAcc >= 1) {
      this.stepSlow(this.slowAcc);
      this.slowAcc = 0;
    }
    if (s.caps > capsBefore) s.stats.collectedCaps = (s.stats.collectedCaps || 0) + (s.caps - capsBefore);
  }

  /* ---------- الأحداث القصصية ---------- */
  eventDef() {
    const s = this.s;
    if (!s.pendingEvent) return null;
    return EVENTS.find((e) => e.id === s.pendingEvent.id) || null;
  }

  stepEvents(dt) {
    const s = this.s;
    if (this.offline) return;
    if (s.pendingEvent) {
      if (this.eventVisible) {
        s.pendingEvent.t -= dt;
        if (s.pendingEvent.t <= 0) this.resolveEvent(-1);
      }
      return;
    }
    s.eventCd = (s.eventCd ?? 210) - dt;
    if (s.eventCd > 0) return;
    if ((s.tutorial || 0) < 5) { s.eventCd = 45; return; }
    if (s.t < 90 || alivePop(s) === 0) { s.eventCd = 60; return; }
    const recent = (s.eventLog || []).slice(-5);
    const pool = EVENTS.filter((e) => !recent.includes(e.id));
    const list = pool.length ? pool : EVENTS;
    const total = list.reduce((a, e) => a + (e.weight || 1), 0);
    let roll = Math.random() * total;
    let ev = list[list.length - 1];
    for (const e of list) { roll -= e.weight || 1; if (roll <= 0) { ev = e; break; } }
    s.pendingEvent = { id: ev.id, t: 95 };
    s.eventCd = rnd(210, 340);
    this.emit({ type: 'event', id: ev.id });
  }

  resolveEvent(index) {
    const s = this.s;
    const ev = this.eventDef();
    if (!ev) return { ok: false, msg: 'لا حدث' };
    const idx = index >= 0 && index < ev.choices.length ? index : ev.choices.length - 1;
    const choice = ev.choices[idx];
    const cost = choice.cost || {};
    if (cost.caps && s.caps < cost.caps) return { ok: false, msg: 'الكابس لا يكفي' };
    if (cost.food && s.res.food < cost.food) return { ok: false, msg: 'الطعام لا يكفي' };
    if (cost.water && s.res.water < cost.water) return { ok: false, msg: 'الماء لا يكفي' };
    if (cost.power && s.res.power < cost.power) return { ok: false, msg: 'الطاقة لا تكفي' };
    if (cost.stims && s.stims < cost.stims) return { ok: false, msg: 'لا توجد حقن كافية' };
    if (cost.rads && s.rads < cost.rads) return { ok: false, msg: 'لا توجد مضادات كافية' };
    if (choice.need && !choice.need(s)) return { ok: false, msg: 'الشروط غير متوفرة' };
    if (cost.caps) s.caps -= cost.caps;
    if (cost.food) s.res.food = Math.max(0, s.res.food - cost.food);
    if (cost.water) s.res.water = Math.max(0, s.res.water - cost.water);
    if (cost.power) s.res.power = Math.max(0, s.res.power - cost.power);
    if (cost.stims) s.stims -= cost.stims;
    if (cost.rads) s.rads -= cost.rads;
    let eff = choice.effect;
    if (typeof eff === 'function') eff = eff(s);
    eff = eff || {};
    const msg = this.applyEffect(eff);
    s.pendingEvent = null;
    s.eventLog = [...(s.eventLog || []), ev.id].slice(-14);
    s.stats.events = (s.stats.events || 0) + 1;
    logMsg(s, `${ev.title}: ${msg || choice.label}`, ev.ico || 'sparkles', 'amber');
    this.emit({ type: 'eventDone', id: ev.id, choice: idx, msg, effect: eff });
    return { ok: true, msg, effect: eff };
  }

  applyEffect(eff) {
    const s = this.s;
    if (!eff) return '';
    const cap = resCap(s);
    if (eff.caps) s.caps = Math.max(0, Math.round(s.caps + eff.caps));
    if (eff.power) s.res.power = clamp(s.res.power + eff.power, 0, cap);
    if (eff.food) s.res.food = clamp(s.res.food + eff.food, 0, cap);
    if (eff.water) s.res.water = clamp(s.res.water + eff.water, 0, cap);
    if (eff.stims) s.stims = Math.max(0, s.stims + eff.stims);
    if (eff.rads) s.rads = Math.max(0, s.rads + eff.rads);
    if (eff.happy) s.dwellers.forEach((d) => { if (d.state !== 'dead') d.happy = clamp((d.happy || 70) + eff.happy, 0, 100); });
    if (eff.recruit && alivePop(s) < popCap(s)) {
      const nd = makeDweller(s, {});
      nd.happy = 74;
    }
    if (eff.item) s.items.push(makeItem(eff.item.kind || 'weapon', eff.item.tier || 2));
    return eff.msg || '';
  }

  checkAchievements() {
    const s = this.s;
    if (!s.ach) s.ach = {};
    for (const a of ACHIEVEMENTS) {
      if (s.ach[a.id]) continue;
      let v = 0;
      try { v = a.get(s) || 0; } catch { v = 0; }
      if (v >= a.goal) { s.ach[a.id] = Math.round(s.t); this.emit({ type: 'ach', id: a.id }); }
    }
  }

  achList() {
    const s = this.s;
    return ACHIEVEMENTS.map((a) => {
      let v = 0;
      try { v = a.get(s) || 0; } catch { v = 0; }
      return { ...a, value: Math.min(v, a.goal), done: !!s.ach[a.id], at: s.ach[a.id] || 0 };
    });
  }

  /* ---------- البناء ---------- */
  stepConstruction(dt) {
    const s = this.s;
    for (const r of s.rooms) {
      if (!r.built && r.build) {
        r.build.remain -= dt;
        if (r.build.remain <= 0) {
          r.built = true;
          r.build = null;
          s.stats.built++;
          logMsg(s, `اكتمل بناء ${ROOMS[r.type].name} في الطابق ${r.floor + 1}.`, 'hammer', 'good');
          this.emit({ type: 'built', roomId: r.id });
          this.progress('build', 1);
        }
      }
      if (r.upgrading) {
        r.upgrading.remain -= dt;
        if (r.upgrading.remain <= 0) {
          r.level++;
          r.upgrading = null;
          logMsg(s, `${ROOMS[r.type].name} أصبح بالمستوى ${r.level}.`, 'upgrade', 'good');
          this.emit({ type: 'upgraded', roomId: r.id });
          this.progress('upgrade', 1);
        }
      }
    }
  }

  startBuild(type, floor, slot) {
    const s = this.s;
    if (floor < 0 || floor >= s.floors) return { ok: false, msg: 'طابق غير موجود' };
    if (roomAt(s, floor, slot)) return { ok: false, msg: 'الفتحة مشغولة' };
    const def = ROOMS[type];
    if (!def) return { ok: false, msg: 'غرفة غير معروفة' };
    if (alivePop(s) < def.unlockPop) return { ok: false, msg: `تحتاج ${def.unlockPop} ساكنًا لفتح ${def.name}` };
    if (s.caps < def.cost) return { ok: false, msg: 'كابسات غير كافية' };
    s.caps -= def.cost;
    const total = buildTime(def.cost);
    const room = makeRoom(type, floor, slot, 1, false);
    room.build = { remain: total, total };
    s.rooms.push(room);
    logMsg(s, `بدأ بناء ${def.name} (${Math.round(total)} ث).`, 'hammer');
    this.emit({ type: 'buildStart', roomId: room.id });
    return { ok: true, room };
  }

  rushBuild(roomId) {
    const s = this.s;
    const r = getRoom(s, roomId);
    if (!r) return { ok: false };
    const target = r.build || r.upgrading;
    if (!target) return { ok: false, msg: 'لا يوجد بناء جارٍ' };
    const cost = Math.max(8, Math.ceil(target.remain * 1.4));
    if (s.caps < cost) return { ok: false, msg: 'كابسات غير كافية' };
    s.caps -= cost;
    target.remain = 0.01;
    return { ok: true, cost };
  }

  upgradeRoom(roomId) {
    const s = this.s;
    const r = getRoom(s, roomId);
    if (!r || !r.built) return { ok: false, msg: 'غير متاح' };
    const def = ROOMS[r.type];
    if (r.level >= def.maxLevel) return { ok: false, msg: 'أعلى مستوى' };
    if (r.upgrading) return { ok: false, msg: 'التطوير جارٍ' };
    const cost = upgradeCost(r.type, r.level);
    if (s.caps < cost) return { ok: false, msg: 'كابسات غير كافية' };
    s.caps -= cost;
    const total = upgradeTime(r.level);
    r.upgrading = { remain: total, total };
    this.emit({ type: 'upgradeStart', roomId: r.id });
    return { ok: true };
  }

  demolish(roomId) {
    const s = this.s;
    const r = getRoom(s, roomId);
    if (!r) return { ok: false };
    const def = ROOMS[r.type];
    const refund = Math.round(def.cost * 0.35 + (r.level - 1) * def.cost * 0.15);
    s.caps += refund;
    r.workers.forEach((id) => {
      const d = getDweller(s, id);
      if (d) { d.room = null; d.state = 'idle'; }
    });
    s.rooms = s.rooms.filter((x) => x.id !== roomId);
    logMsg(s, `تم هدم ${def.name} واستُرد ${fmt(refund)} كابس.`, 'trash');
    this.emit({ type: 'demolished', roomId });
    return { ok: true, refund };
  }

  buildFloor() {
    const s = this.s;
    const cost = 260 + (s.floors - 2) * 160;
    if (s.caps < cost) return { ok: false, msg: 'كابسات غير كافية' };
    s.caps -= cost;
    s.floors++;
    logMsg(s, `تم حفر الطابق ${s.floors}.`, 'crate', 'good');
    this.emit({ type: 'floor', floors: s.floors });
    return { ok: true, cost };
  }

  /* ---------- الإنتاج والاستهلاك ---------- */
  stepResources(dt) {
    const s = this.s;
    const cap = resCap(s);
    const hasPower = s.res.power > 0.5;

    for (const r of s.rooms) {
      if (!r.built) continue;
      const def = ROOMS[r.type];
      if (!def.produces) {
        if (r.type === 'gym') this.stepTraining(r, dt);
        continue;
      }
      if (r.incident) continue;
      if (!r.workers.length) continue;
      const speed = hasPower ? 1 : 0.45;
      r.prog += dt * speed;
      const cycle = cycleFor(r.type, r.level);
      if (r.prog >= cycle) {
        r.prog = 0;
        if (r.ready < 3) {
          r.ready++;
          if (!this.offline && this.readySoundAcc <= 0) {
            this.readySoundAcc = 6;
          }
        }
      }
      const auto = !!s.settings.autoCollect;
      if (this.offline && r.ready > 0) {
        if (['power', 'food', 'water'].includes(def.produces) || s.items.length < ITEM_CAP) this.collect(r.id, true);
      } else if (auto && r.ready > 0) {
        const before = s.res[def.produces];
        const o = this.collect(r.id, true);
        if (o && ['power', 'food', 'water'].includes(def.produces) && s.res[def.produces] > before) {
          this.emit({ type: 'autoCollect', roomId: r.id, amount: s.res[def.produces] - before });
        }
      } else if (r.ready >= 3 && ['power', 'food', 'water'].includes(def.produces)) {
        // عند امتلاء المخزون المؤقت تُودَع الموارد تلقائيًا حتى لا ينهار المأوى أثناء الغياب
        const before = s.res[def.produces];
        this.collect(r.id, true);
        if (s.res[def.produces] > before) {
          this.emit({ type: 'autoCollect', roomId: r.id, amount: s.res[def.produces] - before });
        }
      }
    }

    // استهلاك
    const pop = alivePop(s);
    const builtCount = s.rooms.filter((r) => r.built).length;
    const drain = {
      power: (2.2 * builtCount + 0.4 * s.floors) / 60,
      food: (1.0 * pop) / 60,
      water: (1.0 * pop) / 60,
    };
    for (const k of ['power', 'food', 'water']) {
      s.res[k] = Math.max(0, Math.min(cap, s.res[k] - drain[k] * dt));
    }

    if (this.readySoundAcc > 0) {
      this.readySoundAcc -= dt;
      if (this.readySoundAcc <= 0) this.emit({ type: 'ready' });
    }
  }

  stepTraining(r, dt) {
    const s = this.s;
    if (!r.workers.length) return;
    r.prog += dt;
    const cycle = 22 - (r.level - 1) * 4;
    if (r.prog >= cycle) {
      r.prog = 0;
      r.trainProg++;
      const per = Math.max(2, 5 - (r.level - 1));
      workersOf(s, r).forEach((d) => this.giveXp(d, 3));
      if (r.trainProg >= per) {
        r.trainProg = 0;
        workersOf(s, r).forEach((d) => {
          if ((d.sp[r.train] || 0) < 10) {
            d.sp[r.train]++;
            d.maxHp = maxHpOf(d);
            this.emit({ type: 'train', dwellerId: d.id, stat: r.train });
          }
        });
        logMsg(s, `تدريب ${SPECIAL.find((x) => x.k === r.train).name} في القاعة اكتمل.`, 'weight', 'good');
      }
    }
  }

  /* ---------- الجمع والتسريع ---------- */
  collect(roomId, silent = false) {
    const s = this.s;
    const r = getRoom(s, roomId);
    if (!r || !r.built || r.ready <= 0) return null;
    const def = ROOMS[r.type];
    const batches = r.ready;
    r.ready = 0;
    r.rushFails = 0;
    const cap = resCap(s);
    let amount = 0;
    let label = '';
    const out = { type: def.produces, batches, amount: 0, extra: null };

    if (['power', 'food', 'water'].includes(def.produces)) {
      const per = roomBatch(s, r);
      amount = per * batches;
      const before = s.res[def.produces];
      s.res[def.produces] = Math.min(cap, before + amount);
      const added = s.res[def.produces] - before;
      out.amount = added;
      out.wasted = Math.max(0, amount - added);
      out.capped = s.res[def.produces] >= cap - 0.5;
      s.stats.collected += added;
      if (added > 0) this.progress('collect', added);
      if (this.offlineReport) this.offlineReport[def.produces] += added;
      label = `+${fmt(added)} ${def.short}`;
    } else if (def.produces === 'stim') {
      amount = batches * Math.max(1, r.level);
      s.stims += amount;
      out.amount = amount;
      label = `+${amount} حقنة`;
      if (this.offlineReport) this.offlineReport.stims += amount;
    } else if (def.produces === 'rad') {
      amount = batches * Math.max(1, r.level);
      s.rads += amount;
      out.amount = amount;
      label = `+${amount} مضاد إشعاع`;
      if (this.offlineReport) this.offlineReport.rads += amount;
    } else if (def.produces === 'item') {
      if (s.items.length >= ITEM_CAP) {
        const c = 30 * batches;
        s.caps += c;
        out.amount = 0;
        out.extra = { caps: c, full: true };
        label = `المخزن ممتلئ +${c} كابس`;
        if (this.offlineReport) this.offlineReport.caps += c;
      } else {
        const tierMax = Math.min(4, 1 + r.level);
        const it = makeItem('weapon', tierMax);
        s.items.push(it);
        amount = 1;
        out.amount = 1;
        out.extra = it;
        label = `+${it.name}`;
        if (this.offlineReport) this.offlineReport.items += 1;
      }
    } else if (def.produces === 'recruit') {
      if (alivePop(s) < popCap(s)) {
        const nd = makeDweller(s, {});
        nd.happy = 70;
        amount = 1;
        out.amount = 1;
        out.extra = nd;
        label = `+ ${nd.name}`;
        s.stats.recruits = (s.stats.recruits || 0) + 1;
      } else {
        const c = 40 * batches;
        s.caps += c;
        out.amount = 0;
        out.extra = { caps: c, full: true };
        label = `المأوى ممتلئ +${c} كابس`;
        if (this.offlineReport) this.offlineReport.caps += c;
      }
    }

    workersOf(s, r).forEach((d) => this.giveXp(d, 2 * batches));

    if (!silent) {
      out.label = label;
      this.emit({ type: 'collect', roomId: r.id, out, label });
      if (out.capped) this.emit({ type: 'capped', res: def.produces });
    }
    return out;
  }

  collectAll() {
    const s = this.s;
    let total = 0;
    const outs = [];
    s.rooms.forEach((r) => {
      if (r.ready > 0 && r.built) {
        const o = this.collect(r.id);
        if (o) { total += o.amount; outs.push(o); }
      }
    });
    return { total, outs };
  }

  readyCount() {
    return this.s.rooms.reduce((a, r) => a + (r.ready > 0 ? 1 : 0), 0);
  }

  rush(roomId) {
    const s = this.s;
    const r = getRoom(s, roomId);
    if (!r || !r.built || !ROOMS[r.type].produces) return { ok: false, msg: 'لا يمكن التسريع' };
    if (!r.workers.length) return { ok: false, msg: 'لا يوجد عاملون' };
    if (r.incident) return { ok: false, msg: 'أخمد الحادث أولًا' };
    if (r.ready >= 3) return { ok: false, msg: 'المخزون ممتلئ — اجمع أولًا' };
    const ws = workersOf(s, r);
    const luck = ws.reduce((a, d) => a + statOf(d, 'L'), 0) / Math.max(1, ws.length);
    const chance = clamp(0.82 - 0.15 * r.rushFails - 0.04 * r.level + luck * 0.012, 0.2, 0.96);
    if (Math.random() < chance) {
      r.ready++;
      r.prog = 0;
      s.stats.rushes++;
      this.progress('rush', 1);
      ws.forEach((d) => this.giveXp(d, 5));
      this.emit({ type: 'rushOk', roomId: r.id, chance });
      return { ok: true, chance };
    }
    r.rushFails++;
    ws.forEach((d) => { d.happy = clamp(d.happy - 8, 0, 100); });
    this.startIncident(r, 'fire');
    this.emit({ type: 'rushFail', roomId: r.id, chance });
    return { ok: false, chance, failed: true };
  }

  /* ---------- السكان والتوظيف ---------- */
  assign(dwellerId, roomId) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    const r = getRoom(s, roomId);
    if (!d || !r || !r.built) return { ok: false, msg: 'غير متاح' };
    if (d.state === 'dead') return { ok: false, msg: 'الساكن ميت' };
    if (d.state === 'exploring') return { ok: false, msg: 'الساكن في الخارج' };
    if (d.room === r.id) return { ok: true };
    if (r.workers.length >= workersFor(r.level)) return { ok: false, msg: 'الغرفة ممتلئة' };
    if (d.room) {
      const old = getRoom(s, d.room);
      if (old) old.workers = old.workers.filter((x) => x !== d.id);
    }
    r.workers.push(d.id);
    d.room = r.id;
    d.state = 'working';
    this.progress('assign', 1);
    this.emit({ type: 'assign', dwellerId, roomId });
    return { ok: true };
  }

  unassign(dwellerId) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    if (!d) return { ok: false };
    if (d.room) {
      const r = getRoom(s, d.room);
      if (r) r.workers = r.workers.filter((x) => x !== d.id);
      d.room = null;
    }
    if (d.state !== 'exploring' && d.state !== 'dead') d.state = 'idle';
    this.emit({ type: 'assign' });
    return { ok: true };
  }

  giveXp(d, amount) {
    if (d.state === 'dead') return;
    d.xp += amount;
    while (d.xp >= xpNeed(d.level) && d.level < 30) {
      d.xp -= xpNeed(d.level);
      d.level++;
      d.maxHp = maxHpOf(d);
      d.hp = Math.min(d.maxHp, d.hp + 10);
      d.happy = clamp(d.happy + 4, 0, 100);
      this.s.stats.levels++;
      this.progress('level', 1);
      this.emit({ type: 'levelup', dwellerId: d.id, level: d.level });
      if (this.offlineReport) this.offlineReport.levels++;
      logMsg(this.s, `${d.name} أصبح بالمستوى ${d.level}.`, 'star', 'good');
    }
  }

  useStim(dwellerId) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    if (!d) return { ok: false };
    if (s.stims <= 0) return { ok: false, msg: 'لا توجد حقن' };
    if (d.state === 'dead') return { ok: false, msg: 'استخدم الإحياء' };
    if (d.hp >= d.maxHp) return { ok: false, msg: 'الصحة كاملة' };
    s.stims--;
    d.hp = Math.min(d.maxHp, d.hp + 35);
    this.progress('stim', 1);
    this.emit({ type: 'heal', dwellerId });
    return { ok: true };
  }

  useRad(dwellerId) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    if (!d) return { ok: false };
    if (s.rads <= 0) return { ok: false, msg: 'لا يوجد مضاد إشعاع' };
    if (d.state === 'dead') return { ok: false };
    s.rads--;
    d.hp = Math.min(d.maxHp, d.hp + 20);
    d.happy = clamp(d.happy + 6, 0, 100);
    this.emit({ type: 'heal', dwellerId });
    return { ok: true };
  }

  revive(dwellerId) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    if (!d || d.state !== 'dead') return { ok: false };
    const cost = 140 + d.level * 45;
    if (s.caps < cost) return { ok: false, msg: `تحتاج ${fmt(cost)} كابس` };
    s.caps -= cost;
    d.state = 'idle';
    d.hp = Math.round(d.maxHp * 0.55);
    d.happy = 45;
    d.room = null;
    logMsg(s, `تم إحياء ${d.name} مقابل ${fmt(cost)} كابس.`, 'heart', 'good');
    this.emit({ type: 'revived', dwellerId });
    return { ok: true, cost };
  }

  equip(dwellerId, itemUid) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    const idx = s.items.findIndex((i) => i.uid === itemUid);
    if (!d || idx < 0) return { ok: false };
    const item = s.items[idx];
    const slot = item.kind === 'weapon' ? 'weapon' : 'outfit';
    const old = d[slot];
    s.items.splice(idx, 1);
    d[slot] = item;
    if (old) s.items.push(old);
    if (slot === 'outfit') {
      const prevMax = d.maxHp;
      d.maxHp = maxHpOf(d);
      d.hp = Math.min(d.maxHp, d.hp + Math.max(0, d.maxHp - prevMax));
    }
    this.emit({ type: 'equip', dwellerId });
    return { ok: true, item };
  }

  unequip(dwellerId, slot) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    if (!d || !d[slot]) return { ok: false };
    const item = d[slot];
    d[slot] = null;
    if (slot === 'outfit') {
      d.maxHp = maxHpOf(d);
      d.hp = Math.min(d.hp, d.maxHp);
    }
    s.items.push(item);
    this.emit({ type: 'equip', dwellerId });
    return { ok: true };
  }

  /* ---------- الحوادث ---------- */
  startIncident(room, typeKey) {
    const s = this.s;
    if (!room || room.incident || !room.built) return;
    const def = INCIDENTS[typeKey] || INCIDENTS.fire;
    const hp = def.hpBase + def.hpPerFloor * room.floor + room.level * 18;
    room.incident = {
      type: def.key, hp, maxHp: hp, t: 0, tick: 0, spread: 0, spreads: 0,
    };
    room.prog = Math.max(0, room.prog * 0.4);
    s.stats.incidents++;
    logMsg(s, `${def.name} في ${ROOMS[room.type].name} — الطابق ${room.floor + 1}!`, def.icon, 'bad');
    this.emit({ type: 'incident', roomId: room.id, kind: def.key });
    if (this.offline) return;
  }

  stepIncidents(dt) {
    const s = this.s;
    for (const r of s.rooms) {
      const inc = r.incident;
      if (!inc) continue;
      const def = INCIDENTS[inc.type];
      inc.t += dt;
      inc.tick += dt;
      const fighters = workersOf(s, r);

      if (fighters.length) {
        const dps = fighters.reduce((a, d) => a + 1.4 + statOf(d, 'S') * 0.3 + dmgOf(d) * 0.5 * (1 + statOf(d, 'P') * 0.02), 0);
        inc.hp -= dps * dt;
        if (!this.offline && inc.tick >= 2) {
          inc.tick = 0;
          const victim = pick(fighters);
          const dmg = def.dps * 2 * (1 - Math.min(0.45, statOf(victim, 'E') * 0.03));
          this.damageDweller(victim, dmg);
        }
      } else {
        // حادث بلا مقاتلين: يضعف ببطء وقد ينتشر مرتين فقط
        inc.hp -= (this.offline ? 20 : 5) * dt;
        inc.spread += dt;
        if (inc.spread > 24 && (inc.spreads || 0) < 2) {
          inc.spread = 0;
          const neighbor = s.rooms.find((o) => o.id !== r.id && o.built && !o.incident && Math.abs(o.floor - r.floor) <= 1);
          if (neighbor) {
            inc.spreads = (inc.spreads || 0) + 1;
            this.startIncident(neighbor, inc.type);
            if (!this.offline) logMsg(s, 'الحادث انتشر إلى غرفة مجاورة!', def.icon, 'bad');
          }
        }
        r.prog = Math.max(0, r.prog - dt * 2);
      }

      if (inc.hp <= 0) {
        r.incident = null;
        fighters.forEach((d) => { this.giveXp(d, 16); d.happy = clamp(d.happy + 4, 0, 100); });
        this.progress('incident', 1);
        logMsg(s, `تم إخماد ${def.name} في ${ROOMS[r.type].name}.`, 'check', 'good');
        s.stats.resolved = (s.stats.resolved || 0) + 1;
        this.emit({ type: 'resolved', roomId: r.id, kind: inc.type });
      }
    }
  }

  damageDweller(d, dmg) {
    if (!d || d.state === 'dead') return;
    d.hp = Math.max(0, d.hp - dmg);
    if (d.hp <= 0) {
      d.state = 'dead';
      d.hp = 0;
      if (d.room) {
        const r = getRoom(this.s, d.room);
        if (r) r.workers = r.workers.filter((x) => x !== d.id);
        d.room = null;
      }
      d.exp = null;
      this.s.dwellers.forEach((o) => { o.happy = clamp(o.happy - 6, 0, 100); });
      logMsg(this.s, `${d.name} فقد حياته داخل القلعة.`, 'skull', 'bad');
      this.emit({ type: 'death', dwellerId: d.id });
    }
  }

  /* ---------- الغزوات ---------- */
  startRaid() {
    const s = this.s;
    if (s.raid) return;
    const pool = s.dwellers
      .filter((d) => d.state !== 'dead' && d.state !== 'exploring')
      .sort((a, b) => (dmgOf(b) + statOf(b, 'S')) - (dmgOf(a) + statOf(a, 'S')))
      .slice(0, 4);
    if (!pool.length) { s.timers.raid = 90; return; }
    s.raidCount++;
    const hp = 95 + alivePop(s) * 11 + s.raidCount * 30;
    s.raid = {
      hp, maxHp: hp, t: 0, tick: 0, shots: 0,
      defenders: pool.map((d) => d.id),
      log: [],
      reward: Math.round(70 + alivePop(s) * 9 + s.raidCount * 22),
    };
    s.timers.raid = rnd(300, 480);
    logMsg(s, 'غزاة يقتربون من بوابة القلعة!', 'skull', 'bad');
    this.emit({ type: 'raidStart' });
  }

  stepRaid(dt) {
    const s = this.s;
    const raid = s.raid;
    if (!raid) return;
    raid.t += dt;
    raid.tick += dt;
    const defenders = raid.defenders.map((id) => getDweller(s, id)).filter((d) => d && d.state !== 'dead');
    const alive = defenders.length;

    if (alive) {
      const auto = defenders.reduce((a, d) => a + 0.9 + statOf(d, 'S') * 0.22 + dmgOf(d) * 0.45, 0);
      raid.hp -= auto * dt;
    }

    if (raid.tick >= 2.4) {
      raid.tick = 0;
      if (alive) {
        const victim = pick(defenders);
        const dmg = rnd(3, 8) * (1 - Math.min(0.5, statOf(victim, 'E') * 0.035));
        this.damageDweller(victim, dmg);
        raid.log.unshift(`أصاب غازٍ ${victim.name} (-${Math.round(dmg)})`);
        if (raid.log.length > 6) raid.log.length = 6;
      }
    }

    if (raid.hp <= 0) {
      s.caps += raid.reward;
      defenders.forEach((d) => { this.giveXp(d, 35); d.happy = clamp(d.happy + 8, 0, 100); });
      s.stats.raids++;
      let lunch = false;
      if (Math.random() < 0.25) { s.lunchboxes++; lunch = true; }
      logMsg(s, `صُدّت الغارة! غنائم ${fmt(raid.reward)} كابس.`, 'shield', 'good');
      s.stats.raidWins = (s.stats.raidWins || 0) + 1;
      this.emit({ type: 'raidWin', reward: raid.reward, lunch });
      s.raid = null;
      s.timers.raid = rnd(320, 500);
      return;
    }

    const allDead = raid.defenders.every((id) => { const d = getDweller(s, id); return !d || d.state === 'dead'; });
    if (allDead || raid.t > 75) {
      const stolen = Math.min(Math.round(s.caps * 0.12), 260);
      s.caps = Math.max(0, s.caps - stolen);
      logMsg(s, `اخترق الغزاة الخزنة وسرقوا ${fmt(stolen)} كابس.`, 'skull', 'bad');
      this.emit({ type: 'raidLose', stolen });
      s.raid = null;
      s.timers.raid = rnd(320, 500);
    }
  }

  raidFire() {
    const s = this.s;
    const raid = s.raid;
    if (!raid) return { ok: false };
    const now = performance.now();
    if (raid.lastShot && now - raid.lastShot < 280) return { ok: false, cooldown: true };
    raid.lastShot = now;
    const defenders = raid.defenders.map((id) => getDweller(s, id)).filter((d) => d && d.state !== 'dead');
    if (!defenders.length) return { ok: false };
    const d = pick(defenders);
    const dmg = rnd(8, 14) + statOf(d, 'P') * 0.7 + dmgOf(d) * 0.5;
    raid.hp = Math.max(0, raid.hp - dmg);
    raid.shots++;
    raid.log.unshift(`${d.name} أطلق النار (-${Math.round(dmg)})`);
    if (raid.log.length > 6) raid.log.length = 6;
    this.emit({ type: 'shot', dmg });
    return { ok: true, dmg };
  }

  /* ---------- الاستكشاف ---------- */
  sendExplorer(dwellerId, zoneKey) {
    const s = this.s;
    const d = getDweller(s, dwellerId);
    const zone = ZONES.find((z) => z.key === zoneKey);
    if (!d || !zone) return { ok: false, msg: 'غير متاح' };
    if (d.state === 'dead') return { ok: false, msg: 'الساكن ميت' };
    if (d.state === 'exploring') return { ok: false, msg: 'في الخارج بالفعل' };
    if (d.hp < d.maxHp * 0.35) return { ok: false, msg: 'الصحة منخفضة جدًا — عالجه أولًا' };
    this.unassign(d.id);
    d.state = 'exploring';
    d.room = null;
    d.exp = { zone: zone.key, left: zone.time, total: zone.time, t: 0, next: zone.time * 0.25, log: [], zoneName: zone.name };
    s.stats.sent = (s.stats.sent || 0) + 1;
    logMsg(s, `${d.name} انطلق إلى ${zone.name}.`, 'compass');
    this.emit({ type: 'sent', dwellerId, zone: zone.key });
    return { ok: true };
  }

  stepExplorers(dt) {
    const s = this.s;
    for (const d of s.dwellers) {
      if (d.state !== 'exploring' || !d.exp) continue;
      d.exp.left -= dt;
      d.exp.t += dt;
      if (d.exp.left <= d.exp.next && d.exp.next > 0) {
        d.exp.next -= d.exp.total * 0.25;
        const line = pick([
          'وجد صندوق إمدادات مهجورًا.',
          'تجنّب مجموعة من الحشرات المتحوّلة.',
          'سمع بثًّا قديمًا عبر الراديو.',
          'عبر جسرًا مهدّمًا بصعوبة.',
          'تشارك وجبة مع ناجٍ غريب.',
          'رأى أضواءً في الأفق البعيد.',
        ]);
        d.exp.log.unshift(line);
        if (d.exp.log.length > 4) d.exp.log.length = 4;
        if (!this.offline) this.emit({ type: 'explorerLog', dwellerId: d.id, line });
      }
      if (d.exp.left <= 0) this.resolveExplorer(d);
    }
  }

  resolveExplorer(d) {
    const s = this.s;
    const zone = ZONES.find((z) => z.key === d.exp.zone) || ZONES[0];
    const luck = statOf(d, 'L'), agi = statOf(d, 'A'), end = statOf(d, 'E');
    let caps = Math.round(zone.mult * (16 + d.level * 5 + luck * 2.2 + agi * 1.6) * rnd(0.85, 1.3));
    const loot = { caps, stims: 0, rads: 0, item: null, xp: Math.round(18 + zone.mult * 12) };

    if (Math.random() < 0.35 + luck * 0.02) loot.stims = rndi(1, 2);
    if (Math.random() < 0.3 + luck * 0.015) loot.rads = rndi(1, 2);
    if (Math.random() < 0.3 + luck * 0.03) loot.item = makeItem(Math.random() < 0.55 ? 'weapon' : 'outfit', Math.min(4, Math.ceil(zone.mult) + 1));

    const danger = zone.danger * (1 - Math.min(0.5, end * 0.03));
    let hurt = 0;
    if (Math.random() < danger * 2.2) {
      hurt = Math.round(rnd(12, 30) * zone.mult * 0.6 * (1 - Math.min(0.4, end * 0.025)));
      this.damageDweller(d, hurt);
    }

    s.caps += loot.caps;
    s.stims += loot.stims;
    s.rads += loot.rads;
    if (loot.item) s.items.push(loot.item);
    if (d.state !== 'dead') {
      d.state = 'idle';
      d.exp = null;
      d.happy = clamp(d.happy + 5, 0, 100);
      this.giveXp(d, loot.xp);
      s.stats.explored++;
    } else {
      d.exp = null;
    }
    const result = { id: uid('exp'), dweller: d.name, dwellerId: d.id, zone: zone.name, caps: loot.caps, stims: loot.stims, rads: loot.rads, item: loot.item, xp: loot.xp, hurt, dead: d.state === 'dead', t: s.t };
    if (!s.expResults) s.expResults = [];
    s.expResults.push(result);
    this.progress('explore', 1);
    logMsg(s, `${d.name} عاد من ${zone.name}${result.dead ? '… جثةً صامتة' : ''}.`, 'compass', result.dead ? 'bad' : 'good');
    this.emit({ type: 'exploreReturn', result });
    if (this.offlineReport) this.offlineReport.returned++;
    return result;
  }

  /* ---------- مؤقتات وأحداث دورية ---------- */
  stepTimers(dt) {
    const s = this.s;
    if (this.offline) return;
    s.timers.incident -= dt;
    if (s.timers.incident <= 0) {
      s.timers.incident = rnd(85, 160);
      const candidates = s.rooms.filter((r) => r.built && !r.incident);
      if (candidates.length) {
        const withWorkers = candidates.filter((r) => r.workers.length);
        const r = withWorkers.length && Math.random() < 0.75 ? pick(withWorkers) : pick(candidates);
        const keys = Object.keys(INCIDENTS);
        const pool = [];
        keys.forEach((k) => { for (let i = 0; i < INCIDENTS[k].weight; i++) pool.push(k); });
        this.startIncident(r, pick(pool));
      }
    }

    // وافدون يطرقون البوابة كل فترة إذا كانت السعادة جيدة وهناك مساحة
    s.timers.recruit -= dt;
    if (s.timers.recruit <= 0) {
      s.timers.recruit = rnd(210, 330);
      if (alivePop(s) < popCap(s) && (s.happiness || 0) >= 58 && Math.random() < 0.75) {
        const nd = makeDweller(s, {});
        nd.happy = rnd(62, 80);
        logMsg(s, `${nd.name} وصل إلى بوابة القلعة وطلب الانضمام.`, 'people', 'good');
        this.emit({ type: 'recruit', dwellerId: nd.id });
      }
    }

    // لا نهاية مسدودة: إذا خلت القلعة من الأحياء يصل ناجٍ وحيد
    if (alivePop(s) === 0) {
      s.timers.lone = (s.timers.lone || 45) - dt;
      if (s.timers.lone <= 0) {
        s.timers.lone = 70;
        const nd = makeDweller(s, { happy: 40 });
        nd.hp = Math.round(nd.maxHp * 0.8);
        logMsg(s, `${nd.name} وجد القلعة مهجورة… وأشعل الأضواء من جديد.`, 'crest', 'good');
        this.emit({ type: 'recruit', dwellerId: nd.id, lone: true });
      }
    } else {
      s.timers.lone = 45;
    }

    s.timers.raid -= dt;
    if (s.timers.raid <= 0) {
      if (alivePop(s) >= 5 && !s.raid) this.startRaid();
      else s.timers.raid = 120;
    }
  }

  stepSlow(dt) {
    const s = this.s;
    this.checkAchievements();
    const cap = resCap(s);
    const shortage = s.res.food <= 0.6 || s.res.water <= 0.6;
    const powerOut = s.res.power <= 0.6;
    const radioOn = s.rooms.some((r) => r.type === 'radio' && r.built && r.workers.length);
    let sumHappy = 0;
    let alive = 0;

    for (const d of s.dwellers) {
      if (d.state === 'dead') continue;
      alive++;
      let target = 52;
      if (d.room) target += 18;
      if (d.state === 'exploring') target -= 6;
      if (shortage) target -= 26;
      if (powerOut) target -= 10;
      if (radioOn) target += 7;
      if (d.room) {
        const r = getRoom(s, d.room);
        if (r && r.incident) target -= 18;
      }
      target += Math.min(8, d.level);
      target = clamp(target, 5, 100);
      const diff = target - d.happy;
      d.happy = clamp(d.happy + clamp(diff, -2.4, 2.4) * dt * 0.55, 0, 100);
      sumHappy += d.happy;

      // صحة
      if (shortage && !this.offline) {
        d.hp = Math.max(0, d.hp - 0.04 * dt * 3);
        if (d.hp <= 0) this.damageDweller(d, 0.01);
      } else if (d.hp < d.maxHp && d.state !== 'exploring') {
        const rate = 0.22 + (d.room && ROOMS[getRoom(s, d.room).type].produces === 'stim' ? 0.4 : 0);
        d.hp = Math.min(d.maxHp, d.hp + rate * dt);
      }
      d.happy = clamp(d.happy, 0, 100);
    }

    s.happiness = alive ? sumHappy / alive : 0;
    s.cap = cap;

    // طعام/ماء صفر → استنزاف إضافي
    if (s.res.food <= 0 && s.res.water <= 0 && alive) { /* handled above */ }

    this.progress('pop', 0, true);
    this.checkObjectives();
  }

  /* ---------- الأهداف ---------- */
  progress(kind, amount = 1, absolute = false) {
    const s = this.s;
    for (const q of s.objectives) {
      if (q.done || q.kind !== kind) continue;
      if (kind === 'pop') q.progress = alivePop(s);
      else q.progress += amount;
      if (q.progress >= q.target) this.completeObjective(q);
    }
  }

  completeObjective(q) {
    const s = this.s;
    if (q.done) return;
    q.done = true;
    q.progress = q.target;
    s.caps += q.reward.caps;
    if (q.reward.lunch) s.lunchboxes++;
    logMsg(s, `أُنجزت مهمة: ${q.text} (+${fmt(q.reward.caps)} كابس).`, 'check', 'good');
    s.stats.quests = (s.stats.quests || 0) + 1;
    this.emit({ type: 'questDone', quest: q });
    s.objectives = s.objectives.filter((o) => o.id !== q.id);
    s.objectives.push(makeObjective(s));
  }

  checkObjectives() {
    const s = this.s;
    for (const q of s.objectives) {
      if (q.done) continue;
      if (q.kind === 'pop') {
        q.progress = alivePop(s);
        if (q.progress >= q.target) this.completeObjective(q);
      }
    }
  }

  /* ---------- صناديق الغنائم ---------- */
  openLunchbox() {
    const s = this.s;
    if (s.lunchboxes <= 0) return { ok: false, msg: 'لا توجد صناديق' };
    s.lunchboxes--;
    const pool = ['caps', 'caps', 'stims', 'rads', 'item', 'item', 'dweller', 'lunch'];
    const got = [];
    for (let i = 0; i < 3; i++) {
      const k = pick(pool);
      if (k === 'caps') {
        const c = rndi(90, 280);
        s.caps += c;
        got.push({ kind: 'caps', amount: c, label: `${fmt(c)} كابس`, icon: 'caps' });
      } else if (k === 'stims') {
        const n = rndi(1, 3);
        s.stims += n;
        got.push({ kind: 'stims', amount: n, label: `${n} حقنة علاجية`, icon: 'stim' });
      } else if (k === 'rads') {
        const n = rndi(1, 3);
        s.rads += n;
        got.push({ kind: 'rads', amount: n, label: `${n} مضاد إشعاع`, icon: 'rad' });
      } else if (k === 'item') {
        const it = makeItem(Math.random() < 0.5 ? 'weapon' : 'outfit', 4);
        s.items.push(it);
        got.push({ kind: 'item', item: it, label: it.name, icon: it.kind === 'weapon' ? 'gun' : 'shirt' });
      } else if (k === 'dweller' && alivePop(s) < popCap(s)) {
        const nd = makeDweller(s, { level: rndi(1, 3) });
        nd.happy = 80;
        got.push({ kind: 'dweller', dweller: nd, label: nd.name, icon: 'people' });
      } else {
        const c = rndi(140, 320);
        s.caps += c;
        got.push({ kind: 'caps', amount: c, label: `${fmt(c)} كابس`, icon: 'caps' });
      }
    }
    this.emit({ type: 'lunchbox', got });
    return { ok: true, got };
  }

  takeExpResults() {
    const r = this.s.expResults || [];
    this.s.expResults = [];
    return r;
  }
}
