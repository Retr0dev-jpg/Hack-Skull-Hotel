/* Skull Hotel overlay: ESP (contaminated rooms, entity type, hiding spot) + mods menu.
 * Reads the zustand stores and the R3F state (window.__SH.r3f) exposed by the main.js patch (see Install.ps1);
 * window.__SH.speed / window.__SH.noclip are read by the patched movement code. */
(function () {
	'use strict';

	const SH = (window.__SH = window.__SH || {});

	const CONFIG = {
		toggleKey: 'F8', // KeyboardEvent.code
		emptyRoomsKey: 'F9',
		modsKey: 'F7',
		refreshMs: 200,
	};

	const AUTHOR = 'Retr0dev-jpg';

	const STORAGE_VISIBLE = 'skullhack_visible';
	const STORAGE_EMPTY = 'skullhack_show_empty';
	const STORAGE_MODS = 'skullhack_mods';

	const SPEEDS = [0.5, 1, 1.5, 2, 3, 5];
	const FULLBRIGHT = [
		{ label: 'OFF', ambient: 0 },
		{ label: 'LOW', ambient: 0.5 },
		{ label: 'MID', ambient: 1.2 },
		{ label: 'MAX', ambient: 2.5 },
	];
	const LETHAL_STATES = new Set(['run', 'chase']);
	const HIDDEN_Y = 10;

	const RANGES = {
		speed: { key: 'speedIndex', values: SPEEDS, fallback: SPEEDS.indexOf(1), format: (v) => 'x' + v.toFixed(1) },
		fullbright: { key: 'fullbrightIndex', values: FULLBRIGHT, fallback: 0, format: (v) => v.label },
	};

	const MENU = [
		{ id: 'god', label: 'GOD MODE', kind: 'toggle' },
		{ id: 'noEntity', label: 'NO ENTITY', kind: 'toggle' },
		{ id: 'noclip', label: 'NOCLIP', kind: 'toggle' },
		{ id: 'speed', label: 'SPEED', kind: 'range' },
		{ id: 'torch', label: 'TORCH LOCK', kind: 'toggle' },
		{ id: 'roomLights', label: 'ROOM LIGHTS ON', kind: 'toggle' },
		{ id: 'fullbright', label: 'FULLBRIGHT', kind: 'range' },
		{ id: 'kill', label: 'KILL ENTITY', kind: 'action' },
		{ id: 'cleanRoom', label: 'CLEAN THIS ROOM', kind: 'action' },
		{ id: 'cleanAll', label: 'CLEAN ALL ROOMS', kind: 'action' },
	];

	const TYPES = {
		hideout: { label: 'HIDEOUT', level: 'warn', hint: 'Nascosto: scoprilo da lontano, non avvicinarti.' },
		landmine: { label: 'LANDMINE', level: 'crit', hint: 'Agguato: scatta se entri nella sua zona.' },
		claymore: { label: 'CLAYMORE', level: 'crit', hint: 'Esce di scatto: richiudi subito anta/tenda.' },
		hunter: { label: 'HUNTER', level: 'crit', hint: 'Ti caccia: esci e chiudi la porta.' },
		sonar: { label: 'SONAR', level: 'info', hint: 'Si sente: ascolta prima di aprire.' },
		raid: { label: 'RAID', level: 'warn', hint: 'Arriva bussando: nasconditi al segnale.' },
	};

	const SPOTS = {
		underBed: ['Sotto il letto', 'Si nascondeva sotto il letto.'],
		underBedsheets: ['Sotto le lenzuola / il letto', 'Si nascondeva sotto il letto.'],
		bathroomVent: ['Ventilazione del bagno', 'Si nascondeva nella ventilazione del bagno.'],
		roomVent: ['Ventilazione della camera', 'Si nascondeva nella ventilazione.'],
		bedBasket: ['Cesto biancheria vicino al letto', 'Si nascondeva nel cesto della biancheria vicino al letto.'],
		windowBasket: ['Mobile TV (a destra della TV)', 'Si nascondeva nel vano del mobile TV.'],
		hideoutMirror: ['Riflesso dello specchio', 'Ispeziona attentamente i riflessi.'],
		behindDoor: ['Dietro la porta', 'Guarda sempre prima di chiudere.'],
		footWindow: ['Dietro la tenda (piedi visibili)', 'I suoi piedi erano visibili sotto la tenda.'],
		bathCeiling: ['Soffitto sopra la vasca', 'Si nascondeva sul soffitto.'],
		servingCart: ['Nel carrello di servizio', 'Si nascondeva nel carrello di servizio.'],
		belowTV: ['Sotto la TV', 'Si nascondeva sotto la TV.'],
		landmineMirror: ['Nello specchio del bagno', 'Si nascondeva nello specchio.'],
		nearWindow: ['Accanto al divano', 'Si nascondeva accanto al divano.'],
		ceilingCornerCouch: ['Soffitto sopra il divano', 'Era sul soffitto sopra il divano.'],
		behindCouch: ['Dietro il divano', 'Si nascondeva dietro il divano.'],
		behindDesk: ['Dietro la scrivania', 'Si nascondeva dietro la scrivania.'],
		insideDesk: ['Sotto la scrivania', 'Si nascondeva sotto la scrivania.'],
		ceilingCenter: ['Soffitto, centro stanza', 'Controlla ovunque prima di avanzare.'],
		openedDesk: ['Dentro la scrivania', 'Si nascondeva dentro la scrivania.'],
		behindServingCart: ['Dietro il carrello di servizio', 'Si nascondeva dietro il carrello di servizio.'],
		bathroomCorner: ['Angolo del bagno', "Si nascondeva nell'angolo."],
		sonarBathroom: ['In bagno', 'Non aprire la porta del bagno se senti rumori (clic destro / Y per ascoltare).'],
		claymoreBath: ['Vasca, dietro la tenda', 'Chiudi rapidamente le tende prima che esca.'],
		claymoreDesk: ['Dentro la scrivania (anta)', 'Chiudi rapidamente la porta della scrivania.'],
		claymoreNightstand: ['Dentro il comodino (anta)', 'Chiudi rapidamente la porta del comodino.'],
		claymoreWindow: ['Dietro la tenda della finestra', 'Chiudi rapidamente le tende prima che esca.'],
		hunterLivingRoom: ['Soggiorno, contro il muro', 'Esci rapidamente e chiudi la porta.'],
		hunterCeilingLivingRoom: ['Soggiorno, sul soffitto', 'Esci rapidamente e chiudi la porta.'],
		hunterNightstand: ['Vicino al comodino', 'Esci rapidamente e chiudi la porta.'],
		hunterWindow: ['Dietro la finestra', 'Esci rapidamente e chiudi la porta.'],
		firstHunter: ['Soggiorno, contro il muro', 'Esci rapidamente e chiudi la porta.'],
		raidBottles: ['Da fuori (bussa) - bottiglie', 'Se senti bussare, nasconditi.'],
		raidTV: ['Da fuori - segnale: TV accesa', 'Se la TV si accende da sola, nasconditi.'],
		raidRadio: ['Da fuori - segnale: radio accesa', 'Se la radio si accende da sola, nasconditi.'],
		raidInscriptions: ['Da fuori - segnale: scritte di sangue', 'Se vedi iscrizioni di sangue, nasconditi.'],
		raidFood: ['Da fuori (bussa) - cibo', 'Se senti bussare, nasconditi.'],
	};

	// ---------- persistence ----------

	const readFlag = (key, fallback) => {
		try {
			const v = localStorage.getItem(key);
			return v === null ? fallback : v === '1';
		} catch (_e) {
			return fallback;
		}
	};
	const writeFlag = (key, value) => {
		try {
			localStorage.setItem(key, value ? '1' : '0');
		} catch (_e) {}
	};
	const readMods = () => {
		const defaults = { god: false, noEntity: false, noclip: false, torch: false, roomLights: false };
		for (const r of Object.values(RANGES)) defaults[r.key] = r.fallback;
		try {
			const parsed = JSON.parse(localStorage.getItem(STORAGE_MODS) || '{}');
			const mods = { ...defaults, ...parsed };
			for (const r of Object.values(RANGES)) {
				if (!(Number.isInteger(mods[r.key]) && mods[r.key] >= 0 && mods[r.key] < r.values.length)) mods[r.key] = r.fallback;
			}
			return mods;
		} catch (_e) {
			return defaults;
		}
	};

	let visible = readFlag(STORAGE_VISIBLE, true);
	let showEmpty = readFlag(STORAGE_EMPTY, false);
	const mods = readMods();
	let menuOpen = false;
	let menuIndex = 0;
	let toast = null; // { text, level, until }
	let panel = null;
	let lastSignature = '';
	let monsterGuardAttached = false;
	let gameGuardAttached = false;

	function saveMods() {
		try {
			localStorage.setItem(STORAGE_MODS, JSON.stringify(mods));
		} catch (_e) {}
		applyMovementMods();
		applyLightMods();
	}

	function applyMovementMods() {
		SH.speed = SPEEDS[mods.speedIndex];
		SH.noclip = !!mods.noclip;
	}

	// ---------- helpers ----------

	const escapeHtml = (s) =>
		String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

	const prettifyKey = (key) =>
		String(key)
			.replace(/_\d+$/, '')
			.replace(/([A-Z])/g, ' $1')
			.replace(/^./, (c) => c.toUpperCase());

	const pad2 = (n) => String(n).padStart(2, '0');

	const getApi = (name) => {
		const s = SH[name];
		return s && typeof s.getState === 'function' && typeof s.setState === 'function' ? s : null;
	};
	const getStore = (name) => {
		const api = getApi(name);
		return api ? api.getState() : null;
	};

	function showToast(text, level = 'ok') {
		toast = { text, level, until: Date.now() + 2500 };
		lastSignature = '';
		render();
	}

	function collectRooms(game) {
		const entries = Object.entries(game.seedData || {});
		return entries.map(([key, data], index) => {
			const baseKey = (data && data.baseKey) || key;
			const type = data && data.type;
			const isEmpty = !type || type === 'empty' || !TYPES[type];
			const spot = SPOTS[baseKey];
			return {
				door: index + 1,
				index,
				type,
				isEmpty,
				baseKey,
				where: spot ? spot[0] : prettifyKey(baseKey),
				tip: spot ? spot[1] : '',
			};
		});
	}

	// realPlayerPositionRoom alone maps reception coordinates onto room indices;
	// playerPositionRoom is the last room door opened (0.5 = reception doors).
	function currentRoom(game) {
		return Number.isInteger(game.playerPositionRoom) && game.playerPositionRoom === game.realPlayerPositionRoom
			? game.playerPositionRoom
			: null;
	}

	// ---------- entity control ----------

	function isEndSequence() {
		const game = getStore('game');
		return !!(game && (game.isEndAnimationPlaying || game.endAnimationPlaying));
	}

	function neutralizeEntity() {
		const monsterApi = getApi('monster');
		const gameApi = getApi('game');
		if (!monsterApi) return false;

		const m = monsterApi.getState();
		const pos = Array.isArray(m.monsterPosition) ? m.monsterPosition : [0, HIDDEN_Y, 0];
		monsterApi.setState({
			monsterState: 'hidden',
			animationName: 'Idle',
			animationSpeed: 1,
			isAttacking: false,
			monsterPosition: [pos[0], HIDDEN_Y, pos[2]],
		});

		if (gameApi) {
			const g = gameApi.getState();
			const patch = {};
			if (g.jumpScare) patch.jumpScare = false;
			if (g.shakeIntensity) patch.shakeIntensity = 0;
			if (g.customDeathMessage) patch.customDeathMessage = null;
			// Landmine attacks lock controls/camera until the death screen resets them.
			if (g.monsterAttackDisableControls) {
				patch.monsterAttackDisableControls = false;
				patch.disableControls = false;
				patch.temporaryDisableMouseLook = false;
			}
			if (Object.keys(patch).length) gameApi.setState(patch);
		}
		return true;
	}

	function onMonsterChange(m) {
		if (!(mods.god || mods.noEntity) || isEndSequence()) return;
		const lethal = LETHAL_STATES.has(m.monsterState) || m.animationName === 'Attack';
		const shown =
			m.monsterState !== 'hidden' ||
			(Array.isArray(m.monsterPosition) && m.monsterPosition[1] < HIDDEN_Y);
		if ((mods.god && lethal) || (mods.noEntity && shown)) neutralizeEntity();
	}

	function attachMonsterGuard() {
		if (monsterGuardAttached) return;
		const api = getApi('monster');
		if (!api || typeof api.subscribe !== 'function') return;
		api.subscribe(onMonsterChange);
		monsterGuardAttached = true;
		onMonsterChange(api.getState());
	}

	// ---------- light control ----------

	// Flashlight.jsx sets power = 30 * SIZE (0.85); three.js stores it as intensity = power / PI.
	const TORCH_INTENSITY = (30 * 0.85) / Math.PI;
	const lockedTorches = new WeakSet();
	let torchLight = null;
	let ambientLight = null;

	// Progress flicker, monster-run blackout, hiding and cutscenes all write intensity: pin it on read.
	function lockTorch(light) {
		if (lockedTorches.has(light)) return;
		let raw = light.intensity;
		Object.defineProperty(light, 'intensity', {
			configurable: true,
			get: () => (mods.torch ? TORCH_INTENSITY : raw),
			set: (v) => {
				raw = v;
			},
		});
		lockedTorches.add(light);
	}

	function findTorch(scene) {
		let found = null;
		scene.traverse((o) => {
			if (!found && o.isSpotLight) found = o;
		});
		return found;
	}

	function applyLightMods() {
		const scene = SH.r3f && SH.r3f.scene;
		if (!scene) return;

		if (!torchLight || !torchLight.parent) {
			torchLight = findTorch(scene);
			if (torchLight) lockTorch(torchLight);
		}

		const level = FULLBRIGHT[mods.fullbrightIndex].ambient;
		if (!ambientLight && level > 0 && torchLight) {
			// three.js classes are not global: build an ambient light from the base Light class.
			const LightClass = Object.getPrototypeOf(Object.getPrototypeOf(torchLight)).constructor;
			ambientLight = new LightClass(0xffffff, level);
			ambientLight.isAmbientLight = true;
			ambientLight.type = 'AmbientLight';
			ambientLight.name = 'skullhack-fullbright';
		}
		if (ambientLight) {
			ambientLight.intensity = level;
			ambientLight.visible = level > 0;
			if (ambientLight.parent !== scene) scene.add(ambientLight);
		}
	}

	// Burned bulbs and per-room saved switch states write roomLight/bathroomLight=false; flip them back.
	function onGameChange(g) {
		if (!mods.roomLights || isEndSequence()) return;
		if (!g.roomLight || !g.bathroomLight) getApi('game').setState({ roomLight: true, bathroomLight: true });
	}

	function attachGameGuard() {
		if (gameGuardAttached) return;
		const api = getApi('game');
		if (!api || typeof api.subscribe !== 'function') return;
		api.subscribe(onGameChange);
		gameGuardAttached = true;
		onGameChange(api.getState());
	}

	// ---------- actions ----------

	function cleanRoom(index) {
		const api = getApi('interface');
		if (!api) return false;
		api.setState((s) => ({
			interfaceObjectives: s.interfaceObjectives.map((o, i) => (i === index ? o.map(() => true) : o)),
		}));
		return true;
	}

	function runAction(id) {
		const game = getStore('game');
		if (!game) return showToast('PROCESS NOT ATTACHED', 'crit');

		if (id === 'kill') {
			const hidingApi = getApi('hiding');
			if (hidingApi) hidingApi.setState({ isMonsterKnocking: false, knockingRoom: null, isMonsterEntering: false });
			return neutralizeEntity() ? showToast('ENTITY TERMINATED') : showToast('ENTITY STORE MISSING', 'crit');
		}
		if (id === 'cleanRoom') {
			const idx = currentRoom(game) ?? (Number.isInteger(game.realPlayerPositionRoom) ? game.realPlayerPositionRoom : null);
			if (idx === null) return showToast('NOT INSIDE A ROOM', 'crit');
			return cleanRoom(idx) ? showToast(`ROOM_${pad2(idx + 1)} CLEANED`) : showToast('INTERFACE STORE MISSING', 'crit');
		}
		if (id === 'cleanAll') {
			const ui = getStore('interface');
			if (!ui) return showToast('INTERFACE STORE MISSING', 'crit');
			ui.setAllObjectivesCompleted();
			return showToast('ALL ROOMS CLEANED :: FIND THE EXIT');
		}
	}

	function activateItem(item, delta) {
		if (item.kind === 'toggle') {
			mods[item.id] = !mods[item.id];
			saveMods();
			if (mods[item.id] && (item.id === 'god' || item.id === 'noEntity')) {
				const m = getStore('monster');
				if (m) onMonsterChange(m);
			}
			if (mods[item.id] && item.id === 'roomLights') {
				const g = getStore('game');
				if (g) onGameChange(g);
			}
			showToast(`${item.label} ${mods[item.id] ? 'ENABLED' : 'DISABLED'}`, mods[item.id] ? 'ok' : 'dim');
		} else if (item.kind === 'range') {
			const r = RANGES[item.id];
			const next = mods[r.key] + (delta || 1);
			mods[r.key] = (next + r.values.length) % r.values.length;
			saveMods();
			showToast(`${item.label} ${r.format(r.values[mods[r.key]])}`);
		} else {
			runAction(item.id);
		}
	}

	// ---------- render ----------

	function header() {
		return '<div class="sh-head"><span>SKULLHOTEL.ESP</span><span>v1.3</span></div>';
	}

	function activeModsLabel() {
		const tags = [];
		if (mods.god) tags.push('GOD');
		if (mods.noEntity) tags.push('NO-ENT');
		if (mods.noclip) tags.push('NOCLIP');
		if (SPEEDS[mods.speedIndex] !== 1) tags.push('x' + SPEEDS[mods.speedIndex].toFixed(1));
		if (mods.torch) tags.push('TORCH');
		if (mods.roomLights) tags.push('LIGHTS');
		if (mods.fullbrightIndex > 0) tags.push('FB:' + FULLBRIGHT[mods.fullbrightIndex].label);
		return tags.length ? tags.join(' ') : 'NONE';
	}

	function itemValue(item) {
		if (item.kind === 'toggle') return mods[item.id] ? '<span class="sh-ok">[ON ]</span>' : '<span class="sh-dim">[OFF]</span>';
		if (item.kind === 'range') {
			const r = RANGES[item.id];
			return `<span class="sh-warn">&lt; ${r.format(r.values[mods[r.key]])} &gt;</span>`;
		}
		return '<span class="sh-dim">[EXEC]</span>';
	}

	function renderMods() {
		let html = '<div class="sh-sep"></div>';
		if (!menuOpen) {
			html += `<div class="sh-line"><span class="sh-dim">&gt; MODS</span><span class="sh-fill"></span><span class="${activeModsLabel() === 'NONE' ? 'sh-dim' : 'sh-warn'}">${activeModsLabel()}</span></div>`;
			return html;
		}
		html += `<div class="sh-sub"><span>MODS :: [${CONFIG.modsKey}] CLOSE</span><span class="sh-fill"></span><span class="sh-author">By ${AUTHOR}</span></div>`;
		MENU.forEach((item, i) => {
			const sel = i === menuIndex;
			html += `<div class="sh-row sh-item${sel ? ' sh-sel' : ''}"><span class="sh-mark">${sel ? '&gt;' : '&nbsp;'}</span><span>${item.label}</span><span class="sh-lead"></span>${itemValue(item)}</div>`;
		});
		html += '<div class="sh-line sh-dim">[\u2191\u2193] SELECT [\u2190\u2192] VALUE [ENTER] APPLY</div>';
		return html;
	}

	function render() {
		attachMonsterGuard();
		attachGameGuard();
		applyLightMods();
		if (!panel) return;
		panel.style.display = visible ? 'block' : 'none';
		if (!visible) return;

		const toastActive = toast && Date.now() < toast.until ? toast : null;
		const game = getStore('game');
		if (!game) {
			const sig = 'waiting';
			if (sig !== lastSignature) {
				lastSignature = sig;
				panel.innerHTML =
					header() + '<div class="sh-line sh-dim">&gt; attaching to process<span class="sh-caret">_</span></div>';
			}
			return;
		}

		const hiding = getStore('hiding');
		const monster = getStore('monster');
		const rooms = collectRooms(game);
		const current = currentRoom(game);
		const knocking = hiding && hiding.isMonsterKnocking ? hiding.knockingRoom : null;
		const monsterState = monster ? monster.monsterState : null;

		const signature = JSON.stringify([
			rooms.map((r) => [r.baseKey, r.type]),
			current,
			knocking,
			hiding && hiding.isPlayerHidden,
			monsterState,
			showEmpty,
			mods,
			menuOpen,
			menuIndex,
			toastActive && toastActive.text,
		]);
		if (signature === lastSignature) return;
		lastSignature = signature;

		const contaminated = rooms.filter((r) => !r.isEmpty);
		const list = showEmpty ? rooms : contaminated;

		let html = header();
		html += `<div class="sh-line"><span class="sh-dim">&gt; INFECTED</span><span class="sh-fill"></span><span class="sh-crit">${pad2(contaminated.length)}</span><span class="sh-dim">/${pad2(rooms.length)}</span></div>`;
		html += `<div class="sh-line"><span class="sh-dim">&gt; LOCATION</span><span class="sh-fill"></span><span>${current === null ? 'HALL' : 'ROOM_' + pad2(current + 1)}</span></div>`;
		if (knocking !== null && knocking !== undefined) {
			html += `<div class="sh-alert">[!] RAID @ ROOM_${pad2(Number(knocking) + 1)} :: HIDE NOW</div>`;
		}
		if (monsterState && monsterState !== 'hidden') {
			html += `<div class="sh-alert">[!] ENTITY :: ${escapeHtml(String(monsterState).toUpperCase())}</div>`;
		}
		if (hiding && hiding.isPlayerHidden) {
			html += '<div class="sh-line sh-ok">[+] PLAYER HIDDEN</div>';
		}

		html += '<div class="sh-sep"></div>';
		for (const r of list) {
			const here = r.index === current;
			const mark = here ? '&gt;&gt;' : '&nbsp;&nbsp;';
			if (r.isEmpty) {
				html += `<div class="sh-row sh-empty${here ? ' sh-here' : ''}"><span class="sh-mark">${mark}</span><span class="sh-door">[${pad2(r.door)}]</span><span class="sh-type">CLEAR</span><span class="sh-where">----</span></div>`;
				continue;
			}
			const t = TYPES[r.type];
			html += `<div class="sh-row${here ? ' sh-here' : ''}">`;
			html += `<span class="sh-mark">${mark}</span><span class="sh-door">[${pad2(r.door)}]</span>`;
			html += `<span class="sh-type sh-${t.level}">${t.label}</span>`;
			html += `<span class="sh-where">${escapeHtml(r.where)}</span></div>`;
			if (r.tip || t.hint) {
				html += `<div class="sh-tip">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\u2514\u2500 ${escapeHtml(r.tip || t.hint)}</div>`;
			}
		}
		if (list.length === 0) html += '<div class="sh-line sh-ok">&gt; NO TARGETS</div>';

		html += renderMods();
		if (toastActive) {
			html += `<div class="sh-toast sh-${toastActive.level}">&gt; ${escapeHtml(toastActive.text)}</div>`;
		}
		html += '<div class="sh-sep"></div>';
		html += `<div class="sh-line sh-dim">[${CONFIG.toggleKey}] HIDE&nbsp;&nbsp;[${CONFIG.emptyRoomsKey}] EMPTY:${showEmpty ? 'ON' : 'OFF'}&nbsp;&nbsp;[${CONFIG.modsKey}] MODS<span class="sh-fill"></span><span class="sh-caret">_</span></div>`;
		panel.innerHTML = html;
	}

	function injectStyles() {
		const style = document.createElement('style');
		style.textContent = `
#skullhack-overlay{position:fixed;top:10px;right:10px;z-index:2147483647;pointer-events:none;
  width:380px;max-height:calc(100vh - 20px);overflow:hidden;padding:0 0 6px;
  background:rgba(0,0,0,.94);border:1px solid #00ff41;color:#00ff41;
  box-shadow:0 0 10px rgba(0,255,65,.25),inset 0 0 24px rgba(0,255,65,.06);
  font:11px/1.45 Consolas,'Lucida Console','Courier New',monospace;
  text-shadow:0 0 4px rgba(0,255,65,.55);user-select:none;white-space:nowrap}
#skullhack-overlay::after{content:'';position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px)}
#skullhack-overlay .sh-head{display:flex;justify-content:space-between;background:#00ff41;color:#000;
  text-shadow:none;font-weight:bold;letter-spacing:2px;padding:1px 8px;margin-bottom:4px}
#skullhack-overlay .sh-sub{display:flex;margin:0 8px 2px;padding:0 6px;border:1px solid #00ff41;font-weight:bold;letter-spacing:1px}
#skullhack-overlay .sh-author{font-weight:normal;letter-spacing:0;color:#c8ffd4}
#skullhack-overlay .sh-line{display:flex;padding:0 8px}
#skullhack-overlay .sh-fill{flex:1}
#skullhack-overlay .sh-lead{flex:1;margin:0 6px 4px;border-bottom:1px dotted #0a7d2c}
#skullhack-overlay .sh-dim{color:#0a7d2c;text-shadow:none}
#skullhack-overlay .sh-sep{border-top:1px dashed #0a7d2c;margin:4px 8px}
#skullhack-overlay .sh-alert{margin:3px 8px;padding:0 6px;background:#ff2a2a;color:#000;text-shadow:none;
  font-weight:bold;animation:sh-blink .8s steps(1) infinite}
#skullhack-overlay .sh-toast{margin:3px 8px 0;padding:0 6px;border-left:2px solid currentColor}
#skullhack-overlay .sh-ok{color:#00ff41;font-weight:bold}
#skullhack-overlay .sh-row{display:flex;gap:6px;padding:0 8px}
#skullhack-overlay .sh-row.sh-here{background:rgba(0,255,65,.16)}
#skullhack-overlay .sh-item.sh-sel{background:#00ff41;color:#000;text-shadow:none}
#skullhack-overlay .sh-item.sh-sel .sh-dim,#skullhack-overlay .sh-item.sh-sel .sh-ok,
#skullhack-overlay .sh-item.sh-sel .sh-warn,#skullhack-overlay .sh-item.sh-sel .sh-mark{color:#000;text-shadow:none}
#skullhack-overlay .sh-item.sh-sel .sh-lead{border-bottom-color:#000}
#skullhack-overlay .sh-mark{width:14px;color:#fff}
#skullhack-overlay .sh-door{color:#c8ffd4}
#skullhack-overlay .sh-type{width:62px;font-weight:bold}
#skullhack-overlay .sh-where{overflow:hidden;text-overflow:ellipsis;text-transform:uppercase}
#skullhack-overlay .sh-crit{color:#ff3b3b;text-shadow:0 0 4px rgba(255,59,59,.6)}
#skullhack-overlay .sh-warn{color:#ffb000;text-shadow:0 0 4px rgba(255,176,0,.5)}
#skullhack-overlay .sh-info{color:#00e5ff;text-shadow:0 0 4px rgba(0,229,255,.5)}
#skullhack-overlay .sh-empty{color:#0a7d2c;text-shadow:none}
#skullhack-overlay .sh-tip{padding:0 8px;color:#0a7d2c;text-shadow:none;overflow:hidden;text-overflow:ellipsis}
#skullhack-overlay .sh-caret{animation:sh-blink 1s steps(1) infinite}
@keyframes sh-blink{50%{opacity:0}}`;
		document.head.appendChild(style);
	}

	// ---------- input ----------

	const MENU_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter']);

	function swallow(e) {
		e.preventDefault();
		e.stopImmediatePropagation();
	}

	function onKeyDown(e) {
		if (e.code === CONFIG.toggleKey) {
			visible = !visible;
			writeFlag(STORAGE_VISIBLE, visible);
		} else if (e.code === CONFIG.emptyRoomsKey) {
			showEmpty = !showEmpty;
			writeFlag(STORAGE_EMPTY, showEmpty);
		} else if (e.code === CONFIG.modsKey) {
			menuOpen = !menuOpen;
			if (menuOpen) visible = true;
		} else if (menuOpen && visible && MENU_KEYS.has(e.code)) {
			// Arrows also drive player movement: keep them away from the game while the menu is open.
			swallow(e);
			if (e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter')) return;
			const item = MENU[menuIndex];
			if (e.code === 'ArrowUp') menuIndex = (menuIndex - 1 + MENU.length) % MENU.length;
			else if (e.code === 'ArrowDown') menuIndex = (menuIndex + 1) % MENU.length;
			else if (e.code === 'ArrowLeft') item.kind !== 'action' && activateItem(item, -1);
			else if (e.code === 'ArrowRight') item.kind !== 'action' && activateItem(item, 1);
			else activateItem(item, 1);
			lastSignature = '';
			render();
			return;
		} else {
			return;
		}
		swallow(e);
		lastSignature = '';
		render();
	}

	function onKeyUp(e) {
		if (menuOpen && visible && MENU_KEYS.has(e.code)) swallow(e);
	}

	function init() {
		injectStyles();
		panel = document.createElement('div');
		panel.id = 'skullhack-overlay';
		document.body.appendChild(panel);
		window.addEventListener('keydown', onKeyDown, true);
		window.addEventListener('keyup', onKeyUp, true);
		setInterval(render, CONFIG.refreshMs);
		render();
	}

	applyMovementMods();
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
