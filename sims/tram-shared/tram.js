// RDR2 Saint Denis "Cornwall City Railway" vintage electric streetcar, built entirely in code.
// Modular cutaway assemblies: chassis/interior, bogie (Brill-style truck + traction motors),
// front dash/windshield/headlamp, rear vestibule, near/far Cornwall flanks, clerestory roof + trolley pole.
import * as THREE from 'three';
import {box, createMaterials, cyl, makeCoilSpring, makeGear} from './parts.js';

export const FLOOR_Y = -0.82;

// Create a curved panel along Z (bowed outward in -X for front)
function makeBowedPanel(widthZ, heightY, bowX, segsZ, mat, flip = false) {
  const geo = new THREE.PlaneGeometry(widthZ, heightY, segsZ, 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getX(i); // -widthZ/2 .. +widthZ/2
    const y = pos.getY(i);
    const u = z / (widthZ * 0.5); // -1..1
    const x = -bowX * (1 - u * u); // bulges toward -X at center
    pos.setXYZ(i, x, y, z);
    // When looking at the front (-X face) from -X toward +X, left is -Z and right is +Z,
    // which matches PlaneGeometry's u = 0..1 naturally!
    uv.setX(i, (u + 1) * 0.5);
  }
  if (flip) {
    const idx = geo.index;
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      idx.setX(i + 1, c);
      idx.setX(i + 2, b);
    }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Extruded arched roof profile along X (high-res 36-segment curve for 4K)
function makeArchedRoof(lengthX, widthZ, riseY, thickY, mat) {
  const shape = new THREE.Shape();
  const hw = widthZ / 2;
  const segs = 36;
  for (let i = 0; i <= segs; i++) {
    const u = (i / segs) * 2 - 1;
    const z = u * hw;
    const y = riseY * (1 - u * u);
    if (i === 0) shape.moveTo(z, y);
    else shape.lineTo(z, y);
  }
  for (let i = segs; i >= 0; i--) {
    const u = (i / segs) * 2 - 1;
    const z = u * hw;
    const y = riseY * (1 - u * u) - thickY;
    shape.lineTo(z, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {depth: lengthX, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2});
  geo.translate(0, 0, -lengthX / 2);
  // Rotate so extrusion axis (Z) maps to X, and profile X maps to Z
  geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildFlank(side, M) {
  // side = +1 (near side facing +Z) or -1 (far side facing -Z)
  const g = new THREE.Group();
  const zBase = side * 0.61;
  const wallT = 0.045;
  const len = 2.56; // x = -1.28 .. +1.28

  // Lower solid painted steel wall (y = -0.44 .. +0.08, height 0.52)
  g.add(box(len, 0.52, wallT, M.body, 0, -0.18, zBase));

  // Recessed lower skirt apron & horizontal molding rails
  g.add(box(len + 0.02, 0.06, wallT + 0.018, M.bodyDark, 0, -0.42, zBase + side * 0.004));
  g.add(box(len + 0.03, 0.036, wallT + 0.024, M.bodyTrim, 0, 0.075, zBase + side * 0.008));
  g.add(box(len + 0.02, 0.022, wallT + 0.016, M.bodyDark, 0, -0.01, zBase + side * 0.006));

  // Corner bulkhead posts (front & rear of cabin wall)
  for (const sx of [-1, 1]) {
    g.add(box(0.065, 1.0, wallT + 0.02, M.bodyDark, sx * (len / 2 - 0.02), 0.05, zBase + side * 0.004));
    // Curved wrought-iron boarding grab handle on the bulkhead post
    const railPts = [
      new THREE.Vector3(sx * (len / 2 + 0.01), -0.34, zBase + side * 0.015),
      new THREE.Vector3(sx * (len / 2 + 0.06), -0.28, zBase + side * 0.035),
      new THREE.Vector3(sx * (len / 2 + 0.06), 0.28, zBase + side * 0.035),
      new THREE.Vector3(sx * (len / 2 + 0.01), 0.34, zBase + side * 0.015),
    ];
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 18, 0.011, 8, false), M.iron));
  }

  // Rivet rows along waist rail & skirt (high-detail 4K)
  const rivetGeo = new THREE.SphereGeometry(0.007, 10, 8);
  for (let i = 0; i <= 32; i++) {
    const rx = -1.22 + (2.44 * i) / 32;
    const r1 = new THREE.Mesh(rivetGeo, M.bodyDark);
    r1.position.set(rx, 0.045, zBase + side * (wallT / 2 + 0.004));
    g.add(r1);
    const r2 = new THREE.Mesh(rivetGeo, M.bodyDark);
    r2.position.set(rx, -0.385, zBase + side * (wallT / 2 + 0.004));
    g.add(r2);
  }

  // Crimson "CORNWALL CITY RAILWAY." signboard
  const banner = box(2.14, 0.245, 0.016, M.sideBanner, 0, -0.115, zBase + side * (wallT / 2 + 0.008));
  g.add(banner);
  // Thin dark iron frame around banner
  g.add(box(2.16, 0.26, 0.01, M.bodyDark, 0, -0.115, zBase + side * (wallT / 2 + 0.003)));

  // Cream "MELCHIOR AVE. TO CRESCENT ST." route plaque below
  const route = box(1.38, 0.105, 0.016, M.routeBoard, 0.02, -0.315, zBase + side * (wallT / 2 + 0.008));
  g.add(route);

  // 8 passenger windows with mullions + 16 upper transom panes
  const winCount = 8;
  const spanX = 2.42;
  const stepX = spanX / winCount;
  const winBot = 0.09;
  const winMid = 0.41; // transom divider bar
  const winTop = 0.54;

  // Horizontal window header, transom bar, and oak sill
  g.add(box(len + 0.02, 0.038, wallT + 0.018, M.bodyDark, 0, winTop + 0.012, zBase + side * 0.004));
  g.add(box(spanX + 0.04, 0.026, wallT + 0.01, M.bodyTrim, 0, winMid, zBase + side * 0.002));
  g.add(box(spanX + 0.04, 0.022, wallT + 0.012, M.oakDark, 0, winBot, zBase));

  // Vertical mullions
  for (let i = 0; i <= winCount; i++) {
    const mx = -spanX / 2 + i * stepX;
    g.add(box(0.036, winTop - winBot, wallT + 0.008, M.bodyDark, mx, (winTop + winBot) / 2, zBase + side * 0.002));
    // Sub-mullion inside each transom pane (2 small panes per window)
    if (i < winCount) {
      const tx = mx + stepX * 0.5;
      g.add(box(0.018, winTop - winMid, wallT, M.bodyTrim, tx, (winTop + winMid) / 2, zBase));
    }
  }

  // Clear glass sheet spanning all 8 windows + transoms
  const glass = new THREE.Mesh(new THREE.BoxGeometry(spanX, winTop - winBot - 0.01, 0.008), M.glass);
  glass.position.set(0, (winTop + winBot) / 2, zBase);
  g.add(glass);

  return g;
}

