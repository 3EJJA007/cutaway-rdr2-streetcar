// Pure time-based choreography for the RDR2 Saint Denis Cornwall City Railway 10s cutaway demo.
// Every state, camera track, wheel rotation, and telemetry readout is a pure function of scene time t.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const lerp = (a, b, u) => a + (b - a) * u;

// Build a smooth bell window: ramps 0->1 over [t0, t0+rIn], holds, ramps 1->0 over [t1-rOut, t1]
const windowBell = (t, t0, t1, rIn = 0.85, rOut = 0.55) => sm(t0, t0 + rIn, t) * (1 - sm(t1 - rOut, t1, t));

export function makeTramTour(TL) {
  const dur = TL.duration;
  const SCR = [...TL.script].sort((a, b) => a.t - b.t);
  const byAct = (name) => SCR.find((e) => e.act === name)?.t ?? 99;

  const tFlank = byAct('flank');
  const tExplode = byAct('exploded');
  const tAssemble = byAct('assemble');
  const tHero = byAct('hero');

  // Script array for the animated UI cursor (presses the matching pill ~0.18s before each act)
  const SCRIPT = SCR.filter((e) => e.act !== 'assemble').map((e) => ({
    t: e.t,
    act: e.act,
  }));

  // Camera keyframes: distinct side, height, and distance for every beat
  const CAM_KEYS = [
    {t: 0.0, az: -48, el: 8, d: 7.0, tx: -0.05, ty: 0.08, tz: 0.0},
    {t: 2.3, az: -42, el: 10, d: 6.7, tx: -0.02, ty: 0.08, tz: 0.0},
    // Flank & interior cutaway: swing closer to side-3/4 and higher to look inside the cabin
    {t: tFlank + 0.9, az: -12, el: 21, d: 6.8, tx: 0.0, ty: 0.05, tz: 0.12},
    {t: tExplode - 0.1, az: 10, el: 20, d: 6.7, tx: 0.05, ty: 0.05, tz: 0.10},
    // Full teardown explosion: pull back and sweep dramatically around the exploded tram
    {t: tExplode + 0.9, az: -26, el: 24, d: 9.8, tx: 0.0, ty: 0.0, tz: 0.0},
    {t: tAssemble - 0.1, az: -92, el: 22, d: 9.6, tx: 0.0, ty: 0.0, tz: 0.0},
    // Reassembly: swing back toward heroic low front-3/4
    {t: tHero, az: -46, el: 9, d: 6.7, tx: -0.05, ty: 0.02, tz: 0.0},
    // Departure roll-out: track gently as the tram accelerates past the camera
    {t: dur, az: -28, el: 8, d: 7.3, tx: -0.6, ty: 0.02, tz: 0.0},
  ];

  function evalCam(t) {
    if (t <= CAM_KEYS[0].t) return {...CAM_KEYS[0]};
    for (let i = 0; i < CAM_KEYS.length - 1; i++) {
      const a = CAM_KEYS[i];
      const b = CAM_KEYS[i + 1];
      if (t <= b.t) {
        const u = sm(a.t, b.t, t);
        return {
          az: lerp(a.az, b.az, u),
          el: lerp(a.el, b.el, u),
          d: lerp(a.d, b.d, u),
          tx: lerp(a.tx, b.tx, u),
          ty: lerp(a.ty, b.ty, u),
          tz: lerp(a.tz, b.tz, u),
        };
      }
    }
    return {...CAM_KEYS[CAM_KEYS.length - 1]};
  }

  // Tabulate longitudinal travel x(t) and wheel angle from velocity v(t) so render(t) is pure
  const N = 600;
  const speedAt = (t) => {
    // Roll-in decelerating smoothly from t=0 to t=2.1s
    const vIn = 1.65 * (1 - sm(0.0, 2.1, t));
    // Slow bench-test motor spin during teardown so gears visibly turn
    const vTest = 0.65 * sm(tFlank + 0.3, tFlank + 0.9, t) * (1 - sm(tAssemble, tAssemble + 0.5, t));
    // Departure acceleration after tHero + 0.35s
    const vOut = 5.4 * sm(tHero + 0.35, dur - 0.1, t);
    return {vMove: vIn + vOut, vWheel: vIn + vTest + vOut};
  };

  const posX = new Float64Array(N + 1);
  const wheelA = new Float64Array(N + 1);
  const dt = dur / N;
  // Integrate travel relative to rest at t=2.2s
  const rawX = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) {
    const t = i * dt;
    const {vMove, vWheel} = speedAt(t - dt * 0.5);
    rawX[i] = rawX[i - 1] - vMove * dt; // moves toward -X (forward)
    wheelA[i] = wheelA[i - 1] + (vWheel / 0.165) * dt;
  }
  const restIdx = Math.min(N, Math.round((2.2 / dur) * N));
  const xAtRest = rawX[restIdx];
  for (let i = 0; i <= N; i++) {
    posX[i] = rawX[i] - xAtRest;
  }

  const sampleArr = (arr, t) => {
    const f = clamp(t / dur) * N;
    const i = Math.min(N - 1, Math.floor(f));
    return lerp(arr[i], arr[i + 1], f - i);
  };

  function stateAt(t) {
    const flank = windowBell(t, tFlank + 0.15, tExplode + 0.1, 0.85, 0.4);
    const explode = sm(tExplode + 0.15, tExplode + 1.15, t) * (1 - sm(tAssemble, tAssemble + 0.85, t));
    const bogie = Math.max(explode, flank * 0.35);
    const roof = Math.max(explode, flank * 0.42);
    const front = explode;

    let view = 'overview';
    if (t >= tHero) view = 'hero';
    else if (t >= tExplode) view = 'exploded';
    else if (t >= tFlank) view = 'flank';

    const x = sampleArr(posX, t);
    const wheelAngle = sampleArr(wheelA, t);
    const {vMove, vWheel} = speedAt(t);

    // Subtle suspension pitch when braking to a stop or accelerating out
    const pitch = (vMove > 0.1 && t < 2.2 ? -0.45 : 0) + (t > tHero + 0.35 ? 0.55 * sm(tHero + 0.35, tHero + 1.2, t) : 0);
    const lampBoost = t >= tHero ? 1.55 : 1.0;

    return {
      t,
      view,
      flank,
      roof,
      front,
      bogie,
      explode,
      wheelAngle,
      lampBoost,
      pos: {x, y: 0, z: 0},
      pitch,
      cam: evalCam(t),
      vMove,
      vWheel,
      open: {flank, exploded: explode, hero: 0, overview: 0},
    };
  }

  function telemetry(t, s) {
    let status = 'ROLLING IN';
    if (t >= tHero + 0.35) status = 'DEPARTING';
    else if (t >= tHero) status = 'ALL ABOARD';
    else if (t >= tAssemble) status = 'REASSEMBLY';
    else if (t >= tExplode) status = 'TEARDOWN';
    else if (t >= tFlank) status = 'CABIN OPEN';
    else if (t >= 2.0) status = 'STATION STOP';

    // Label callouts shown only while parts are open ({set: [[key, name, sub], ...], o: opacity})
    let labelSet = {set: [], o: 0};
    if (s.flank > 0.35 && s.explode < 0.2) {
      labelSet = {
        o: clamp((s.flank - 0.35) / 0.3),
        set: [
          ['flank', 'CORNWALL FLANK', 'riveted steel · 8 windows'],
          ['interior', 'OAK CABIN', 'slatted benches · brass straps'],
          ['roof', 'CLERESTORY ROOF', 'Saint Denis destination board'],
        ],
      };
    } else if (s.explode > 0.3) {
      labelSet = {
        o: clamp((s.explode - 0.3) / 0.3),
        set: [
          ['trolley', 'TROLLEY POLE', 'spring turret · brass harp'],
          ['front', 'FRONT VESTIBULE', 'bowed dash · tungsten lamp'],
          ['flank', 'CORNWALL SIGNBOARD', 'crimson & gilt livery'],
          ['motor', 'BRILL 21E TRUCK', 'twin traction motors · gears'],
        ],
      };
    }

    const rpm = Math.round(s.vWheel * 58);
    const lineV = clamp(0.86 + 0.08 * Math.sin(t * 2.7) + (s.vWheel > 0.4 ? 0.05 : 0));
    const airPsi = clamp(0.72 + (t < 2.2 ? 0.16 * (1 - t / 2.2) : 0) - 0.12 * s.explode);
    const loadBase = clamp(0.2 + s.vWheel * 0.14 + s.explode * 0.25);
    const servos = [0, 1, 2, 3, 4, 5].map((i) => clamp(loadBase + 0.18 * Math.sin(t * 4.5 + i * 1.1)));

    const wave = [];
    for (let i = 0; i < 24; i++) {
      const ph = t * 5.0 + i * 0.45;
      const amp = 0.25 + clamp(s.vWheel * 0.22, 0, 0.72);
      wave.push(Math.sin(ph) * amp);
    }

    return {status, labelSet, rpm, lineV, airPsi, servos, wave};
  }

  return {SCRIPT, stateAt, telemetry};
}
