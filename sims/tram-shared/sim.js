// Entry wiring for the RDR2 Saint Denis Cornwall City Railway streetcar cutaway.
// Preserves authentic RDR2 colors (slate-teal steel, crimson/gold banners, parchment boards,
// brass/copper/iron undercarriage) on a warm studio backdrop with the cutaway console UI.
import * as THREE from 'three';
import {runSim} from '../kit/runtime.js';
import {createConsole} from '../green/console.js';
import {makeCursor, makeLabels, nice, SHIFT} from '../green/look.js';
import {createStage, PAPER} from '../piranha-shared/stage.js';
import {buildTram, FLOOR_Y} from './tram.js';
import {makeTramTour} from './tour.js';

const D2R = Math.PI / 180;

// Warm parchment studio paper that complements the dark slate-teal & crimson streetcar
Object.assign(PAPER, {top: '#fcfaf5', mid: '#f8f4ec', low: '#ede6d9', shadow: '#b7ab9a'});

const ACTS = [
  ['flank', 'Cabin & Flank'],
  ['exploded', 'Teardown'],
  ['hero', 'Departure'],
];

const PAGE = {
  name: 'Cornwall',
  code: 'NO. 42',
  title: 'Saint Denis Streetcar, Taken Apart',
  date: '1899 · RDR2',
  sub: {
    overview: ['Cornwall City Railway', 'Brill-21E single truck'],
    flank: ['Crimson flank slides out', 'Oak benches & globe lamps'],
    exploded: ['Every assembly apart', 'Twin traction motors & gears'],
    hero: ['Magnetic reassembly', 'Full traction departure'],
  },
  cards: [
    {k: 'Traction RPM', kind: 'wave', unit: 'rpm'},
    {k: 'Overhead Line', kind: 'bar', unit: 'V'},
    {k: 'Motor & Axle Load', kind: 'bars', n: 6},
    {k: 'Air Brake', kind: 'bar', unit: 'psi'},
  ],
};

const STATUS = {
  'ROLLING IN': 'Rolling in',
  'STATION STOP': 'Station stop',
  'CABIN OPEN': 'Cabin open',
  TEARDOWN: 'Teardown',
  REASSEMBLY: 'Reassembly',
  'ALL ABOARD': 'All aboard',
  DEPARTING: 'Departing',
};

