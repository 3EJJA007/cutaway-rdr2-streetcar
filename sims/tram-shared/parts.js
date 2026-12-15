// 4K-grade materials, high-resolution Saint Denis signage textures, procedural bump/roughness
// maps (painted steel patina + oak wood grain), and high-precision mechanical part builders.
import * as THREE from 'three';

export const PAL = {
  body: '#324544',       // weathered dark slate-teal painted steel/wood
  bodyDark: '#233232',   // deeper teal for lower skirt, recessed trim, mullions
  bodyTrim: '#425957',   // slightly lighter slate-teal for moldings & fascia ridges
  roof: '#2a3534',       // dark weathered charcoal-teal roof deck
  crimson: '#8a1e1b',    // Cornwall City Railway crimson banner
  gold: '#e0be66',       // vintage gilt serif lettering & border
  parchment: '#d9c598',  // cream destination & route signboards
  ink: '#4d2318',        // dark red-brown lettering on parchment boards
  iron: '#1e2226',       // cast iron bogie frames, wheels, headlamp housing
  steel: '#68737a',      // machined axles, wheel treads, trolley pole, brake rods
  brass: '#b89143',      // grab poles, controller top, trolley harp, lamp bezels
  copper: '#b85c2d',     // traction motor windings & commutator bars
  oak: '#70492b',        // interior wooden floor & passenger benches
  oakDark: '#4a2f1b',    // dark walnut window sills & seat framing
  lamp: '#ffcf78',       // warm tungsten headlamp & interior globe glow
  glass: '#c8d8d6',      // clear slightly cool window glass
};

function makeCanvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

function makeSideBannerTex() {
  return makeCanvasTex(2048, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#781815');
    g.addColorStop(0.5, '#99221e');
    g.addColorStop(1, '#681412');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Fine brushed paint grain & vintage patina
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.045)' : 'rgba(255,230,190,0.03)';
      ctx.fillRect((i * 293) % w, (i * 113) % h, 34, 3);
    }

    // Outer & inner gilt pinstripe borders with corner flourishes
    ctx.strokeStyle = '#e4be62';
    ctx.lineWidth = 13;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = 'rgba(228,190,98,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, w - 72, h - 72);

    // Corner gold bolts
    ctx.fillStyle = '#c9a34c';
    for (const [cx, cy] of [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ultra-crisp vintage serif lettering
    ctx.fillStyle = '#ebd07e';
    ctx.font = 'bold 116px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(18,4,4,0.75)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    ctx.fillText('CORNWALL CITY RAILWAY.', w / 2, h / 2 + 6);
  });
}

function makeRouteBoardTex() {
  return makeCanvasTex(1536, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e3d4ad');
    g.addColorStop(1, '#c8b282');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(80,50,20,0.03)' : 'rgba(255,250,235,0.04)';
      ctx.fillRect((i * 211) % w, (i * 73) % h, 26, 3);
    }

    ctx.strokeStyle = '#5c2c1c';
    ctx.lineWidth = 11;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = 'rgba(92,44,28,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = '#4c2012';
    ctx.font = 'bold 68px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MELCHIOR AVE. TO CRESCENT ST.', w / 2, h / 2 + 4);
  });
}

function makeRoofBoardTex() {
  return makeCanvasTex(2048, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#e6d5a8');
    g.addColorStop(1, '#c5ad78');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(70,40,15,0.03)' : 'rgba(255,248,230,0.04)';
      ctx.fillRect((i * 257) % w, (i * 97) % h, 36, 3);
    }

    ctx.strokeStyle = '#542618';
    ctx.lineWidth = 15;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = 'rgba(84,38,24,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, w - 60, h - 60);

    ctx.fillStyle = '#522012';
    ctx.font = 'bold 116px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CITY OF SAINT DENIS', w / 2, h / 2 + 6);
  });
}