function buildEndVestibule(endSign, M) {
  // endSign = -1 for FRONT (-X, facing photo camera), +1 for REAR (+X)
  const g = new THREE.Group();
  const isFront = endSign === -1;

  // Inner group built in front (-X) orientation, then rotated 180° around Y for rear!
  const inner = new THREE.Group();
  if (!isFront) inner.rotation.y = Math.PI;
  g.add(inner);

  const dashX = -1.78; // where the bow starts
  const bow = 0.13;    // center reaches x = -1.91

  // Bowed front dash panel (y = -0.38 .. +0.08, height 0.46) — 36-segment smooth curve for 4K
  const dashPanel = makeBowedPanel(1.18, 0.48, bow, 36, M.frontDash, false);
  dashPanel.position.set(dashX, -0.15, 0);
  inner.add(dashPanel);

  // Inner backing of front dash (dark steel so inside of dash is solid during explode)
  const dashBack = makeBowedPanel(1.16, 0.47, bow - 0.025, 28, M.bodyDark, true);
  dashBack.position.set(dashX + 0.028, -0.15, 0);
  inner.add(dashBack);

  // Waist rail, upper windshield brow/header, and lower skirt molding across the bowed front
  for (const [ry, rh, extraBow, mat] of [
    [0.095, 0.04, 0.014, M.bodyTrim],
    [0.545, 0.085, 0.018, M.body],
    [0.59, 0.032, 0.022, M.bodyDark],
    [-0.39, 0.034, 0.016, M.bodyDark],
  ]) {
    const bar = makeBowedPanel(1.22, rh, bow + extraBow, 32, mat, false);
    bar.position.set(dashX - 0.004, ry, 0);
    inner.add(bar);
    const barBack = makeBowedPanel(1.20, rh, bow + extraBow - 0.02, 24, M.bodyDark, true);
    barBack.position.set(dashX + 0.02, ry, 0);
    inner.add(barBack);
  }

  // Sleek bowed ribbed/fluted lower anticlimber bumper skirt (4 curved horizontal steel ribs)
  for (let i = 0; i < 4; i++) {
    const ry = -0.43 - i * 0.034;
    const ribBow = bow + 0.028 + i * 0.008;
    const rib = makeBowedPanel(1.22, 0.026, ribBow, 36, i % 2 ? M.bodyTrim : M.bodyDark, false);
    rib.position.set(dashX - 0.008, ry, 0);
    inner.add(rib);
  }
  // Curved solid dark backing skirt right behind the ribs (facing outward so zero gaps!)
  const skirtBack = makeBowedPanel(1.22, 0.145, bow + 0.022, 36, M.iron, false);
  skirtBack.position.set(dashX - 0.002, -0.48, 0);
  inner.add(skirtBack);

  // Central stepped cast-iron HEADLAMP at front center (high-res 40-segment bezel & lens)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(dashX - bow - 0.01, -0.17, 0);
  const housing1 = cyl(0.118, 0.135, 0.065, 40, M.iron);
  housing1.rotation.z = Math.PI / 2;
  lampGroup.add(housing1);
  const housing2 = cyl(0.095, 0.115, 0.055, 40, M.bodyDark, -0.048, 0, 0);
  housing2.rotation.z = Math.PI / 2;
  lampGroup.add(housing2);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 16, 40), M.brass);
  bezel.rotation.y = Math.PI / 2;
  bezel.position.x = -0.072;
  lampGroup.add(bezel);
  // Glowing warm tungsten reflector & bulb inside
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.064, 24, 18), M.lampGlow);
  bulb.scale.set(0.45, 1, 1);
  bulb.position.x = -0.056;
  lampGroup.add(bulb);
  // Convex clear glass lens
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.084, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.45), M.lensGlass);
  lens.rotation.z = Math.PI / 2;
  lens.position.x = -0.044;
  lampGroup.add(lens);
  inner.add(lampGroup);

  // Small auxiliary marker / bell dome to left of headlamp (sits neatly beside lamp without covering CORNWALL)
  const aux = cyl(0.044, 0.052, 0.048, 18, M.iron, dashX - bow * 0.88 - 0.018, -0.17, -0.19);
  aux.rotation.z = Math.PI / 2;
  inner.add(aux);

  // 3-pane bowed front windshield (y = 0.09 .. 0.52)
  const wGlass = makeBowedPanel(1.14, 0.42, bow - 0.005, 16, M.glass);
  wGlass.position.set(dashX, 0.305, 0);
  inner.add(wGlass);

  // 4 vertical windshield mullions (wider center pane: pillars at z = ±0.58 and z = ±0.21)
  for (const pz of [-0.57, -0.21, 0.21, 0.57]) {
    const u = pz / 0.58;
    const px = dashX - bow * (1 - u * u);
    const w = Math.abs(pz) > 0.4 ? 0.055 : 0.036;
    inner.add(box(0.048, 0.45, w, M.bodyDark, px, 0.31, pz));
  }
  // Upper transom bar across front windshield
  const fTransom = makeBowedPanel(1.15, 0.022, bow + 0.002, 14, M.bodyTrim);
  fTransom.position.set(dashX, 0.44, 0);
  inner.add(fTransom);

  // Side-view mirrors on iron brackets (front right & left pillars, matching photo!)
  if (isFront) {
    for (const sz of [1, -1]) {
      const mArm = box(0.02, 0.015, 0.11, M.iron, dashX - 0.01, 0.36, sz * 0.63);
      inner.add(mArm);
      const mirror = box(0.028, 0.095, 0.075, M.bodyTrim, dashX - 0.02, 0.36, sz * 0.69);
      mirror.rotation.y = sz * 0.28;
      inner.add(mirror);
    }
  }

  // Open vestibule boarding step-wells (both sides, x = -1.72 .. -1.28)
  for (const sz of [-1, 1]) {
    // Vestibule floor extension & 2 recessed iron/wood steps
    inner.add(box(0.46, 0.032, 0.18, M.iron, -1.5, -0.44, sz * 0.54));
    inner.add(box(0.42, 0.026, 0.15, M.oakDark, -1.5, -0.57, sz * 0.59));
    // Step side stringers
    for (const sx of [-1.71, -1.29]) {
      inner.add(box(0.024, 0.19, 0.04, M.iron, sx, -0.50, sz * 0.61));
    }
    // Vertical brass stanchion pole in the doorway
    inner.add(cyl(0.013, 0.013, 0.96, 10, M.brass, -1.68, 0.05, sz * 0.59));
    // Curved side grab rail on front corner post
    const gPts = [
      new THREE.Vector3(-1.74, -0.34, sz * 0.62),
      new THREE.Vector3(-1.69, -0.28, sz * 0.65),
      new THREE.Vector3(-1.69, 0.24, sz * 0.65),
      new THREE.Vector3(-1.74, 0.30, sz * 0.62),
    ];
    inner.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 14, 0.01, 8, false), M.iron));
  }

  return {group: g, lampGlow: bulb};
}