export function makeTramSim(TL) {
  const FILM = TL.film ?? TL.duration;
  const SPEED = TL.duration / FILM;

  return async ({cfg, canvas, capture}) => {
    const app = document.getElementById('app');
    const st = createStage({canvas, floorY: FLOOR_Y, span: 5.2});
    // 4K shadow map & 8x MSAA quality
    st.setQuality({shadow: 4096, samples: 8});
    const tram = buildTram();
    tram.pose({t: 0});
    tram.root.updateMatrixWorld(true);
    st.addBody(tram);

    const T = makeTramTour(TL);
    const cleanStill = Boolean(cfg?.cleanStill);
    const ui = cleanStill ? null : createConsole(app, {...PAGE, nav: [['overview', 'Overview'], ...ACTS], pills: ACTS});
    const cursorAt = ui ? makeCursor(ui, T.SCRIPT) : () => null;
    const labels = ui ? makeLabels(st, tram.anchors) : () => [];

    const fit = () => (app.style.transform = `scale(${Math.min(innerWidth / 1600, innerHeight / 900)})`);
    const resize = () => {
      fit();
      st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(Math.max(devicePixelRatio || 1, 2), 2.4));
    };
    resize();
    window.TRAM = {st, tram, T};

    // Interactive orbit/zoom/pan + manual cutaway controls when opened live in a browser (!capture)
    const interactive = !capture && !cleanStill;
    const ctrl = {
      manual: interactive, // start interactive immediately in browser so user can drag & pull parts apart!
      az: -48,
      el: 12,
      d: 6.9,
      tx: -0.05,
      ty: 0.06,
      tz: 0,
      flank: 0,
      roof: 0,
      front: 0,
      bogie: 0,
      explode: 0,
      motorSpeed: 0.35,
      wheelAngle: 0,
      lastTime: performance.now(),
      view: 'overview',
    };

    let panelEl = null;
    if (interactive) {
      // Enable pointer events on the canvas and pills
      canvas.style.pointerEvents = 'auto';
      canvas.style.cursor = 'grab';
      const pills = app.querySelectorAll('.vp .pill');
      pills.forEach((p) => {
        p.style.pointerEvents = 'auto';
        p.style.cursor = 'pointer';
      });

      const syncSliders = () => {
        if (!panelEl) return;
        for (const k of ['explode', 'flank', 'roof', 'front', 'bogie', 'motorSpeed']) {
          const inp = panelEl.querySelector(`input[data-k="${k}"]`);
          const val = panelEl.querySelector(`span[data-v="${k}"]`);
          if (inp) inp.value = String(Math.round(ctrl[k] * 100));
          if (val) val.textContent = `${Math.round(ctrl[k] * 100)}%`;
        }
        const modeBtn = panelEl.querySelector('button[data-act="mode"]');
        if (modeBtn) modeBtn.textContent = ctrl.manual ? 'Mode: Manual (Orbit)' : 'Mode: Auto-Tour';
      };

      // Clicking the top pill buttons switches cutaway presets
      const pillOrder = ['flank', 'exploded', 'hero'];
      pills.forEach((p, idx) => {
        p.addEventListener('click', () => {
          const act = pillOrder[idx];
          ctrl.manual = true;
          ctrl.view = act;
          if (act === 'flank') {
            Object.assign(ctrl, {explode: 0, flank: 1, roof: 0.42, front: 0, bogie: 0.35, az: -12, el: 20, d: 6.7, tx: 0, ty: 0.05, tz: 0.1});
          } else if (act === 'exploded') {
            Object.assign(ctrl, {explode: 1, flank: 0, roof: 0, front: 0, bogie: 0, az: -34, el: 23, d: 9.6, tx: 0, ty: 0, tz: 0});
          } else if (act === 'hero') {
            Object.assign(ctrl, {explode: 0, flank: 0, roof: 0, front: 0, bogie: 0, motorSpeed: 0.9, az: -48, el: 10, d: 6.8, tx: -0.05, ty: 0.06, tz: 0});
          }
          syncSliders();
        });
      });

      // Left-drag to orbit, right/middle-drag to pan, scroll wheel to zoom
      let dragMode = null;
      let lx = 0;
      let ly = 0;
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('pointerdown', (e) => {
        ctrl.manual = true;
        dragMode = e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'orbit';
        lx = e.clientX;
        ly = e.clientY;
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = 'grabbing';
        syncSliders();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!dragMode) return;
        const dx = e.clientX - lx;
        const dy = e.clientY - ly;
        lx = e.clientX;
        ly = e.clientY;
        if (dragMode === 'orbit') {
          ctrl.az -= dx * 0.38;
          ctrl.el = Math.max(-25, Math.min(75, ctrl.el + dy * 0.32));
        } else {
          const panScale = ctrl.d * 0.0014;
          const azR = ctrl.az * D2R;
          ctrl.tx -= (dx * Math.cos(azR)) * panScale;
          ctrl.tz += (dx * Math.sin(azR)) * panScale;
          ctrl.ty += dy * panScale;
        }
      });
      const endDrag = () => {
        dragMode = null;
        canvas.style.cursor = 'grab';
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          ctrl.manual = true;
          ctrl.d = Math.max(2.4, Math.min(18, ctrl.d * (1 + Math.sign(e.deltaY) * 0.09)));
          syncSliders();
        },
        {passive: false},
      );

      // Compact interactive cutaway control drawer on the bottom-left (no overlap with chapter nav)
      panelEl = document.createElement('div');
      panelEl.style.cssText =
        'position:absolute;left:42px;bottom:24px;width:214px;padding:10px 12px;border-radius:12px;' +
        'background:rgba(255,255,255,0.95);border:1px solid #d9e2ec;box-shadow:0 8px 24px rgba(15,23,42,0.1);' +
        'font:500 11.5px/1.25 Inter,system-ui,sans-serif;color:#1e293b;pointer-events:auto;z-index:20;';
      panelEl.innerHTML = `
        <div style="font:700 11px/1 Inter,sans-serif;letter-spacing:.6px;text-transform:uppercase;color:#64748b;margin-bottom:8px;">
          3D Cutaway Controls
        </div>
        <div style="font-size:11px;color:#64748b;margin-bottom:10px;">
          Drag: Orbit · Right-Drag: Pan · Scroll: Zoom
        </div>
        ${[
          ['explode', 'Full Explode'],
          ['flank', 'Cornwall Flank'],
          ['roof', 'Clerestory Roof'],
          ['front', 'Front Dash & Lamp'],
          ['bogie', 'Brill-21E Bogie'],
          ['motorSpeed', 'Traction Motors'],
        ]
          .map(
            ([k, label]) => `
          <label style="display:block;margin-bottom:7px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
              <span>${label}</span><span data-v="${k}" style="font-weight:700;color:#0f172a">0%</span>
            </div>
            <input type="range" min="0" max="100" value="0" data-k="${k}" style="width:100%;accent-color:#16b364;cursor:pointer;" />
          </label>`,
          )
          .join('')}
        <div style="display:flex;gap:6px;margin-top:8px;">
          <button data-act="mode" style="flex:1;padding:6px 8px;border-radius:8px;border:1px solid #16b364;background:#effbf4;color:#0b7a43;font:600 11px/1 Inter,sans-serif;cursor:pointer;">Mode: Manual (Orbit)</button>
          <button data-act="reset" style="padding:6px 9px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font:600 11px/1 Inter,sans-serif;cursor:pointer;">Reset</button>
        </div>
      `;
      app.appendChild(panelEl);

      panelEl.querySelectorAll('input[type="range"]').forEach((inp) => {
        inp.addEventListener('input', () => {
          ctrl.manual = true;
          const k = inp.dataset.k;
          ctrl[k] = Number(inp.value) / 100;
          ctrl.view = ctrl.explode > 0.1 ? 'exploded' : ctrl.flank > 0.1 ? 'flank' : 'overview';
          syncSliders();
        });
      });
      panelEl.querySelector('button[data-act="mode"]').addEventListener('click', () => {
        ctrl.manual = !ctrl.manual;
        syncSliders();
      });
      panelEl.querySelector('button[data-act="reset"]').addEventListener('click', () => {
        ctrl.manual = true;
        Object.assign(ctrl, {
          az: -48,
          el: 12,
          d: 6.9,
          tx: -0.05,
          ty: 0.06,
          tz: 0,
          flank: 0,
          roof: 0,
          front: 0,
          bogie: 0,
          explode: 0,
          motorSpeed: 0.35,
          view: 'overview',
        });
        syncSliders();
      });
      syncSliders();
    }

    return {
      resize,
      render(tf) {
        if (cleanStill) {
          // Photo-match still pose (front-3/4 matching the RDR2 reference photograph)
          tram.pose({t: 0, flank: 0, roof: 0, front: 0, bogie: 0, explode: 0, wheelAngle: 0, lampBoost: 1.15});
          tram.root.position.set(0, 0, 0);
          tram.root.rotation.set(0, 0, 0);
          st.frame({az: -52 * D2R, el: 7 * D2R, d: 6.3, tx: -0.05, ty: 0.12, tz: 0, sx: 0, sy: 0}, {guides: false});
          return {};
        }

        if (interactive && ctrl.manual) {
          const now = performance.now();
          const dt = Math.min(0.05, (now - ctrl.lastTime) / 1000);
          ctrl.lastTime = now;
          ctrl.wheelAngle += ctrl.motorSpeed * 8.0 * dt;

          tram.pose({
            t: now / 1000,
            flank: ctrl.flank,
            roof: ctrl.roof,
            front: ctrl.front,
            bogie: ctrl.bogie,
            explode: ctrl.explode,
            wheelAngle: ctrl.wheelAngle,
            lampBoost: 1.2,
          });
          tram.root.position.set(0, 0, 0);
          tram.root.rotation.set(0, 0, 0);

          st.frame(
            {
              az: ctrl.az * D2R,
              el: ctrl.el * D2R,
              d: ctrl.d,
              tx: ctrl.tx,
              ty: ctrl.ty,
              tz: ctrl.tz,
              sx: SHIFT[0],
              sy: SHIFT[1],
            },
            {guides: false},
          );

          const openAmt = Math.max(ctrl.explode, ctrl.flank, ctrl.roof, ctrl.front, ctrl.bogie);
          const rpm = Math.round(ctrl.motorSpeed * 220);
          const wave = Array.from({length: 24}, (_, i) => Math.sin(now * 0.006 + i * 0.45) * (0.2 + ctrl.motorSpeed * 0.7));
          const servos = [0, 1, 2, 3, 4, 5].map((i) => Math.min(1, 0.2 + ctrl.motorSpeed * 0.5 + 0.18 * Math.sin(now * 0.004 + i)));
          ui.update({
            time: 0,
            dur: FILM,
            status: openAmt > 0.05 ? 'Interactive Cutaway' : 'Interactive Orbit',
            cards: [
              {v: String(rpm), wave},
              {v: String(Math.round(520 + ctrl.motorSpeed * 40)), bar: 0.85 + ctrl.motorSpeed * 0.1},
              {bars: servos},
              {v: '72', bar: 0.78},
            ],
            apart: Math.round(openAmt * 100),
            view: ctrl.view,
            callouts: [],
            cursor: null,
          });
          return {};
        }

        const t = tf * SPEED;
        const s = T.stateAt(t);
        tram.pose({
          t,
          flank: s.flank,
          roof: s.roof,
          front: s.front,
          bogie: s.bogie,
          explode: s.explode,
          wheelAngle: s.wheelAngle,
          lampBoost: s.lampBoost,
        });
        tram.root.position.set(s.pos.x, s.pos.y, s.pos.z);
        tram.root.rotation.set(0, 0, s.pitch * D2R);

        const c = s.cam;
        st.frame(
          {
            az: c.az * D2R,
            el: c.el * D2R,
            d: c.d,
            tx: c.tx,
            ty: c.ty,
            tz: c.tz,
            sx: SHIFT[0],
            sy: SHIFT[1],
          },
          {guides: false},
        );

        const tel = T.telemetry(t, s);
        ui.update({
          time: tf,
          dur: FILM,
          status: STATUS[tel.status] ?? nice(tel.status),
          cards: [
            {v: String(tel.rpm), wave: tel.wave},
            {v: String(Math.round(tel.lineV * 550)), bar: tel.lineV},
            {bars: tel.servos},
            {v: String(Math.round(tel.airPsi * 90)), bar: tel.airPsi},
          ],
          apart: Math.round(Math.max(s.flank, s.explode) * 100),
          view: s.view,
          callouts: labels(tel.labelSet),
          cursor: cursorAt(t),
        });
        return {};
      },
    };
  };
}

export const runTramSim = (TL, title = 'tram-demo') =>
  runSim(
    {duration: TL.film ?? TL.duration, fps: 60, theme: 'light', hud: {enabled: false, title, subtitle: ''}, director: {enabled: false}, watermark: ''},
    makeTramSim(TL),
  );