function makeFrontDashTex() {
  return makeCanvasTex(2048, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#374c4b');
    g.addColorStop(0.6, '#2d403f');
    g.addColorStop(1, '#213030');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Fine painted steel texture & double rivet rows
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(190,220,215,0.025)';
      ctx.fillRect((i * 271) % w, (i * 131) % h, 24, 14);
    }
    for (let x = 64; x < w; x += 72) {
      for (const ry of [52, h - 84]) {
        ctx.fillStyle = 'rgba(12,20,20,0.55)';
        ctx.beginPath();
        ctx.arc(x, ry, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(160,195,190,0.28)';
        ctx.beginPath();
        ctx.arc(x - 2, ry - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Folded cream ribbon backs
    ctx.fillStyle = '#dbc79d';
    ctx.strokeStyle = '#472219';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(410, 300);
    ctx.lineTo(560, 440);
    ctx.lineTo(505, 625);
    ctx.lineTo(345, 470);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w - 410, 300);
    ctx.lineTo(w - 560, 440);
    ctx.lineTo(w - 505, 625);
    ctx.lineTo(w - 345, 470);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top arched crimson banner: CORNWALL
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(390, 236);
    ctx.quadraticCurveTo(w / 2, 48, w - 390, 236);
    ctx.lineTo(w - 390, 384);
    ctx.quadraticCurveTo(w / 2, 196, 390, 384);
    ctx.closePath();
    ctx.fillStyle = '#92201c';
    ctx.fill();
    ctx.strokeStyle = '#dfb960';
    ctx.lineWidth = 8;
    ctx.stroke();

    const word = 'CORNWALL';
    ctx.fillStyle = '#edd07b';
    ctx.font = 'bold 104px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(20,4,4,0.7)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    const startA = -0.34;
    const endA = 0.34;
    const R = 1520;
    const cy = 1740;
    for (let i = 0; i < word.length; i++) {
      const a = startA + ((endA - startA) * i) / (word.length - 1);
      ctx.save();
      ctx.translate(w / 2 + Math.sin(a) * R, cy - Math.cos(a) * R);
      ctx.rotate(a);
      ctx.fillText(word[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // Left lower crimson tail: CITY
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(190, 550);
    ctx.lineTo(620, 500);
    ctx.lineTo(580, 650);
    ctx.lineTo(160, 690);
    ctx.closePath();
    ctx.fillStyle = '#92201c';
    ctx.fill();
    ctx.strokeStyle = '#dfb960';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.translate(396, 596);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#edd07b';
    ctx.font = 'bold 92px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CITY', 0, 0);
    ctx.restore();

    // Right lower crimson tail: RAIL
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w - 620, 500);
    ctx.lineTo(w - 190, 550);
    ctx.lineTo(w - 160, 690);
    ctx.lineTo(w - 580, 650);
    ctx.closePath();
    ctx.fillStyle = '#92201c';
    ctx.fill();
    ctx.strokeStyle = '#dfb960';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.translate(w - 396, 596);
    ctx.rotate(0.08);
    ctx.fillStyle = '#edd07b';
    ctx.font = 'bold 92px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAIL', 0, 0);
    ctx.restore();
  });
}

function makePaintedSteelTex() {
  return makeCanvasTex(1024, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#374e4d');
    g.addColorStop(0.55, '#2d403f');
    g.addColorStop(1, '#223131');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Vertical steel plate seams + subtle highlight edge
    for (let x = 128; x < w; x += 128) {
      ctx.strokeStyle = 'rgba(10,16,16,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(160,195,190,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 3, 0);
      ctx.lineTo(x + 3, h);
      ctx.stroke();
    }
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.045)' : 'rgba(200,225,220,0.025)';
      ctx.fillRect((i * 239) % w, (i * 149) % h, 36, 7);
    }
  });
}

function makeSteelBumpTex() {
  return makeCanvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let x = 128; x < w; x += 128) {
        ctx.fillStyle = '#383838';
        ctx.fillRect(x - 1, 0, 3, h);
      }
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = i % 2 ? '#767676' : '#8a8a8a';
        ctx.fillRect((i * 191) % w, (i * 107) % h, 28, 3);
      }
    },
    false,
  );
}

function makeOakTex(dark = false) {
  return makeCanvasTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = dark ? '#4b301c' : '#744c2d';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      ctx.fillStyle = 'rgba(20,10,4,0.35)';
      ctx.fillRect(0, y, w, 3);
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(30,15,5,0.08)' : 'rgba(220,175,120,0.05)';
      ctx.fillRect((i * 173) % w, (i * 47) % h, 90, 2);
    }
  });
}