function buildBogie(M) {
  // Brill-21E style single-truck undercarriage with 4 flanged wheels, 2 traction motors,
  // exposed spinning spur reduction gears, copper windings, brake shoes, and coil/leaf springs.
  const g = new THREE.Group();
  const axleY = -0.655;
  const wheelR = 0.165;
  const trackHalf = 0.43; // half-gauge
  const axleXs = [-0.66, 0.66];

  const wheels = [];
  const gears = [];
  const pinions = [];

  // Heavy cast-iron sideframes & truss bars
  for (const sz of [-1, 1]) {
    const zf = sz * 0.50;
    // Main top & bottom sideframe bars
    g.add(box(2.05, 0.058, 0.048, M.iron, 0, -0.53, zf));
    g.add(box(1.52, 0.042, 0.042, M.iron, 0, -0.71, zf));
    // Pedestal jaws around each axlebox
    for (const ax of axleXs) {
      g.add(box(0.18, 0.14, 0.085, M.iron, ax, axleY + 0.01, zf));
      g.add(box(0.09, 0.09, 0.095, M.steel, ax, axleY + 0.01, zf + sz * 0.012));
      // Twin helical coil springs flanking each axlebox
      for (const dx of [-0.15, 0.15]) {
        const sp = makeCoilSpring(0.032, 0.0085, 0.13, 5, M.steel);
        sp.position.set(ax + dx, -0.67, zf);
        g.add(sp);
      }
    }
    // Central semi-elliptic leaf spring pack
    for (let l = 0; l < 4; l++) {
      g.add(box(0.56 - l * 0.08, 0.014, 0.05, M.iron, 0, -0.58 - l * 0.015, zf));
    }
    // End cantilever springs
    for (const sx of [-0.94, 0.94]) {
      const sp = makeCoilSpring(0.034, 0.009, 0.11, 4, M.steel);
      sp.position.set(sx, -0.53, zf);
      g.add(sp);
    }
  }

  // Cross-bolsters connecting the two sideframes
  for (const cx of [-0.96, -0.22, 0.22, 0.96]) {
    g.add(box(0.06, 0.055, 1.02, M.iron, cx, -0.53, 0));
  }

  // Axles, flanged steel wheels, brake shoes, and bull gears
  for (let i = 0; i < axleXs.length; i++) {
    const ax = axleXs[i];
    const axleGroup = new THREE.Group();
    axleGroup.position.set(ax, axleY, 0);

    // Steel axle shaft
    const shaft = cyl(0.032, 0.032, 1.04, 14, M.steel);
    shaft.rotation.x = Math.PI / 2;
    axleGroup.add(shaft);

    // Left & right flanged wheels (44-segment machined steel rims for 4K)
    for (const sz of [-1, 1]) {
      const wz = sz * trackHalf;
      const tread = cyl(wheelR, wheelR, 0.058, 44, M.steel, 0, 0, wz);
      tread.rotation.x = Math.PI / 2;
      axleGroup.add(tread);
      const flange = cyl(wheelR + 0.022, wheelR + 0.022, 0.015, 44, M.steel, 0, 0, wz - sz * 0.03);
      flange.rotation.x = Math.PI / 2;
      axleGroup.add(flange);
      const web = cyl(wheelR * 0.78, wheelR * 0.78, 0.04, 36, M.iron, 0, 0, wz);
      web.rotation.x = Math.PI / 2;
      axleGroup.add(web);
      for (let s = 0; s < 6; s++) {
        const spoke = box(wheelR * 1.48, 0.022, 0.048, M.steel, 0, 0, wz);
        spoke.rotation.z = (s * Math.PI) / 6;
        axleGroup.add(spoke);
      }
      // Machined brass axle end cap
      const cap = cyl(0.038, 0.038, 0.068, 20, M.brass, 0, 0, wz);
      cap.rotation.x = Math.PI / 2;
      axleGroup.add(cap);
    }

    // Large spur bull gear mounted on the axle
    const bullGear = makeGear(0.145, 0.042, 22, M.steel, M.brass);
    bullGear.position.set(0, 0, 0.22);
    axleGroup.add(bullGear);
    gears.push(bullGear);

    wheels.push(axleGroup);
    g.add(axleGroup);

    // Cast-iron brake beam & shoes gripping each wheel pair
    const dir = i === 0 ? 1 : -1;
    g.add(box(0.035, 0.035, 0.92, M.iron, ax + dir * 0.21, axleY, 0));
    for (const sz of [-1, 1]) {
      g.add(box(0.045, 0.11, 0.065, M.iron, ax + dir * 0.18, axleY, sz * trackHalf));
    }

    // Electric Traction Motor slung inward from each axle
    const mx = ax + dir * 0.24;
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, axleY + 0.02, -0.04);
    // Cast-iron motor stator barrel
    const barrel = cyl(0.115, 0.115, 0.44, 20, M.iron);
    barrel.rotation.x = Math.PI / 2;
    mGroup.add(barrel);
    // Exposed copper field coils & commutator rings visible through cutaway band
    const coil = cyl(0.121, 0.121, 0.14, 20, M.copper);
    coil.rotation.x = Math.PI / 2;
    mGroup.add(coil);
    const comm = cyl(0.095, 0.095, 0.06, 18, M.brass, 0, 0, 0.23);
    comm.rotation.x = Math.PI / 2;
    mGroup.add(comm);
    // Pinion gear meshing with the axle's bull gear
    const pinion = makeGear(0.072, 0.044, 11, M.brass, M.steel);
    pinion.position.set(0, 0, 0.26);
    mGroup.add(pinion);
    pinions.push(pinion);

    g.add(mGroup);
  }

  // Brake linkage pull-rods along centerline
  g.add(box(1.1, 0.018, 0.018, M.steel, 0, axleY + 0.02, 0.04));
  g.add(box(1.1, 0.018, 0.018, M.steel, 0, axleY - 0.03, -0.04));

  return {group: g, wheels, pinions};
}

