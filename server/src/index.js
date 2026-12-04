// MILCASE Gifts — mini server (Cloudflare Worker + Durable Objects)
// Баланс, инвентарь и все розыгрыши считаются здесь, а не в браузере игрока.
// Пополнений за деньги нет. Вывод — только подарков из наличия (склад задаёт админ), по заявке, решение принимает админ.
import GAME from './game.json';

const CASES = {}; GAME.cases.forEach(c => CASES[c.id] = c);
const ITEMS = GAME.items; const POOL = Object.keys(ITEMS);
const price = id => ITEMS[id].p;
const COLS = [...new Set(POOL.map(id => ITEMS[id].col))].sort();
const COLNAME = {}; POOL.forEach(id => COLNAME[ITEMS[id].col] = ITEMS[id].cn);
const RTP = 0.9;
const BOTS = ['Алекс','Mira','ton_whale','Кирилл','Neo','pepe_fan','Даша','Viktor','Lucky7','Саня','CryptoCat','Мила'];
const DEF_SETTINGS = { start: 150, cdDays: 7 };

const rand = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53; };
const uid = () => Date.now().toString(36) + Math.floor(rand() * 1e9).toString(36);
const r2 = v => Math.round(v * 100) / 100;
function solveW(vals, target) {
  const vmin = Math.min(...vals), vmax = Math.max(...vals);
  target = Math.min(vmax * .999, Math.max(vmin * 1.001, target));
  const ev = a => { let s = 0, e = 0; for (const v of vals) { const w = Math.pow(v / vmin, -a); s += w; e += w * v; } return e / s; };
  let lo = -8, hi = 14; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; ev(m) > target ? lo = m : hi = m; }
  const a = (lo + hi) / 2, w = vals.map(v => Math.pow(v / vmin, -a)), t = w.reduce((x, y) => x + y, 0); return w.map(x => x / t);
}
const pickW = (items, w) => { let r = rand(); for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; };