export function createMaterials() {
  const bodyTex = makePaintedSteelTex();
  const steelBump = makeSteelBumpTex();
  const frontTex = makeFrontDashTex();
  const sideBannerTex = makeSideBannerTex();
  const routeTex = makeRouteBoardTex();
  const roofBoardTex = makeRoofBoardTex();
  const oakTex = makeOakTex(false);
  const oakDarkTex = makeOakTex(true);

  return {
    body: new THREE.MeshPhysicalMaterial({
      map: bodyTex,
      bumpMap: steelBump,
      bumpScale: 0.004,
      roughness: 0.42,
      metalness: 0.3,
      clearcoat: 0.4,
      clearcoatRoughness: 0.34,
    }),
    bodyDark: new THREE.MeshPhysicalMaterial({
      color: PAL.bodyDark,
      bumpMap: steelBump,
      bumpScale: 0.003,
      roughness: 0.5,
      metalness: 0.32,
      clearcoat: 0.24,
      clearcoatRoughness: 0.42,
    }),
    bodyTrim: new THREE.MeshPhysicalMaterial({
      color: PAL.bodyTrim,
      roughness: 0.4,
      metalness: 0.28,
      clearcoat: 0.34,
      clearcoatRoughness: 0.32,
    }),
    roof: new THREE.MeshStandardMaterial({
      color: PAL.roof,
      bumpMap: steelBump,
      bumpScale: 0.005,
      roughness: 0.66,
      metalness: 0.24,
    }),
    frontDash: new THREE.MeshPhysicalMaterial({
      map: frontTex,
      bumpMap: steelBump,
      bumpScale: 0.003,
      roughness: 0.38,
      metalness: 0.28,
      clearcoat: 0.38,
      clearcoatRoughness: 0.32,
    }),
    sideBanner: new THREE.MeshPhysicalMaterial({
      map: sideBannerTex,
      roughness: 0.34,
      metalness: 0.16,
      clearcoat: 0.48,
      clearcoatRoughness: 0.26,
    }),
    routeBoard: new THREE.MeshStandardMaterial({
      map: routeTex,
      roughness: 0.48,
      metalness: 0.05,
    }),
    roofBoard: new THREE.MeshStandardMaterial({
      map: roofBoardTex,
      roughness: 0.46,
      metalness: 0.05,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: PAL.iron,
      bumpMap: steelBump,
      bumpScale: 0.004,
      roughness: 0.5,
      metalness: 0.8,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: PAL.steel,
      roughness: 0.26,
      metalness: 0.9,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: PAL.brass,
      roughness: 0.24,
      metalness: 0.9,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: PAL.copper,
      roughness: 0.3,
      metalness: 0.86,
      emissive: new THREE.Color('#6b2a0a'),
      emissiveIntensity: 0.2,
    }),
    oak: new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.56,
      metalness: 0.04,
    }),
    oakDark: new THREE.MeshStandardMaterial({
      map: oakDarkTex,
      roughness: 0.54,
      metalness: 0.06,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#fff3d4',
      emissive: new THREE.Color(PAL.lamp),
      emissiveIntensity: 2.3,
      roughness: 0.12,
      metalness: 0.0,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: PAL.glass,
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      metalness: 0.05,
      reflectivity: 0.95,
      clearcoat: 0.8,
      depthWrite: false,
    }),
    lensGlass: new THREE.MeshPhysicalMaterial({
      color: '#fff6e0',
      transparent: true,
      opacity: 0.34,
      roughness: 0.04,
      metalness: 0.0,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  };
}

/** Build a real toothed spur gear extruded along Z (centered at origin). */
export function makeGear(radius, thickness, teeth, mat, hubMat) {
  const g = new THREE.Group();
  const innerR = radius * 0.84;
  const outerR = radius;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const p0 = a0;
    const p1 = a0 + step * 0.18;
    const p2 = a0 + step * 0.32;
    const p3 = a0 + step * 0.62;
    const p4 = a0 + step * 0.76;
    if (i === 0) shape.moveTo(Math.cos(p0) * innerR, Math.sin(p0) * innerR);
    else shape.lineTo(Math.cos(p0) * innerR, Math.sin(p0) * innerR);
    shape.lineTo(Math.cos(p1) * innerR, Math.sin(p1) * innerR);
    shape.lineTo(Math.cos(p2) * outerR, Math.sin(p2) * outerR);
    shape.lineTo(Math.cos(p3) * outerR, Math.sin(p3) * outerR);
    shape.lineTo(Math.cos(p4) * innerR, Math.sin(p4) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.28, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {depth: thickness, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2});
  geo.translate(0, 0, -thickness / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, thickness * 1.4, 24), hubMat || mat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

/** Build a helical coil spring along Y from y=0 to y=height. */
export function makeCoilSpring(radius, wireR, height, turns, mat) {
  const pts = [];
  const segs = turns * 20;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = u * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, u * height, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, wireR, 10, false), mat);
  mesh.castShadow = true;
  return mesh;
}

/** Helper to add a positioned box mesh quickly. */
export function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Helper to add a cylinder along Y by default. */
export function cyl(rt, rb, h, segs, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