function buildRoof(M) {
  const g = new THREE.Group();

  // Main arched lower deck roof overhanging front & rear vestibules (length 3.92)
  const mainRoof = makeArchedRoof(3.92, 1.30, 0.11, 0.036, M.roof);
  mainRoof.position.set(0, 0.56, 0);
  g.add(mainRoof);

  // Teal fascia eaves trim along both sides of main roof
  for (const sz of [-1, 1]) {
    g.add(box(3.86, 0.032, 0.024, M.bodyTrim, 0, 0.555, sz * 0.64));
  }

  // Raised central clerestory (monitor) roof box (length 2.74, width 0.78)
  g.add(box(2.74, 0.14, 0.76, M.bodyDark, 0, 0.72, 0));
  // Clerestory arched cap
  const monitorCap = makeArchedRoof(2.84, 0.84, 0.065, 0.028, M.roof);
  monitorCap.position.set(0, 0.79, 0);
  g.add(monitorCap);

  // Small clerestory side vents/windows (7 per side)
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const cx = -1.08 + i * 0.36;
      g.add(box(0.24, 0.075, 0.015, M.glass, cx, 0.72, sz * 0.385));
    }
    // Iconic cream "CITY OF SAINT DENIS" roof destination signboards on both sides!
    const board = box(1.76, 0.135, 0.022, M.roofBoard, 0.06, 0.735, sz * 0.425);
    g.add(board);
    // Dark iron brackets holding the destination board
    for (const bx of [-0.72, 0.06, 0.84]) {
      g.add(box(0.024, 0.15, 0.05, M.iron, bx, 0.73, sz * 0.40));
    }
  }

  // Trolley swivel turret base with twin tension coil springs atop clerestory
  const base = new THREE.Group();
  base.position.set(-0.22, 0.86, 0);
  base.add(box(0.46, 0.032, 0.34, M.iron, 0, 0.01, 0));
  base.add(cyl(0.11, 0.13, 0.065, 16, M.iron, 0, 0.045, 0));
  for (const sz of [-0.09, 0.09]) {
    const sp = makeCoilSpring(0.026, 0.007, 0.24, 7, M.steel);
    sp.rotation.z = Math.PI / 2;
    sp.position.set(0.12, 0.065, sz);
    base.add(sp);
  }
  g.add(base);

  // Trolley pole pivot group (angles upward and forward/up-left like in the photo, kept in frame!)
  const polePivot = new THREE.Group();
  polePivot.position.set(-0.22, 0.92, 0);
  const poleLen = 1.14;
  // Pole shaft
  const pole = cyl(0.011, 0.018, poleLen, 10, M.steel, 0, poleLen / 2, 0);
  polePivot.add(pole);
  // Brass trolley harp & grooved collector wheel at tip
  const harp = new THREE.Group();
  harp.position.set(0, poleLen + 0.02, 0);
  harp.add(box(0.032, 0.08, 0.055, M.brass, 0, 0, 0));
  const cWheel = cyl(0.048, 0.048, 0.024, 18, M.brass, 0, 0.04, 0);
  cWheel.rotation.x = Math.PI / 2;
  harp.add(cWheel);
  polePivot.add(harp);

  // Angle pole upward & forward (matching the photo's diagonal overhead trolley pole)
  polePivot.rotation.z = 0.96;
  g.add(polePivot);

  return {group: g, polePivot};
}