/* ---------- helpers ---------- */
const enc = new TextEncoder();
async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg))); }
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
async function sha(s) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))); }
const TG_PUB = 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const b64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); return Uint8Array.from(b, c => c.charCodeAt(0)); };
function parsePairs(initData, plusAsSpace) {
  return initData.split('&').filter(Boolean).map(kv => { const i = kv.indexOf('='); const k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1); const d = x => decodeURIComponent(plusAsSpace ? x.replace(/\+/g, ' ') : x); return [d(k), d(v)]; });
}
// returns {user} or {reason}
async function verifyInit(initData, tokenRaw, botIdRaw) {
  if (!initData) return { reason: 'no_init_data' };
  const token = String(tokenRaw || '').trim();
  const botId = String(botIdRaw || token.split(':')[0] || '').trim();
  let reason = 'bad_hash';
  for (const plus of [true, false]) {
    let pairs; try { pairs = parsePairs(initData, plus); } catch (e) { reason = 'bad_encoding'; continue; }
    const f = Object.fromEntries(pairs); const hash = f.hash; const age = Date.now() / 1000 - Number(f.auth_date || 0);
    if (age > 7 * 86400) return { reason: 'expired' };
    let ok = false;
    if (hash && token) {
      const dcs = pairs.filter(([k]) => k !== 'hash').sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => k + '=' + v).join('\n');
      const secret = await hmac('WebAppData', token); ok = hex(await hmac(secret, dcs)) === hash;
    }
    if (!ok && f.signature && botId) {
      try {
        const dcs = botId + ':WebAppData\n' + pairs.filter(([k]) => k !== 'hash' && k !== 'signature').sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => k + '=' + v).join('\n');
        const key = await crypto.subtle.importKey('raw', unhex(TG_PUB), { name: 'Ed25519' }, false, ['verify']);
        ok = await crypto.subtle.verify({ name: 'Ed25519' }, key, b64u(f.signature), enc.encode(dcs));
        if (!ok) reason = 'bad_signature';
      } catch (e) { reason = 'sig_error'; }
    }
    if (ok) { try { return { user: JSON.parse(f.user) }; } catch (e) { return { reason: 'no_user' }; } }
  }
  return { reason };
}
const cors = env => ({ 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' });
const J = (env, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(env) } });
async function tg(env, method, body) { const r = await fetch(`https://api.telegram.org/bot${String(env.BOT_TOKEN || '').trim()}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.json().catch(() => ({})); }
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const gname = id => `${ITEMS[id].cn} #${ITEMS[id].num}`;
const fmt = v => (Math.round(v * 10) / 10).toLocaleString('ru-RU');
const who = u => u.username ? '@' + u.username : `<a href="tg://user?id=${u.id}">${esc([u.first_name, u.last_name].filter(Boolean).join(' ') || u.id)}</a>`;
const adminStub = env => env.ADMIN.get(env.ADMIN.idFromName('admin'));
const userStub = (env, id) => env.USER.get(env.USER.idFromName(String(id)));
async function call(stub, action, args = {}) { const r = await stub.fetch('https://do/' + action, { method: 'POST', body: JSON.stringify(args) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Ошибка'); return j; }

/* ---------- worker ---------- */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(env) });
    try {
      if (url.pathname === '/') return new Response('MILCASE Gifts server: ok');
      if (url.pathname === '/setup') {
        if (!env.ADMIN_CODE || url.searchParams.get('code') !== env.ADMIN_CODE) return new Response('forbidden', { status: 403 });
        const secret = (await sha('wh' + String(env.BOT_TOKEN || '').trim())).slice(0, 48);
        const r = await tg(env, 'setWebhook', { url: url.origin + '/tg', secret_token: secret, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
        return new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } });
      }
      if (url.pathname === '/tg' && req.method === 'POST') {
        const secret = (await sha('wh' + String(env.BOT_TOKEN || '').trim())).slice(0, 48);
        if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== secret) return new Response('forbidden', { status: 403 });
        await bot(env, await req.json()); return new Response('ok');
      }
      if (url.pathname.startsWith('/api/') && req.method === 'POST') {
        const body = await req.json().catch(() => ({}));
        const vr = await verifyInit(body.initData, env.BOT_TOKEN, env.BOT_ID); const user = vr.user;
        if (!user) return J(env, { error: 'Не удалось проверить вход через Telegram (код: ' + vr.reason + '). Откройте игру кнопкой «Играть» в @milcase_gifts_bot' }, 401);
        const action = url.pathname.slice(5);
        const admin = adminStub(env); const settings = await call(admin, 'settings');
        const u = userStub(env, user.id);
        const meta = { id: user.id, username: user.username || '', name: [user.first_name, user.last_name].filter(Boolean).join(' ') };
        if (action === 'withdraw') return J(env, await withdraw(env, admin, u, meta, body, settings));
        if (!['state', 'open', 'sell', 'upgrade', 'contract', 'battle'].includes(action)) return J(env, { error: 'unknown' }, 404);
        const res = await call(u, action, { ...body, initData: undefined, settings, meta });
        res.stock = (await call(admin, 'stock')).stock; res.settings = settings;
        return J(env, res);
      }
      return new Response('not found', { status: 404 });
    } catch (e) { return J(env, { error: e.message || 'Ошибка сервера' }, 400); }
  }
};

async function withdraw(env, admin, u, meta, body, settings) {
  const st = await call(u, 'state', { settings, meta });
  const it = st.state.inv.find(x => x.u === body.u); if (!it) throw new Error('Подарок не найден в инвентаре');
  const cd = settings.cdDays * 86400e3; const left = (st.state.lastWd || 0) + cd - Date.now();
  if (left > 0) throw new Error(`Следующий вывод через ${Math.ceil(left / 3600e3)} ч`);
  const col = ITEMS[it.id].col;
  await call(admin, 'reserve', { col });
  let res;
  try { res = await call(u, 'wdReserve', { u: body.u, cd }); }
  catch (e) { await call(admin, 'release', { col }); throw e; }
  const rq = await call(admin, 'addReq', { user: meta, item: it, col, price: price(it.id) });
  const a = await call(admin, 'adminChat');
  if (a.chat) {
    const text = `<b>Заявка на вывод #${rq.id}</b>\nИгрок: ${who(meta)} (id ${meta.id})\nПодарок: <b>${esc(gname(it.id))}</b>\nЦена floor: ${fmt(price(it.id))} TON\nВыбит: ${new Date(it.t).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })} МСК\nСклад ${esc(COLNAME[col])}: осталось ${rq.left}`;
    const m = await tg(env, 'sendMessage', { chat_id: a.chat, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: 'Выдал', callback_data: 'ok:' + rq.id }, { text: 'Отклонить', callback_data: 'no:' + rq.id }]] } });
    if (m.ok) await call(admin, 'setReq', { id: rq.id, msg: m.result.message_id });
  }
  const s2 = await call(u, 'state', { settings, meta });
  return { ok: true, req: rq.id, state: s2.state, stock: (await call(admin, 'stock')).stock, settings };
}

