// MOONWHARF — every piece of screen furniture, in one place.
// Builds the race HUD, the cover, the garage and the finish proof screen,
// then repaints them from live race/save objects. No physics, no geometry:
// this module only reads state and formats numbers.

import {
  TITLE, SUBTITLE, RULE_LINE, CARS, CAR_BY_ID, CIRCUITS, CIRCUIT_BY_ID,
  TUNING, PARTS, CONTRACTS, SAVE_STATE, FINISH_STATE, GATE_RULES,
  SECTOR_BEST, GHOST_LAP_MS, BEST_LAP_MS, TOP_SPEED_KMH,
  chainValue, formatTime, formatLap, formatDelta, upgradeCost, effectiveStats,
} from './config.js';
import { getTrack } from './track.js';
import { kmhOf } from './world.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');

function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function sectorChip(index) {
  return `<div class="split" data-i="${index}">
    <div class="k">S${index + 1}</div>
    <div class="v">—</div>
    <div class="d"></div>
  </div>`;
}

export function createHud(root, opts = {}) {
  const hud = root.querySelector('#hud');

  // ------------------------------------------------------------------ HUD DOM
  hud.innerHTML = `
    <div class="hud-top">
      <div class="event-tag">
        <span id="hud-event">MOONWHARF LOOP</span><span class="dot">/</span>
        <span>ROUND 4 OF 8</span><span class="dot">/</span><span>NIGHT</span>
      </div>
      <div class="lap-line">
        <b id="hud-lap">LAP 1/3</b>
        <span id="hud-time">0:00.000</span>
        <span class="pos-chip"><b id="hud-pos">P1</b><small>/ 12</small></span>
      </div>
      <div class="split-row">${sectorChip(0)}${sectorChip(1)}${sectorChip(2)}</div>
      <div class="ghost-line">GHOST <b id="hud-ghost">+0.000</b> <span id="hud-ghost-note">· BEST 1:18.442</span></div>
    </div>

    <div class="tower">
      <div class="tower-head"><span>POS</span><span>DRIVER</span><span>STATE</span><span style="text-align:right">GAP</span></div>
      <div id="hud-tower"></div>
    </div>

    <div class="message" id="hud-message"></div>

    <div class="chain-panel">
      <div class="chain-head"><span>GATE CHAIN</span><span class="bank" id="chain-bank">0 CR</span></div>
      <div class="chain-body">
        <div class="chain-count"><span id="chain-count">0</span><small>/6</small></div>
        <div class="chain-meta">
          <div class="a" id="chain-label">GATES THREADED</div>
          <div class="b" id="chain-mult">×1 · 0 CHARGED</div>
        </div>
      </div>
      <div class="chain-pips" id="chain-pips"></div>
      <div class="chain-foot">
        <span id="chain-next">NEXT GATE · 120 M</span>
        <span class="nitro"><span class="label">NITRO</span><span id="nitro-pips"></span></span>
      </div>
      <div class="chain-foot" style="border-top:0;padding-top:3px;margin-top:5px">
        <span id="chain-draft">SLIPSTREAM · ARMS NEXT GATE</span>
        <span class="charge" id="chain-charged">NO CHARGE</span>
      </div>
    </div>

    <div class="hints"><b>WASD</b> STEER / THROTTLE &nbsp; <b>SHIFT</b> NITRO &nbsp; <b>R</b> RESTART &nbsp; <b>G</b> GARAGE &nbsp; <b>C</b> COVER</div>

    <div class="map-wrap">
      <canvas id="hud-map" width="392" height="256"></canvas>
      <div class="label">INNER BASIN · 3 LAPS · 6 GATES</div>
    </div>

    <div class="speedo">
      <canvas id="hud-dial" width="520" height="416"></canvas>
      <div class="label">KM/H · DISPLAYED</div>
    </div>
  `;

  const els = {
    lap: hud.querySelector('#hud-lap'),
    time: hud.querySelector('#hud-time'),
    pos: hud.querySelector('#hud-pos'),
    ghost: hud.querySelector('#hud-ghost'),
    ghostNote: hud.querySelector('#hud-ghost-note'),
    tower: hud.querySelector('#hud-tower'),
    message: hud.querySelector('#hud-message'),
    chainCount: hud.querySelector('#chain-count'),
    chainBank: hud.querySelector('#chain-bank'),
    chainLabel: hud.querySelector('#chain-label'),
    chainMult: hud.querySelector('#chain-mult'),
    chainPips: hud.querySelector('#chain-pips'),
    chainNext: hud.querySelector('#chain-next'),
    chainDraft: hud.querySelector('#chain-draft'),
    chainCharged: hud.querySelector('#chain-charged'),
    nitro: hud.querySelector('#nitro-pips'),
    splits: [...hud.querySelectorAll('.split')],
    event: hud.querySelector('#hud-event'),
    mapLabel: hud.querySelector('.map-wrap .label'),
    dial: hud.querySelector('#hud-dial'),
    map: hud.querySelector('#hud-map'),
  };

  // pips built once
  els.chainPips.innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="chain-pip" data-i="${i}"></i>`).join('');
  const chainPips = [...els.chainPips.children];
  els.nitro.innerHTML = Array.from({ length: GATE_RULES.nitroCap }, () => '<i></i>').join('');
  const nitroPips = [...els.nitro.children];

  let towerRows = [];
  function ensureTower(rows) {
    if (towerRows.length === rows.length) return;
    els.tower.innerHTML = '';
    towerRows = rows.map(() => {
      const row = el('div', 'tower-row');
      row.innerHTML = `<span class="p"></span><span class="d"><span class="sw"></span><span class="nm"></span><span class="num"></span></span><span class="s"></span><span class="g"></span>`;
      els.tower.append(row);
      return {
        root: row,
        p: row.querySelector('.p'),
        sw: row.querySelector('.sw'),
        nm: row.querySelector('.nm'),
        num: row.querySelector('.num'),
        s: row.querySelector('.s'),
        g: row.querySelector('.g'),
      };
    });
  }

  const dialCtx = els.dial.getContext('2d');
  const mapCtx = els.map.getContext('2d');

  // --------------------------------------------------------------------- cover
  const cover = root.querySelector('#cover');
  const car = CAR_BY_ID[SAVE_STATE.car];
  const circuit = CIRCUIT_BY_ID[SAVE_STATE.circuit];
  const ladder = Array.from({ length: 6 }, (_, i) =>
    `<div class="ladder-step"><div class="n">GATE ${i + 1}</div><div class="v">${(i + 1).toLocaleString('en-US')}</div></div>`).join('');

  cover.innerHTML = `
    <div class="cover-left">
      <div class="eyebrow">${circuit.district} · 23:40 · ROUND ${SAVE_STATE.round} OF ${SAVE_STATE.rounds}</div>
      <h1 class="cover-title">${TITLE}</h1>
      <div class="cover-rule"></div>
      <div class="cover-loop"><span class="big">GATE CHAIN</span><span class="nights">${SUBTITLE.replace('GATE CHAIN ', '')}</span></div>
      <div class="cover-copy">
        Six lit gates hang over the harbour road. Thread them in order and the chain
        climbs: <b>1 + 2 + 3 + 4 + 5 + 6 × 1,000</b>. <span class="cy">Bank the whole chain
        on the start/finish straight</span> for credits and nitro. Miss one and it breaks.
        Sit in a rival's wake to charge the next gate for another <b>1,000</b>.
      </div>
      <div class="ladder">
        ${ladder}
        <div class="ladder-total"><div class="n">BASE BANK</div><div class="v">21,000</div></div>
      </div>
      <div class="cover-points">
        <span><i></i>THREAD IN ORDER</span>
        <span class="p2"><i></i>BANK ON THE LINE</span>
        <span class="p3"><i></i>DRAFT TO CHARGE</span>
      </div>
      <div class="cover-cta">
        <div class="press" id="cover-start">PRESS ENTER TO RACE</div>
        <div class="alt">OR PRESS <b>G</b> FOR THE GARAGE<br />THE NIGHT IS ONE SAVE — 18,400 CR</div>
      </div>
    </div>
    <div class="cover-right">
      <div class="cover-live"><span class="live-dot"></span>LIVE · LAP 3 / 3 · FINAL STRAIGHT</div>
      <div class="cover-stat"><span>POSITION</span><b class="cy">P1 / 12</b></div>
      <div class="cover-stat"><span>CHAIN</span><b>6 GATES · ×6</b></div>
      <div class="cover-stat"><span>BANK ON THE LINE</span><b class="am">24,000 CR</b></div>
      <div class="cover-stat"><span>GHOST DELTA</span><b>−0.340</b></div>
      <div class="cover-stat"><span>BEST LAP</span><b>1:18.442</b></div>
    </div>
    <div class="cover-save">
      <span><b>${car.name} #${car.number}</b> · ${car.tag}</span>
      <span>BALANCE <b>18,400 CR</b></span>
      <span>ENGINE <b>3</b> · HANDLING <b>2</b> · GATEWORK <b>1</b></span>
    </div>
  `;
  cover.querySelector('#cover-start').addEventListener('click', () => opts.onStart?.());
  cover.addEventListener('pointerdown', (e) => {
    if (e.target === cover) opts.onStart?.();
  });

  // -------------------------------------------------------------------- garage
  const garage = root.querySelector('#garage');
  let save = SAVE_STATE;

  function renderGarage(nextSave = save) {
    save = nextSave;
    const myCar = CAR_BY_ID[save.car] || CARS[0];
    const stats = effectiveStats(myCar, save);
    const owned = new Set(save.owned);
    const tuningRows = TUNING.map((t) => {
      const level = save.tuning[t.id] || 0;
      const maxed = level >= 5;
      const cost = maxed ? 0 : upgradeCost(t.id, level + 1);
      const affordable = !maxed && save.credits >= cost;
      return `<div class="tune-row" data-tune="${t.id}">
        <div>
          <div class="nm">${t.name}</div>
          <div class="ef">${t.effect} · NOW ${level >= 3 ? 'LV ' + level : 'LV ' + level}</div>
        </div>
        <div class="lvl">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= level ? 'on' : ''}"></i>`).join('')}</div>
        <div class="buy ${affordable ? '' : 'no'}">${maxed ? 'MAX' : fmt(cost) + ' CR'}</div>
      </div>`;
    }).join('');

    const partRows = PARTS.map((p) => {
      const has = owned.has(p.id);
      const affordable = save.credits >= p.price;
      return `<div class="part-row" data-part="${p.id}">
        <div>
          <div class="nm">${p.name}</div>
          <div class="ef">${p.effect}</div>
        </div>
        <div class="st ${has ? 'owned' : affordable ? 'price' : 'no'}">${has ? 'FITTED' : fmt(p.price) + ' CR'}</div>
      </div>`;
    }).join('');

    const contractRows = CONTRACTS.map((c) => `<div class="contract-row">
      <div class="top"><span class="nm">${c.name}</span><span class="pay">+${fmt(c.pays)} CR</span></div>
      <div class="task">${c.task}</div>
      <div class="state">ACTIVE · PAYS ON FINISH</div>
    </div>`).join('');

    garage.innerHTML = `
      <div class="g-head">
        <div class="g-title">
          <h1>GARAGE</h1>
          <span class="car">${myCar.name} #${myCar.number} · ${myCar.tag}</span>
        </div>
        <div class="g-wallet">
          <div class="cell"><div class="k">CREDITS</div><div class="v am">${fmt(save.credits)}</div></div>
          <div class="cell"><div class="k">TOP SPEED</div><div class="v cy">${Math.round(stats.top)}<small> KM/H</small></div></div>
          <div class="cell"><div class="k">ROUND</div><div class="v">${save.round}<small> / ${save.rounds}</small></div></div>
        </div>
      </div>
      <div class="g-grid">
        <div class="card">
          <h3>YARD TUNING</h3>
          <div class="sub">Five levels each. Every level is a permanent gain; the next one is priced.</div>
          ${tuningRows}
          <div class="sub" style="margin-top:10px;color:#93aab1">CHAIN VALUE ×${stats.gateMul.toFixed(2)} · THIS BOAT</div>
        </div>
        <div class="card">
          <h3>PARTS SHOP</h3>
          <div class="sub">One fit each, kept for the season. Click to buy with credits.</div>
          ${partRows}
          <div class="sub" style="margin-top:12px;color:#5f7780">DOCK NOTE — the BEACON LENS pays for itself after three clean banks.</div>
        </div>
        <div class="card">
          <h3>RACE CONTRACTS</h3>
          <div class="sub">Three dockmasters, three jobs, one round. All three pay on the chequered flag.</div>
          ${contractRows}
          <div class="sub" style="margin-top:12px;color:#5f7780">TOTAL ON OFFER <b style="color:#ffc45c">13,500 CR</b></div>
        </div>
      </div>
      <div class="g-foot">
        <div class="champ">
          <span class="k">CHAMPIONSHIP</span><span class="v">P1</span>
          <span class="t">${save.points} PTS · ${CAR_BY_ID[save.car].name} #${CAR_BY_ID[save.car].number}</span>
          <span class="t">NEXT · ${circuit.name} · ${circuit.laps} LAPS · ${circuit.gates} GATES</span>
        </div>
        <div class="keys"><b>ENTER</b> TO RACE &nbsp; <b>G</b> BACK TO COVER &nbsp; ONE SAVE</div>
      </div>
    `;

    garage.querySelectorAll('[data-tune]').forEach((row) => {
      row.addEventListener('click', () => opts.onBuyTuning?.(row.dataset.tune));
    });
    garage.querySelectorAll('[data-part]').forEach((row) => {
      row.addEventListener('click', () => opts.onBuyPart?.(row.dataset.part));
    });
  }

  // -------------------------------------------------------------------- finish
  const finish = root.querySelector('#finish');

  function renderFinish(ledger) {
    const l = ledger || FINISH_STATE;
    const banks = l.banks || [];
    const gateCredits = l.gateCredits ?? banks.reduce((s, b) => s + b.credits, 0);
    const purse = l.purse ?? FINISH_STATE.purse;
    const contractCredits = l.contractCredits ?? FINISH_STATE.contractCredits;
    const winnings = l.winnings ?? gateCredits + purse + contractCredits;
    const balance = l.balance ?? SAVE_STATE.credits + winnings;
    const result = l.result || FINISH_STATE.result;
    const standings = l.standings || FINISH_STATE.standings;
    const feat = l.feat || FINISH_STATE.feat;
    const bestLap = l.bestLapMs || BEST_LAP_MS;
    const top = Math.round(l.topSpeed || TOP_SPEED_KMH);
    const playerRow = result.find((r) => r.player) || result[0];
    const save = opts.getSave?.() || SAVE_STATE;
    const carName = l.carName || CAR_BY_ID[save.car]?.name || 'CUTTER';
    const startCredits = l.startCredits ?? save.credits;
    const startPoints = l.startPoints ?? save.points;
    const round = l.round ?? save.round;
    const bankedGates = banks.map((b) => b.gates).join(' + ');

    const bankRows = banks.map((b) => `<div class="bank-row">
      <span class="g">L${b.lap}</span><b>${b.gates} GATES · ${b.charged} CHARGED</b>
      <span>${fmt(b.credits)} CR</span>
    </div>`).join('');

    const resultRows = result.map((r) => `<tr class="${r.player ? 'me' : ''}">
      <td class="pos">${r.pos}</td>
      <td class="nm">${r.name} <span style="color:#5f7780;font-size:8px">#${r.number}</span></td>
      <td class="r">${r.gap}</td>
      <td class="pts">${r.pts}</td>
    </tr>`).join('');

    const standingRows = standings.map((r) => `<tr class="${r.player ? 'me' : ''}">
      <td class="pos">${r.pos}</td>
      <td class="nm">${r.name}</td>
      <td class="r" style="color:${r.gained > 0 ? '#3fe3d2' : '#5f7780'}">${r.gained > 0 ? '+' + r.gained : '0'}</td>
      <td class="pts">${r.pts}</td>
    </tr>`).join('');

    finish.innerHTML = `
      <div class="finish-head">
        <div class="finish-left">
          <div class="flag">CHEQUERED FLAG · ${circuit.name}</div>
          <h1>P${playerRow.pos} <span>${playerRow.name} · ${carName} #${playerRow.number}</span></h1>
          <div class="feat"><span class="star">◆</span>${feat.name} <span class="detail">— ${feat.detail}</span></div>
        </div>
        <div class="finish-right">
          <div class="finish-time">${formatTime(l.raceTimeMs ?? FINISH_STATE.raceTimeMs)}</div>
          <div class="finish-meta">BEST LAP <b>${formatLap(bestLap)}</b> &nbsp;·&nbsp; TOP <b>${top} KM/H</b> &nbsp;·&nbsp; ${l.position ?? playerRow.pos} OF 12</div>
          <div class="finish-meta">SECTORS <b>${SECTOR_BEST.map(formatLap).join(' / ')}</b> &nbsp;·&nbsp; GHOST <b>${formatLap(GHOST_LAP_MS)}</b></div>
        </div>
      </div>
      <div class="finish-grid">
        <div class="card">
          <h3>RACE LEDGER</h3>
          <div class="sub">The chain is the payday. Everything below is paid into one save.</div>
          <div class="ledger-row"><span>GATE CHAIN · ${banks.reduce((s, b) => s + b.gates, 0)} GATES</span><b>${fmt(gateCredits)}</b></div>
          <div class="ledger-row"><span>P${playerRow.pos} PURSE</span><b>${fmt(purse)}</b></div>
          <div class="ledger-row"><span>${CONTRACTS.length} CONTRACTS</span><b>${fmt(contractCredits)}</b></div>
          <div class="ledger-total"><span>WINNINGS</span><b>${fmt(winnings)}</b></div>
          <div class="balance"><span>BALANCE · ${fmt(startCredits)} + ${fmt(winnings)}</span><b>${fmt(balance)} CR</b></div>
          <div class="bank-list">${bankRows}</div>
          <div class="sub" style="margin-top:7px">BANKED AT THE LINE · ${bankedGates} GATES</div>
        </div>
        <div class="card">
          <h3>RACE RESULT</h3>
          <div class="sub">Twelve boats, chequered flag, points paid.</div>
          <table class="table">
            <thead><tr><th>POS</th><th>DRIVER</th><th class="r">GAP</th><th class="r">PTS</th></tr></thead>
            <tbody>${resultRows}</tbody>
          </table>
        </div>
        <div class="card">
          <h3>CHAMPIONSHIP · AFTER ROUND ${round}</h3>
          <div class="sub">${startPoints} before the flag. ${playerRow.pts} for the win. One save carries on.</div>
          <table class="table">
            <thead><tr><th>POS</th><th>DRIVER</th><th class="r">GAIN</th><th class="r">PTS</th></tr></thead>
            <tbody>${standingRows}</tbody>
          </table>
        </div>
      </div>
      <div class="finish-foot">
        <div>BEST LAP <b>${formatLap(bestLap)}</b> · GHOST <b>${formatLap(GHOST_LAP_MS)}</b> · SECTORS <b>${SECTOR_BEST.map(formatLap).join(' / ')}</b></div>
        <div class="keys"><b>R</b> RACE AGAIN &nbsp; <b>G</b> GARAGE &nbsp; <b>C</b> COVER</div>
      </div>
      <div class="finish-confetti" aria-hidden="true">${Array.from({ length: 58 }, (_, i) => {
        const left = (i * 37 + 11) % 100;
        const top = (i * 53 + 5) % 90;
        const hue = ['#3fe3d2', '#f6b73c', '#f3ead3', '#ef7f8e'][i % 4];
        return `<i style="left:${left}%;top:${top}%;background:${hue};transform:rotate(${(i * 47) % 360}deg);width:${5 + (i % 4) * 2}px;height:${9 + (i % 3) * 4}px;opacity:${0.5 + (i % 4) * 0.14}"></i>`;
      }).join('')}</div>
    `;
  }

  // --------------------------------------------------------------------- dial
  function drawDial(kmh, lit = false) {
    const g = dialCtx;
    const W = 260;
    const H = 208;
    const cx = W / 2;
    const cy = 120;
    const r = 88;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, W, H);

    g.strokeStyle = 'rgba(6,20,28,0.82)';
    g.lineWidth = 40;
    g.beginPath();
    g.arc(cx, cy, r + 4, 0, Math.PI * 2);
    g.stroke();

    const start = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;
    const max = 320;
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(160,200,210,0.18)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, r, start, start + sweep);
    g.stroke();

    for (let v = 0; v <= max; v += 20) {
      const a = start + (v / max) * sweep;
      const major = v % 40 === 0;
      const r0 = r - (major ? 11 : 6);
      const r1 = r - 2;
      g.strokeStyle = v <= kmh ? (lit ? 'rgba(63,227,210,0.9)' : 'rgba(255,196,92,0.85)') : 'rgba(160,200,210,0.28)';
      g.lineWidth = major ? 2.4 : 1.2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      g.stroke();
      if (major) {
        g.fillStyle = 'rgba(160,190,198,0.55)';
        g.font = '600 8px Inter, system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(v), cx + Math.cos(a) * (r - 23), cy + Math.sin(a) * (r - 23));
      }
    }

    const a = start + (Math.min(kmh, max) / max) * sweep;
    g.strokeStyle = lit ? 'rgba(63,227,210,0.65)' : 'rgba(255,196,92,0.55)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, r - 2, start, a);
    g.stroke();

    g.fillStyle = lit ? '#3fe3d2' : '#ffc45c';
    g.beginPath();
    g.arc(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2), 3.4, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#f1ead6';
    g.font = '700 52px Bahnschrift, "Arial Narrow", system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText(String(Math.round(kmh)), cx, cy + 12);
    g.fillStyle = 'rgba(147,170,177,0.9)';
    g.font = '700 8px Inter, system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText('KM/H', cx, cy + 28);
    g.fillStyle = lit ? 'rgba(63,227,210,0.8)' : 'rgba(160,190,198,0.5)';
    g.font = '700 7px Inter, system-ui, sans-serif';
    g.fillText(lit ? 'NITRO' : 'CUTTER #33', cx, cy + 44);
  }

  // ---------------------------------------------------------------------- map
  function drawMap(race) {
    const g = mapCtx;
    const W = 196;
    const H = 128;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(5,17,24,0.62)';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(160,200,210,0.16)';
    g.lineWidth = 0.8;
    g.strokeRect(0.5, 0.5, W - 1, H - 1);

    const track = race?.track || getTrack(SAVE_STATE.circuit);
    const pts = track.samples;
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const pad = 11;
    const sc = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxY - minY));
    const ox = (W - (maxX - minX) * sc) / 2 - minX * sc;
    const oy = (H - (maxY - minY) * sc) / 2 - minY * sc;
    const X = (x) => x * sc + ox;
    const Y = (y) => y * sc + oy;

    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))));
    g.closePath();
    g.strokeStyle = '#22333d';
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = '#43545c';
    g.lineWidth = 3.4;
    g.stroke();
    g.strokeStyle = 'rgba(185,173,134,0.55)';
    g.lineWidth = 0.8;
    g.stroke();

    // start line
    const s0 = pts[0];
    g.fillStyle = '#f1ead6';
    g.fillRect(X(s0.x) - 2.4, Y(s0.y) - 2.4, 4.8, 4.8);

    // gates
    if (track.gates) {
      track.gates.forEach((gate, i) => {
        const p = pts[Math.round((gate.s / track.length) * pts.length) % pts.length];
        const done = race ? i < race.gateNext : i < 3;
        const next = race ? i === race.gateNext : false;
        g.beginPath();
        g.arc(X(p.x), Y(p.y), next ? 2.6 : 1.8, 0, Math.PI * 2);
        g.fillStyle = done ? '#3fe3d2' : next ? '#ffc45c' : 'rgba(160,200,210,0.4)';
        g.fill();
        if (next) {
          g.strokeStyle = 'rgba(255,196,92,0.5)';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(X(p.x), Y(p.y), 5, 0, Math.PI * 2);
          g.stroke();
        }
      });
    }

    if (race) {
      for (const r of race.rivals) {
        g.fillStyle = r.colour || '#93aab1';
        g.beginPath();
        g.arc(X(r.x), Y(r.y), 1.9, 0, Math.PI * 2);
        g.fill();
      }
      const p = race.player;
      g.save();
      g.translate(X(p.x), Y(p.y));
      g.rotate(p.heading);
      g.fillStyle = '#ff5d8f';
      g.beginPath();
      g.moveTo(5, 0);
      g.lineTo(-3.4, 3.4);
      g.lineTo(-3.4, -3.4);
      g.closePath();
      g.fill();
      g.restore();
    }
  }

  // ----------------------------------------------------------------- live HUD
  function setScreen(name) {
    hud.classList.toggle('on', name === 'race');
    for (const id of ['cover', 'garage', 'finish']) {
      root.querySelector('#' + id).classList.toggle('on', id === name);
    }
  }

  function updateRace(race) {
    const p = race.player;
    els.lap.textContent = `LAP ${Math.max(1, race.lapDisplay)}/${race.laps}`;
    els.time.textContent = formatTime(race.lap > 0 ? race.lapTime : race.time);
    els.pos.textContent = `P${race.position || 1}`;

    race.splits.forEach((sp) => {
      const chip = els.splits[sp.index];
      if (!chip) return;
      chip.querySelector('.v').textContent = formatLap(sp.ms);
      const d = chip.querySelector('.d');
      if (!d) return;
      d.textContent = formatDelta(sp.delta);
      d.className = `d ${sp.delta <= 0 ? 'good' : 'bad'}`;
      chip.className = `split ${sp.delta <= 0 ? 'good' : 'bad'}`;
    });
    for (let i = race.splits.length; i < 3; i++) {
      const chip = els.splits[i];
      if (!chip) continue;
      chip.className = 'split';
      chip.querySelector('.v').textContent = i === race.sectorNext ? 'LIVE' : '—';
      chip.querySelector('.d').textContent = '';
    }

    const gd = race.ghostDelta || 0;
    els.ghost.textContent = formatDelta(gd);
    els.ghost.className = gd <= 0 ? '' : 'behind';
    els.ghostNote.textContent = `· BEST ${formatLap(race.bestLapMs || BEST_LAP_MS)}`;

    const bank = race.bankPreview || 0;
    els.chainCount.textContent = String(race.chain);
    els.chainBank.textContent = bank ? `${fmt(bank)} CR` : '0 CR';
    els.chainLabel.textContent = race.chain ? (race.chain >= 6 ? 'FULL CHAIN · BANK IT' : 'GATES THREADED') : 'THREAD THE LIT GATE';
    els.chainMult.textContent = `×${Math.max(1, race.chain)} · ${race.charged} CHARGED`;
    chainPips.forEach((pip, i) => {
      pip.className = `chain-pip ${i < race.chain ? (i < race.charged ? 'charged' : 'lit') : i === race.chain ? 'next' : ''}`;
    });
    nitroPips.forEach((pip, i) => pip.classList.toggle('on', i < race.nitro));

    if (race.gateNext >= race.track.gates.length) {
      els.chainNext.textContent = bank ? `BANK ON THE LINE · ${fmt(bank)} CR` : 'BANK ON THE LINE';
      els.chainNext.className = 'charge';
    } else {
      const gate = race.track.gates[race.gateNext];
      let d = gate.s - p.s;
      if (d < 0) d += race.track.length;
      els.chainNext.textContent = `NEXT GATE ${race.gateNext + 1} · ${Math.round(d)} M`;
      els.chainNext.className = '';
    }
    if (race.draft.active) {
      els.chainDraft.textContent = `SLIPSTREAM · ${race.draft.timer.toFixed(1)} / ${GATE_RULES.draftChargeSeconds.toFixed(1)}S`;
      els.chainDraft.className = 'drafting';
    } else {
      els.chainDraft.textContent = 'SLIPSTREAM · ARMS NEXT GATE';
      els.chainDraft.className = '';
    }
    els.chainCharged.textContent = race.nextCharged ? 'NEXT GATE CHARGED +1,000' : 'NO CHARGE';

    if (race.message) {
      els.message.textContent = race.message.text;
      els.message.className = `message on ${race.message.kind || ''}`;
    } else {
      els.message.className = 'message';
    }

    const kmh = Math.round(kmhOf(p.speed));
    drawDial(kmh, p.nitroActive);
    drawMap(race);
  }

  function updateTower(rows) {
    ensureTower(rows);
    rows.forEach((row, i) => {
      const t = towerRows[i];
      t.root.className = `tower-row${row.player ? ' me' : ''}`;
      t.p.textContent = row.pos;
      t.nm.textContent = row.name;
      t.sw.style.background = row.colour || '#93aab1';
      t.num.textContent = '#' + row.number;
      t.s.textContent = row.state;
      t.s.className = `s ${row.state === 'DEFENDING' ? 'state-door' : row.state === 'AGGRESSIVE' ? 'state-agg' : row.state === 'DRAFTING' ? 'state-drf' : ''}`;
      t.g.textContent = row.gap;
    });
  }

  function updateCircuit(race) {
    const t = race.track;
    els.event.textContent = t.name;
    const meta = document.querySelector('.map-wrap .label');
    if (meta) meta.textContent = `${t.district} · ${t.laps} LAPS · ${t.gateCount} GATES`;
  }

  return {
    setScreen, updateRace, updateTower, updateCircuit, drawDial, drawMap,
    renderGarage, renderFinish,
    getSave: () => save,
  };
}