function buildInteriorAndChassis(M) {
  const g = new THREE.Group();

  // Heavy steel underframe sills & dark weathered oak floor deck
  g.add(box(3.52, 0.055, 1.18, M.iron, 0, -0.445, 0));
  g.add(box(3.44, 0.032, 1.14, M.oakDark, 0, -0.405, 0));

  // Underfloor air-brake reservoir tanks & resistor banks
  for (const tz of [-0.28, 0.28]) {
    const tank = cyl(0.068, 0.068, 0.62, 16, M.iron, -0.05, -0.52, tz);
    tank.rotation.z = Math.PI / 2;
    g.add(tank);
  }
  // Resistor grid box
  g.add(box(0.46, 0.09, 0.34, M.bodyDark, 0.02, -0.51, 0));

  // Longitudinal slatted oak passenger benches along both sides
  for (const sz of [-1, 1]) {
    const bz = sz * 0.44;
    // Seat slats
    for (let s = 0; s < 3; s++) {
      g.add(box(2.38, 0.022, 0.055, M.oak, 0, -0.18, bz - sz * (s * 0.062 - 0.06)));
    }
    // Backrest slats
    for (let s = 0; s < 3; s++) {
      g.add(box(2.38, 0.055, 0.02, M.oak, 0, -0.07 + s * 0.07, sz * 0.54));
    }
    // Cast-iron bench legs
    for (let lx = -1.05; lx <= 1.06; lx += 0.525) {
      g.add(box(0.032, 0.22, 0.16, M.iron, lx, -0.29, bz));
    }
    // Brass armrests at ends of benches
    for (const sx of [-1.18, 1.18]) {
      g.add(box(0.022, 0.14, 0.18, M.brass, sx, -0.11, bz));
    }
  }

  // Interior transverse vestibule partitions (between cabin and open boarding decks)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(box(0.036, 0.94, 0.24, M.oakDark, sx * 1.26, 0.07, sz * 0.46));
    }
    // Overhead bulkhead transom header
    g.add(box(0.038, 0.14, 0.68, M.oakDark, sx * 1.26, 0.48, 0));
  }

  // Overhead brass passenger grab rods & 10 hanging hand straps
  for (const sz of [-1, 1]) {
    const rod = cyl(0.009, 0.009, 2.38, 8, M.brass, 0, 0.48, sz * 0.24);
    rod.rotation.z = Math.PI / 2;
    g.add(rod);
    for (let i = 0; i < 5; i++) {
      const sx = -0.92 + i * 0.46;
      g.add(box(0.012, 0.14, 0.024, M.oakDark, sx, 0.40, sz * 0.24));
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 12), M.brass);
      loop.position.set(sx, 0.315, sz * 0.24);
      g.add(loop);
    }
  }

  // 4 warm glowing vintage ceiling globe lamps along interior centerline
  for (let i = 0; i < 4; i++) {
    const lx = -0.9 + i * 0.6;
    g.add(cyl(0.032, 0.044, 0.035, 12, M.brass, lx, 0.56, 0));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), M.lampGlow);
    globe.position.set(lx, 0.52, 0);
    g.add(globe);
  }

  // Front & rear brass Motorman Controller columns + spoked handbrake wheels
  for (const sx of [-1, 1]) {
    const ctrl = new THREE.Group();
    ctrl.position.set(sx * 1.56, -0.39, -0.16 * sx);
    // Cast-iron drum controller body
    ctrl.add(box(0.14, 0.52, 0.18, M.iron, 0, 0.26, 0));
    // Polished brass top plate & speed crank
    ctrl.add(box(0.15, 0.028, 0.19, M.brass, 0, 0.53, 0));
    ctrl.add(cyl(0.016, 0.016, 0.06, 10, M.brass, 0, 0.56, 0));
    ctrl.add(box(0.14, 0.018, 0.022, M.brass, -0.05 * sx, 0.585, 0.02));
    // Spoked cast-iron handbrake column beside controller
    ctrl.add(cyl(0.016, 0.016, 0.56, 10, M.steel, 0, 0.28, 0.24 * sx));
    const bWheel = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 8, 20), M.brass);
    bWheel.rotation.x = Math.PI / 2;
    bWheel.position.set(0, 0.56, 0.24 * sx);
    ctrl.add(bWheel);
    g.add(ctrl);
  }

  return g;
}