async function bot(env, up) {
  const admin = adminStub(env);
  if (up.callback_query) {
    const q = up.callback_query; const a = await call(admin, 'adminChat');
    if (String(q.from.id) !== String(a.chat)) return tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Только для админа' });
    const [kind, id] = String(q.data || '').split(':');
    const r = await call(admin, 'getReq', { id }); const rq = r.req;
    if (!rq || rq.status !== 'pending') return tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Заявка уже обработана' });
    const u = userStub(env, rq.user.id);
    if (kind === 'ok') { await call(u, 'wdDone', { u: rq.item.u }); await call(admin, 'setReq', { id, status: 'done' }); tg(env, 'sendMessage', { chat_id: rq.user.id, text: `Подарок ${gname(rq.item.id)} отправлен. Проверьте раздел «Подарки» в профиле Telegram.` }); }
    else { await call(u, 'wdRestore', { u: rq.item.u }); await call(admin, 'release', { col: rq.col }); await call(admin, 'setReq', { id, status: 'rejected' }); tg(env, 'sendMessage', { chat_id: rq.user.id, text: `Заявка на вывод ${gname(rq.item.id)} отклонена, подарок вернулся в инвентарь.` }); }
    await tg(env, 'editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [[{ text: kind === 'ok' ? 'Выдано' : 'Отклонено', callback_data: 'x' }]] } });
    return tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: kind === 'ok' ? 'Отмечено как выдано' : 'Отклонено, подарок вернулся игроку' });
  }
  const m = up.message; if (!m || !m.text) return;
  const chat = m.chat.id, text = m.text.trim(), [cmd, ...args] = text.split(/\s+/);
  const reply = (t, extra = {}) => tg(env, 'sendMessage', { chat_id: chat, text: t, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });
  const a = await call(admin, 'adminChat'); const isAdmin = String(a.chat) === String(m.from.id);
  if (cmd === '/start') return reply('<b>MILCASE Gifts</b>\nКейсы с NFT-подарками Telegram: апгрейды, батлы, контракты.\nВыбитые подарки, которые есть в наличии, можно вывести по заявке.', { reply_markup: { inline_keyboard: [[{ text: 'Играть', web_app: { url: env.SITE_URL } }]] } });
  if (cmd === '/admin') { if (args[0] && env.ADMIN_CODE && args[0] === env.ADMIN_CODE) { await call(admin, 'setAdmin', { chat: m.from.id }); return reply('Готово: заявки на вывод будут приходить сюда. /help — команды админа.'); } return; }
  if (!isAdmin) return;
  if (cmd === '/help') return reply('<b>Команды админа</b>\n/stock — склад\n/stock Коллекция N — задать остаток (пример: /stock PlushPepe 2)\n/reqs — заявки в ожидании\n/startbal N — стартовый баланс новых игроков\n/cooldown D — дней между выводами одного игрока\n/cols — коды коллекций');
  if (cmd === '/cols') return reply(COLS.map(c => `${c} — ${esc(COLNAME[c])}`).join('\n'));
  if (cmd === '/stock') {
    if (args.length >= 2) { const col = COLS.find(c => c.toLowerCase() === args[0].toLowerCase()); const n = parseInt(args[1]); if (!col || !(n >= 0)) return reply('Не понял. Пример: /stock PlushPepe 2 (коды: /cols)'); await call(admin, 'setStock', { col, n }); }
    const s = (await call(admin, 'stock')).stock; const lines = Object.entries(s).filter(([, n]) => n > 0).map(([c, n]) => `${esc(COLNAME[c] || c)}: ${n}`);
    return reply('<b>Склад</b>\n' + (lines.join('\n') || 'пусто — вывод сейчас недоступен ни для одного подарка'));
  }
  if (cmd === '/reqs') { const r = await call(admin, 'pending'); return reply(r.list.length ? r.list.map(q => `#${q.id} ${who(q.user)} — ${esc(gname(q.item.id))}`).join('\n') : 'Заявок нет'); }
  if (cmd === '/startbal') { const n = Number(args[0]); if (!(n >= 0)) return reply('Пример: /startbal 50'); await call(admin, 'setSettings', { start: n }); return reply(`Стартовый баланс новых игроков: ${n} TON`); }
  if (cmd === '/cooldown') { const n = Number(args[0]); if (!(n >= 0)) return reply('Пример: /cooldown 7'); await call(admin, 'setSettings', { cdDays: n }); return reply(`Между выводами одного игрока: ${n} дн.`); }
}

