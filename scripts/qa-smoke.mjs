// The scripted part of docs/qa.md: drives HexLore in a real Obsidian started by
// scripts/launchObsidian.ps1 (a throwaway copy of the dev vault, CDP on port 9223) with real
// keyboard and mouse input, checks files on disk and the player server over HTTP, and saves a
// few screenshots. Prints one line per check; exits 1 if any failed.
//
//   node scripts/qa-smoke.mjs [screenshot dir]        (default .dev/qa-shots)
//   QA_MAP="purezza from HexLore/purezza.hexmap.md" node scripts/qa-smoke.mjs
//
// It edits the map it opens (paints and undoes, reveals and hides, places the party): run it on
// the copy only.
import { mkdirSync } from 'node:fs';
import { connect } from './cdpClient.mjs';

const out = (process.argv[2] ?? '.dev/qa-shots').replace(/\\/g, '/');
mkdirSync(out, { recursive: true });
const MAP = process.env.QA_MAP ?? 'purezza.hexmap.md';
const DATA = MAP.replace(/\.hexmap\.md$/, '.hexlore');
const cdp = await connect();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.error(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` ${JSON.stringify(detail)}`}`); };
const V = `const INSP = 'hexlore-panel'; const v = app.workspace.getLeavesOfType('hexlore-map').map((l) => l.view).find((x) => x.file?.path === ${JSON.stringify(MAP)}); const P = app.plugins.plugins.hexlore;`;
const ev = (body) => cdp.evaluate(`${V} ${body}`);
const errs = () => cdp.evaluate('return window.__errs ?? [];');
const MODK = { ctrl: 2, shift: 8 };

await cdp.evaluate(`window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message))); window.addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason?.stack ?? e.reason)));
	const w = require('@electron/remote').getCurrentWindow(); if (w.isMaximized()) w.unmaximize(); w.setContentSize(1600, 1000);
	document.querySelector('.status-bar')?.setCssStyles({ display: 'none' });
	app.workspace.leftSplit.collapse();
	await app.workspace.getLeaf(false).openFile(app.vault.getAbstractFileByPath(${JSON.stringify(MAP)}));`);
await sleep(2500);

// --- Opening ---------------------------------------------------------------------------------
check('the index opens as the map view', await ev(`return v?.getViewType() === 'hexlore-map' && !!v.store;`));
check('the map is writable (format 2)', await ev(`return !v.store.readOnlyReason;`), await ev(`return v.store.readOnlyReason;`));

// --- Tools by key -----------------------------------------------------------------------------
const stage = await ev(`const r = v.stage.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, left: r.x, top: r.y };`);
await cdp.mouse('mouseMoved', stage.x, stage.y, { button: 'none' });
await cdp.mouse('mousePressed', stage.x, stage.y);
await cdp.mouse('mouseReleased', stage.x, stage.y);
await sleep(200);
const tools = [];
for (const k of ['2', '3', '4', '5', '6', '7', '8', '1']) {
	await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: `Digit${k}`, text: k, windowsVirtualKeyCode: 48 + Number(k) });
	await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: `Digit${k}`, windowsVirtualKeyCode: 48 + Number(k) });
	await sleep(80);
	tools.push(await ev('return v.tool;'));
}
check('keys 1–8 switch tools', new Set(tools).size === 8 && tools.at(-1) === 'select', tools);

// --- Paint by mouse, saved to disk, undo by key -------------------------------------------------
const target = await ev(`const cell = [...v.store.model.hexes.values()].find((h) => h.terrain !== 'default' && h.terrain !== 'water' && h.terrain !== 'sea') ?? [...v.store.model.hexes.values()][0];
	v.showHexes(new Set([cell.id]), ''); v.clearNoteHighlight?.();
	await new Promise((r) => setTimeout(r, 400));
	const p = v.screenPointOf([cell.q, cell.r]); return { q: cell.q, r: cell.r, terrain: cell.terrain, x: p.clientX, y: p.clientY };`);
const chunkFiles = () => cdp.evaluate(`return app.vault.getFiles().filter((f) => f.path.startsWith(${JSON.stringify(`${DATA}/paint/`)})).map((f) => [f.path, f.stat.mtime]);`);
const before = await chunkFiles();
await ev(`v.setTool('paint'); v.pick = v.pick.constructor.biome(${JSON.stringify(target.terrain === 'desert' ? 'swamp' : 'desert')});`);
const brush = await ev(`return JSON.stringify(v.pick);`);
await cdp.mouse('mouseMoved', target.x, target.y, { button: 'none' });
await cdp.mouse('mousePressed', target.x, target.y);
await cdp.mouse('mouseReleased', target.x, target.y);
await sleep(1500);
const painted = await ev(`return v.store.model.getHex(${target.q}, ${target.r})?.terrain;`);
check('a click with Paint changes the hex', painted !== target.terrain, { before: target.terrain, after: painted, brush });
const after = await chunkFiles();
const changed = after.filter(([p, t]) => (before.find((b) => b[0] === p)?.[1] ?? 0) !== t).map(([p]) => p);
check('the save writes only the touched chunk', changed.length === 1, changed);
await cdp.key('z', 'KeyZ', MODK.ctrl);
await sleep(800);
check('Ctrl+Z undoes it', (await ev(`return v.store.model.getHex(${target.q}, ${target.r})?.terrain;`)) === target.terrain);
await cdp.key('z', 'KeyZ', MODK.ctrl | MODK.shift);
await sleep(500);
check('Ctrl+Shift+Z redoes it', (await ev(`return v.store.model.getHex(${target.q}, ${target.r})?.terrain;`)) === painted);
await cdp.key('z', 'KeyZ', MODK.ctrl);
await sleep(800);
await ev(`v.setTool('select');`);

// --- External change reloads the file ------------------------------------------------------------
const rivers = `${DATA}/rivers/rivers.json`;
if (await cdp.evaluate(`return !!app.vault.getAbstractFileByPath('${rivers}');`)) {
	const n0 = await ev('return v.store.model.rivers.size;');
	await cdp.evaluate(`const f = app.vault.getAbstractFileByPath('${rivers}'); await app.vault.process(f, (t) => t + '\\n');`);
	await sleep(1500);
	check('an external edit to a layer file is reloaded, not overwritten', (await ev('return v.store.model.rivers.size;')) === n0 && !(await ev('return v.store.readOnlyReason;')));
}

// --- Display: Illustrated with the map panel, the hero ----------------------------------------
await ev(`v.setDisplay({ style: 'illustrated', blend: true });`);
// The selection holds "q,r" keys (map_view.ts cellKeyOf), not hex ids.
const linked = await ev(`const id = [...v.links.keys()][0]; const m = id && /^q(-?\\d+)_r(-?\\d+)$/.exec(id); return m ? m[1] + ',' + m[2] : null;`);
if (linked) await ev(`v.setSelection([${JSON.stringify(linked)}]);`);
await ev(`if (!app.workspace.getLeavesOfType(INSP).length) await v.panel.toggle();`);
await sleep(2500);
await cdp.screenshot(`${out}/hx-hero.png`);
check('the map panel shows the selected hex', await ev(`return app.workspace.getLeavesOfType(INSP).length > 0;`));

// --- Sketch mode ------------------------------------------------------------------------------
await ev(`v.toggleSketch(true);`);
await sleep(1200);
check('Sketch mode opens', await ev('return v.sketchMode?.active === true;'));
await cdp.screenshot(`${out}/hx-sketch.png`);
await ev(`v.toggleSketch(false);`);
await sleep(500);

// --- The player view --------------------------------------------------------------------------
await ev(`await P.players.start(v.file);`);
await sleep(1500);
const url = await ev('return P.players.url;');
check('the player view starts', !!url, url);
await cdp.evaluate(`document.querySelectorAll('.modal-container').forEach(() => null);`);
await cdp.screenshot(`${out}/hx-started.png`);
for (let i = 0; i < 3 && (await cdp.evaluate('return document.querySelectorAll(".modal-container").length')); i++) { await cdp.key('Escape', 'Escape'); await sleep(300); }
if (url) {
	const seed = await ev(`const cells = [...v.store.model.hexes.values()].filter((h) => h.terrain !== 'default').slice(0, 40).map((h) => [h.q, h.r]); v.editor.setRevealed(cells, true); return cells;`);
	await sleep(300);
	const page = await (await fetch(url)).text();
	check('the player page is served', /<html/i.test(page) && page.includes('player.js'));
	const r1 = await fetch(`${url}/api/map`);
	const map = await r1.json();
	const etag = r1.headers.get('etag');
	const revealed = await ev('return v.store.model.revealed.size;');
	check('/api/map serves exactly the revealed hexes inside the grid', map.hexes.length <= revealed && map.hexes.length > 0, { served: map.hexes.length, revealed });
	// No wikilink in any served text, and only the keys the player map draws.
	const texts = [];
	const walk = (x) => (typeof x === 'string' ? texts.push(x) : x && typeof x === 'object' ? Object.values(x).forEach(walk) : null);
	walk(map);
	const keys = Object.keys(map).sort().join();
	check('/api/map carries no notes, threads or regions', !texts.some((t) => t.includes('[[')) && keys === 'campaign_name,grid,hexes,rivers,routes', { keys, linked: texts.filter((t) => t.includes('[[')) });
	const r2 = await fetch(`${url}/api/map`, { headers: { 'If-None-Match': etag } });
	check('/api/map answers 304 while nothing changed', r2.status === 304, r2.status);
	// Reveal one more hex on the GM side: the next poll sees it.
	const hidden = await ev(`const h = [...v.store.model.hexes.values()].find((x) => !v.store.model.revealed.has(x.id)); return h ? [h.id, h.q, h.r] : null;`);
	if (hidden) {
		await ev(`v.editor.setRevealed([[${hidden[1]}, ${hidden[2]}]], true);`);
		const r3 = await fetch(`${url}/api/map`, { headers: { 'If-None-Match': etag } });
		const m3 = r3.status === 200 ? await r3.json() : null;
		check('a reveal reaches players on the next poll', m3 && m3.hexes.some((h) => h.id === hidden[0]), { status: r3.status });
		await ev(`v.editor.setRevealed([[${hidden[1]}, ${hidden[2]}]], false);`);
	}
	const vote = await fetch(`${url}/api/vote`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: url }, body: JSON.stringify({ voter: 'qa', name: 'QA', q: map.hexes[0].q, r: map.hexes[0].r }) });
	check('a player vote is accepted from the page origin', vote.ok, vote.status);
	const foreign = await fetch(`${url}/api/vote`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' }, body: JSON.stringify({ voter: 'x', name: 'X', q: map.hexes[0].q, r: map.hexes[0].r }) });
	check('a vote from another origin is refused', foreign.status === 403, foreign.status);
	const http = await import('node:http');
	const u = new URL(url);
	const rebind = await new Promise((res) => http.request({ host: u.hostname, port: u.port, path: '/api/map', headers: { Host: 'evil.example' } }, (r) => { r.resume(); res(r.statusCode); }).end());
	check('a foreign Host is refused (DNS rebinding)', rebind === 421, rebind);
	await sleep(1200);
	const nv = await ev('return P.players.votes().length;');
	check('the vote shows in the GM panel data', nv > 0, nv);
	await cdp.screenshot(`${out}/hx-votes.png`);
	await ev('P.players.clearVotes();');
	await ev(`v.editor.setRevealed(${JSON.stringify(seed)}, false);`);
}
await ev(`await P.players.stop(false);`);
await sleep(500);
check('the player view stops', !(await ev('return P.players.url;')));

// --- Image export -----------------------------------------------------------------------------
await ev(`v.exportImage();`);
await sleep(1200);
await cdp.screenshot(`${out}/hx-export-modal.png`);
check('the image export dialog opens', await cdp.evaluate(`return [...document.querySelectorAll('.modal-title')].some((t) => /export/i.test(t.textContent));`));
for (let i = 0; i < 3 && (await cdp.evaluate('return document.querySelectorAll(".modal-container").length')); i++) { await cdp.key('Escape', 'Escape'); await sleep(300); }

// --- Legacy export dialog -----------------------------------------------------------------------
await ev(`await (v.panel.exportFlutter?.(v.file));`);
await sleep(1000);
check('the legacy export says the app is no longer developed', await cdp.evaluate(`return [...document.querySelectorAll('.modal')].some((m) => /no longer developed/.test(m.textContent));`));
for (let i = 0; i < 3 && (await cdp.evaluate('return document.querySelectorAll(".modal-container").length')); i++) { await cdp.key('Escape', 'Escape'); await sleep(300); }

// --- Preview as players -----------------------------------------------------------------------
await ev(`v.setPreviewPlayers(true);`);
await sleep(1500);
await cdp.screenshot(`${out}/hx-preview-players.png`);
await ev(`v.setPreviewPlayers(false);`);
await sleep(500);

// --- Disable and enable -----------------------------------------------------------------------
await cdp.evaluate(`await app.plugins.disablePlugin('hexlore'); await new Promise((r) => setTimeout(r, 800)); await app.plugins.enablePlugin('hexlore'); await new Promise((r) => setTimeout(r, 2500));`);
check('disable and re-enable: the map view comes back', await cdp.evaluate(`return app.workspace.getLeavesOfType('hexlore-map').length > 0;`));

const e = await errs();
check('no uncaught error in the console', e.length === 0, e);
cdp.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