export function buildTram() {
  const M = createMaterials();
  const root = new THREE.Group();

  const chassis = buildInteriorAndChassis(M);
  const bogieData = buildBogie(M);
  const frontData = buildEndVestibule(-1, M);
  const rearData = buildEndVestibule(1, M);
  const flankNear = buildFlank(1, M);
  const flankFar = buildFlank(-1, M);
  const roofData = buildRoof(M);

  root.add(chassis, bogieData.group, frontData.group, rearData.group, flankNear, flankFar, roofData.group);

  // Named anchors for camera targeting & callout labels
  const makeAnchor = (parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return {obj: o, at: new THREE.Vector3(0, 0, 0)};
  };
  const anchors = {
    center: makeAnchor(chassis, 0, 0.05, 0),
    flank: makeAnchor(flankNear, 0, 0.06, 0.65),
    interior: makeAnchor(chassis, 0, 0.05, 0.18),
    front: makeAnchor(frontData.group, -1.92, -0.12, 0),
    roof: makeAnchor(roofData.group, 0, 0.78, 0.25),
    trolley: makeAnchor(roofData.polePivot, 0, 1.15, 0),
    bogie: makeAnchor(bogieData.group, 0, -0.62, 0.45),
    motor: makeAnchor(bogieData.group, -0.42, -0.62, 0.22),
  };

  const tmpV = new THREE.Vector3();
  const anchorAt = (k) => {
    anchors[k].obj.getWorldPosition(tmpV);
    return tmpV.clone();
  };

  function pose({
    t = 0,
    flank = 0,      // 0..1: near Cornwall flank slides/opens out & roof lifts slightly
    roof = 0,       // 0..1: clerestory roof + trolley lifts up
    front = 0,      // 0..1: front dash & headlamp pulls forward
    bogie = 0,      // 0..1: undercarriage truck drops down
    explode = 0,    // 0..1: full cutaway explosion of all assemblies
    wheelAngle = 0, // radians of wheel rotation
    lampBoost = 1,  // headlamp & interior glow multiplier
  } = {}) {
    const fOpen = Math.max(flank, explode);
    const rOpen = Math.max(roof, explode, flank * 0.38);
    const frOpen = Math.max(front, explode);
    const bOpen = Math.max(bogie, explode);

    // Near Cornwall flank pulls out toward +Z and lifts slightly on explode
    flankNear.position.set(0, explode * 0.08, fOpen * 0.92);
    flankNear.rotation.set(-flank * 0.06 * (1 - explode), 0, 0);

    // Far flank pulls out toward -Z on explode
    flankFar.position.set(0, explode * 0.08, -explode * 0.88);

    // Clerestory roof & trolley pole lift cleanly upward
    roofData.group.position.set(0, rOpen * 0.78, 0);
    roofData.polePivot.rotation.z = 0.96 + Math.sin(t * 2.1) * 0.025 + explode * 0.1;

    // Front dash & headlamp separate forward (-X), rear separates aft (+X)
    frontData.group.position.set(-frOpen * 0.72, 0, 0);
    rearData.group.position.set(explode * 0.72, 0, 0);

    // Brill undercarriage bogie drops downward to expose traction motors & gears
    bogieData.group.position.set(0, -bOpen * 0.48, 0);

    // Spin wheels, bull gears, and counter-rotating motor pinions (2:1 ratio)
    for (const w of bogieData.wheels) {
      w.rotation.z = wheelAngle;
    }
    for (const p of bogieData.pinions) {
      p.rotation.z = -wheelAngle * 2.0;
    }

    // Subtle headlamp & copper coil pulse
    M.lampGlow.emissiveIntensity = 1.9 + 0.55 * lampBoost + 0.12 * Math.sin(t * 4.0);
    M.copper.emissiveIntensity = 0.16 + 0.25 * bOpen + 0.08 * Math.sin(t * 6.0);
  }

  const clear = [];
  root.traverse((o) => {
    if (o.isMesh && o.material && o.material.transparent) clear.push(o);
  });

  return {root, anchors, anchorAt, pose, clear, M};
}