/* ---------- Durable Objects ---------- */
export class UserDO {
  constructor(state) { this.st = state.storage; }
  async fetch(req) {
    const action = new URL(req.url).pathname.slice(1); const a = await req.json();
    let s = await this.st.get('s');
    if (!s) s = { bal: a.settings ? a.settings.start : 150, inv: [], pend: {}, lastWd: 0, cs: { opened: 0, spent: 0, won: 0, best: null, uw: 0, ul: 0, bw: 0, bl: 0, con: 0, sold: 0 }, created: Date.now() };
    if (a.meta) s.meta = a.meta;
    const add = id => { const it = { u: uid(), id, t: Date.now() }; s.inv.unshift(it); if (!s.cs.best || price(id) > price(s.cs.best)) s.cs.best = id; return it; };
    const take = us => { const set = new Set(us); const got = s.inv.filter(x => set.has(x.u)); if (got.length !== set.size) throw new Error('Подарок не найден'); s.inv = s.inv.filter(x => !set.has(x.u)); return got; };
    const ok = async (extra = {}) => { await this.st.put('s', s); const { meta, ...pub } = s; return new Response(JSON.stringify({ state: pub, ...extra })); };
    try {
      if (action === 'state') return ok();
      if (action === 'open') {
        const c = CASES[a.case]; const n = Math.max(1, Math.min(5, a.n | 0)); if (!c) throw new Error('Нет такого кейса');
        const cost = r2(c.price * n); if (s.bal < cost) throw new Error('Недостаточно TON на балансе');
        s.bal = r2(s.bal - cost); s.cs.opened += n; s.cs.spent = r2(s.cs.spent + cost);
        const wins = []; for (let i = 0; i < n; i++) { const id = pickW(c.items, c.w); wins.push(add(id)); s.cs.won = r2(s.cs.won + price(id)); }
        return ok({ wins });
      }
      if (action === 'sell') { const got = take(a.us || []); const v = r2(got.reduce((x, it) => x + price(it.id), 0)); s.bal = r2(s.bal + v); s.cs.sold = r2(s.cs.sold + v); return ok({ sold: v }); }
      if (action === 'upgrade') {
        const us = (a.us || []).slice(0, 6); if (!us.length) throw new Error('Выберите ставку'); if (!ITEMS[a.target]) throw new Error('Нет такой цели');
        const stake = s.inv.filter(x => us.includes(x.u)).reduce((x, it) => x + price(it.id), 0);
        if (price(a.target) <= stake) throw new Error('Цель должна быть дороже ставки');
        take(us); const chance = Math.min(.75, stake / price(a.target) * RTP); const win = rand() < chance;
        let item = null; if (win) { item = add(a.target); s.cs.uw++; } else s.cs.ul++;
        return ok({ win, chance, item });
      }
      if (action === 'contract') {
        const us = a.us || []; if (us.length < 3 || us.length > 10) throw new Error('Нужно от 3 до 10 подарков');
        const got = take(us); const sv = got.reduce((x, it) => x + price(it.id), 0);
        let cand = POOL.filter(id => price(id) >= sv * .25 && price(id) <= sv * 4); if (cand.length < 2) cand = POOL;
        const id = pickW(cand, solveW(cand.map(price), sv * RTP)); const item = add(id); s.cs.con++;
        return ok({ item, sum: sv });
      }
      if (action === 'battle') {
        const ids = (a.cases || []).slice(0, 6).filter(id => CASES[id]); const n = Math.max(2, Math.min(4, a.n | 0)); if (!ids.length) throw new Error('Добавьте кейсы');
        const cost = r2(ids.reduce((x, id) => x + CASES[id].price, 0)); if (s.bal < cost) throw new Error('Недостаточно TON на балансе');
        s.bal = r2(s.bal - cost);
        const bots = [...BOTS].sort(() => rand() - .5).slice(0, n - 1);
        const rounds = ids.map(id => Array.from({ length: n }, () => pickW(CASES[id].items, CASES[id].w)));
        const tot = Array.from({ length: n }, (_, p) => rounds.reduce((x, r) => x + price(r[p]), 0));
        const mx = Math.max(...tot); const top = tot.map((t, i) => t === mx ? i : -1).filter(i => i >= 0); const winner = top[Math.floor(rand() * top.length)];
        let items = []; if (winner === 0) { items = rounds.flat().map(add); s.cs.bw++; } else s.cs.bl++;
        return ok({ rounds, bots, winner, items, cost });
      }
      if (action === 'wdReserve') {
        const it = s.inv.find(x => x.u === a.u); if (!it) throw new Error('Подарок не найден в инвентаре');
        if ((s.lastWd || 0) + (a.cd || 0) > Date.now()) throw new Error('Вывод пока недоступен');
        take([a.u]); s.pend[a.u] = { ...it, at: Date.now() }; s.lastWd = Date.now(); return ok();
      }
      if (action === 'wdRestore') { const it = s.pend[a.u]; if (it) { delete s.pend[a.u]; s.inv.unshift({ u: it.u, id: it.id, t: it.t }); s.lastWd = 0; } return ok(); }
      if (action === 'wdDone') { const it = s.pend[a.u]; if (it) { delete s.pend[a.u]; s.done = (s.done || []); s.done.unshift({ id: it.id, t: Date.now() }); s.done = s.done.slice(0, 50); } return ok(); }
      throw new Error('unknown');
    } catch (e) { return new Response(JSON.stringify({ error: e.message }), { status: 400 }); }
  }
}

export class AdminDO {
  constructor(state) { this.st = state.storage; }
  async fetch(req) {
    const action = new URL(req.url).pathname.slice(1); const a = await req.json();
    const g = async (k, d) => (await this.st.get(k)) ?? d;
    const R = o => new Response(JSON.stringify(o));
    try {
      if (action === 'settings') return R({ ...DEF_SETTINGS, ...(await g('settings', {})) });
      if (action === 'setSettings') { const s = { ...(await g('settings', {})) }; if (a.start != null) s.start = a.start; if (a.cdDays != null) s.cdDays = a.cdDays; await this.st.put('settings', s); return R({ ok: 1 }); }
      if (action === 'stock') return R({ stock: await g('stock', {}) });
      if (action === 'setStock') { const s = await g('stock', {}); s[a.col] = a.n; await this.st.put('stock', s); return R({ ok: 1 }); }
      if (action === 'reserve') { const s = await g('stock', {}); if (!(s[a.col] > 0)) throw new Error('Этого подарка сейчас нет в наличии для вывода'); s[a.col]--; await this.st.put('stock', s); return R({ left: s[a.col] }); }
      if (action === 'release') { const s = await g('stock', {}); s[a.col] = (s[a.col] || 0) + 1; await this.st.put('stock', s); return R({ ok: 1 }); }
      if (action === 'adminChat') return R({ chat: await g('admin', null) });
      if (action === 'setAdmin') { await this.st.put('admin', a.chat); return R({ ok: 1 }); }
      if (action === 'addReq') { const id = (await g('seq', 0)) + 1; await this.st.put('seq', id); const s = await g('stock', {}); const rq = { id, user: a.user, item: a.item, col: a.col, price: a.price, t: Date.now(), status: 'pending' }; await this.st.put('rq:' + id, rq); return R({ id, left: s[a.col] || 0 }); }
      if (action === 'getReq') return R({ req: await g('rq:' + a.id, null) });
      if (action === 'setReq') { const rq = await g('rq:' + a.id, null); if (rq) { if (a.status) rq.status = a.status; if (a.msg) rq.msg = a.msg; await this.st.put('rq:' + a.id, rq); } return R({ ok: 1 }); }
      if (action === 'pending') { const m = await this.st.list({ prefix: 'rq:' }); return R({ list: [...m.values()].filter(q => q.status === 'pending') }); }
      throw new Error('unknown');
    } catch (e) { return new Response(JSON.stringify({ error: e.message }), { status: 400 }); }
  }
}
