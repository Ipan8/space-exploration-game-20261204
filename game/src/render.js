// Every pixel of TETHERLIGHT: the dusty amber surface of VESKA-9, the six
// named sites, the glowing tether, the range rings, the rover, and the HUD
// that answers the mission at a glance (ORE, POWER, CABLE, STORM, SITES, LOG).
import { FIELD, FONT, FONT_MONO, HUD_LOG_MAX, LANDER, ORE_TARGET, PALETTE, POWER, ROVER, TETHER } from './config.js';
import { stormText } from './storm.js';
import { shakeOffset } from './effects.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** A renderer bound to one canvas; the canvas is scaled to fit the window. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  }
  resize();
  window.addEventListener('resize', resize);
  return { canvas, ctx, resize };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

/** Paint the ground: amber gradient, dune bands, craters, rocks, dust. */
function drawGround(ctx, terrain, time) {
  const g = ctx.createLinearGradient(0, 0, FIELD.width, FIELD.height);
  g.addColorStop(0, PALETTE.groundA);
  g.addColorStop(0.55, PALETTE.groundB);
  g.addColorStop(1, PALETTE.groundC);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  ctx.fillStyle = 'rgba(185, 111, 42, 0.35)';
  for (const dune of terrain.dunes) {
    ctx.save();
    ctx.translate(dune.x, dune.y);
    ctx.rotate(dune.tilt);
    ctx.beginPath();
    ctx.ellipse(0, 0, dune.rx, dune.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const patch of terrain.rough) {
    ctx.fillStyle = 'rgba(120, 70, 25, 0.30)';
    ctx.beginPath();
    ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 50, 18, 0.4)';
    ctx.setLineDash([6, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const crater of terrain.craters) {
    ctx.fillStyle = 'rgba(110, 69, 34, 0.5)';
    ctx.beginPath();
    ctx.ellipse(crater.x, crater.y, crater.r, crater.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 150, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(crater.x, crater.y - 2, crater.r, crater.r * 0.72, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  }
  for (const rock of terrain.rocks) {
    ctx.fillStyle = rock.shade > 0.5 ? PALETTE.rock : PALETTE.rockDark;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of terrain.dust) {
    ctx.fillStyle = d.light ? 'rgba(255, 230, 180, 0.5)' : 'rgba(120, 70, 25, 0.45)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // A slow heat shimmer: a soft highlight that drifts across the dunes.
  const shimmer = ctx.createLinearGradient(0, 0, FIELD.width, 0);
  const p = (Math.sin(time * 0.12) * 0.5 + 0.5) * FIELD.width;
  shimmer.addColorStop(0, 'rgba(255, 220, 150, 0)');
  shimmer.addColorStop(Math.max(0, p / FIELD.width - 0.12), 'rgba(255, 220, 150, 0)');
  shimmer.addColorStop(p / FIELD.width, 'rgba(255, 220, 150, 0.10)');
  shimmer.addColorStop(Math.min(1, p / FIELD.width + 0.12), 'rgba(255, 220, 150, 0)');
  shimmer.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.fillStyle = shimmer;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** Paint one survey site: its icon, name tag and ore that is left. */
function drawSite(ctx, site, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2 + site.x);
  ctx.save();
  ctx.translate(site.x, site.y);
  // A soft glow under the site so it reads from across the map.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, site.radius + 26);
  glow.addColorStop(0, 'rgba(255, 240, 200, 0.35)');
  glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius + 26, 0, Math.PI * 2);
  ctx.fill();

  if (site.kind === 'crystal') {
    ctx.fillStyle = PALETTE.crystal;
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      const len = 26 + (i % 2) * 12;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -len * 0.55);
      ctx.lineTo(0, -len);
      ctx.lineTo(7, -len * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.crystalBright;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(5, -18);
    ctx.lineTo(-5, -18);
    ctx.closePath();
    ctx.fill();
  } else if (site.kind === 'ice') {
    ctx.fillStyle = PALETTE.ice;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 0.8, site.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const h = 18 + pulse * 10 + i * 8;
      ctx.beginPath();
      ctx.moveTo(-14 + i * 14, -6);
      ctx.quadraticCurveTo(-14 + i * 14 + 6, -6 - h, -10 + i * 14, -6 - h - 8);
      ctx.stroke();
    }
  } else if (site.kind === 'fungal') {
    ctx.fillStyle = PALETTE.fungal;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a) * 20;
      const cy = Math.sin(a) * 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 9 + (i % 2) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eafff1';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.fungal;
    }
  } else if (site.kind === 'crater') {
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(93, 58, 26, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(-8, -6, 4, 0, Math.PI * 2);
    ctx.arc(10, 8, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'monolith') {
    ctx.fillStyle = PALETTE.monolith;
    ctx.beginPath();
    ctx.moveTo(-12, 22);
    ctx.lineTo(-12, -26);
    ctx.lineTo(12, -34);
    ctx.lineTo(12, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.cable;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(-6, -18);
    ctx.stroke();
    ctx.fillStyle = `rgba(55, 230, 255, ${0.4 + pulse * 0.5})`;
    ctx.beginPath();
    ctx.arc(4, -24, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'wreck') {
    ctx.fillStyle = PALETTE.wreck;
    ctx.save();
    ctx.rotate(0.5);
    roundRect(ctx, -30, -12, 60, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#2c2c38';
    ctx.fillRect(8, -18, 16, 10);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 120, 60, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, -16);
    ctx.quadraticCurveTo(26, -34 - pulse * 8, 18, -44 - pulse * 8);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 140, 60, ${0.25 + pulse * 0.25})`;
    ctx.beginPath();
    ctx.arc(20, -30, 8 + pulse * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Name tag + ore readout under every site.
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24, 16, 8, 0.72)';
  const label = site.name.toUpperCase();
  const w = ctx.measureText(label).width + 14;
  roundRect(ctx, -w / 2, site.radius + 2, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = site.scanned ? PALETTE.text : PALETTE.muted;
  ctx.fillText(label, 0, site.radius + 16);
  if (site.scanned && site.oreLeft > 0) {
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`${Math.ceil(site.oreLeft)} ORE`, 0, site.radius + 36);
  } else if (site.scanned) {
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = PALETTE.ok;
    ctx.fillText('DEPLETED', 0, site.radius + 36);
  }
  // Scan progress ring while the rover scans this site.
  if (site.scanProgress > 0 && !site.scanned) {
    ctx.strokeStyle = PALETTE.cable;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * site.scanProgress);
    ctx.stroke();
  }
  ctx.restore();
}

/** The lander ANCHOR: hex pad, dish, legs, and its name. */
function drawLander(ctx, time) {
  const { x, y } = LANDER;
  ctx.save();
  ctx.translate(x, y);
  const blink = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.fillStyle = 'rgba(244, 246, 248, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * 34;
    const py = Math.sin(a) * 34;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.lander;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.lander;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.landerAccent;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lander;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(10, -30);
  ctx.stroke();
  ctx.fillStyle = PALETTE.lander;
  ctx.beginPath();
  ctx.arc(10, -30, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(55, 230, 255, ${0.5 + blink * 0.5})`;
  ctx.beginPath();
  ctx.arc(-22, 18, 3, 0, Math.PI * 2);
  ctx.arc(22, 18, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24, 16, 8, 0.72)';
  const w = ctx.measureText('ANCHOR — LANDER').width + 14;
  roundRect(ctx, -w / 2, 44, w, 20, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('ANCHOR — LANDER', 0, 58);
  ctx.restore();
}

/** The glowing power cable, lander → live beacons → rover, with a sag. */
function drawCable(ctx, state, nodes, time) {
  const rover = state.rover;
  const chain = [];
  // Walk the live nodes from the rover back to the lander.
  let current = { x: rover.x, y: rover.y };
  let guard = 0;
  while (guard < 6) {
    guard += 1;
    let nearest = null;
    let nearestD = Infinity;
    for (const node of nodes) {
      const d = Math.hypot(current.x - node.x, current.y - node.y);
      if (d < nearestD) {
        nearestD = d;
        nearest = node;
      }
    }
    if (!nearest) break;
    chain.push({ from: current, to: nearest });
    if (nearest.label === 'ANCHOR') break;
    current = nearest;
  }
  const flow = (time * 40) % 26;
  for (const link of chain) {
    const mx = (link.from.x + link.to.x) / 2;
    const my = (link.from.y + link.to.y) / 2 + 14;
    ctx.strokeStyle = rover.connected ? PALETTE.cable : 'rgba(255, 83, 64, 0.9)';
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(link.from.x, link.from.y);
    ctx.quadraticCurveTo(mx, my, link.to.x, link.to.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(link.from.x, link.from.y);
    ctx.quadraticCurveTo(mx, my, link.to.x, link.to.y);
    ctx.stroke();
    // Energy pulses travelling along the cable toward the rover.
    ctx.fillStyle = '#eafcff';
    for (let i = 0; i < 3; i += 1) {
      const t = ((flow + i * 9) % 26) / 26;
      const px = (1 - t) * (1 - t) * link.from.x + 2 * (1 - t) * t * mx + t * t * link.to.x;
      const py = (1 - t) * (1 - t) * link.from.y + 2 * (1 - t) * t * my + t * t * link.to.y;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The range rings: the lander's big circle, each live beacon's smaller one. */
function drawRings(ctx, nodes, time) {
  for (const node of nodes) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.6);
    ctx.strokeStyle = node.label === 'ANCHOR'
      ? `rgba(55, 230, 255, ${0.45 + pulse * 0.2})`
      : `rgba(55, 230, 255, ${0.35 + pulse * 0.15})`;
    ctx.lineWidth = node.label === 'ANCHOR' ? 2.5 : 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.range, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** A relay beacon: a small mast with a pulsing cyan eye. */
function drawBeacon(ctx, beacon, index, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 3 + index);
  ctx.save();
  ctx.translate(beacon.x, beacon.y);
  ctx.fillStyle = beacon.live ? 'rgba(55, 230, 255, 0.25)' : 'rgba(120, 120, 120, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = beacon.live ? '#20242e' : '#555';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = beacon.live ? PALETTE.cable : '#888';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = beacon.live ? `rgba(55, 230, 255, ${0.6 + pulse * 0.4})` : '#999';
  ctx.beginPath();
  ctx.arc(0, -14, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = beacon.live ? PALETTE.cable : '#888';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24, 16, 8, 0.72)';
  roundRect(ctx, -34, 14, 68, 17, 8);
  ctx.fill();
  ctx.fillStyle = beacon.live ? PALETTE.text : '#bbb';
  ctx.fillText(`BEACON-${index + 1}`, 0, 26);
  ctx.restore();
}

/** KITE-1: a six-wheeled rover with a dish, a headlight and a dust trail. */
function drawRover(ctx, rover, time) {
  ctx.save();
  ctx.translate(rover.x, rover.y);
  ctx.rotate(rover.angle);
  // Headlight cone ahead of the rover.
  const beam = ctx.createLinearGradient(18, 0, 90, 0);
  beam.addColorStop(0, 'rgba(255, 244, 200, 0.35)');
  beam.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(90, -26);
  ctx.lineTo(90, 26);
  ctx.lineTo(18, 6);
  ctx.closePath();
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#2c2c34';
  for (const wy of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.arc(-10, wy, 5, 0, Math.PI * 2);
    ctx.arc(10, wy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = PALETTE.rover;
  roundRect(ctx, -18, -13, 36, 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.roverDark;
  roundRect(ctx, -18, 8, 36, 5, 2);
  ctx.fill();
  // Dish + antenna.
  ctx.strokeStyle = '#7a5a28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(-12, -20);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cable;
  ctx.beginPath();
  ctx.arc(-12, -20, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242e';
  ctx.beginPath();
  ctx.arc(8, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rover.connected ? PALETTE.ok : PALETTE.danger;
  ctx.beginPath();
  ctx.arc(8, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name tag.
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24, 16, 8, 0.72)';
  roundRect(ctx, rover.x - 32, rover.y - 44, 64, 18, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('KITE-1', rover.x, rover.y - 31);
}

/** Dust, sparkles, rings and floating numbers, painted over the world. */
function drawEffects(ctx, fx) {
  for (const p of fx.particles) {
    const a = 1 - p.age / p.life;
    ctx.fillStyle = p.kind === 'spark'
      ? `rgba(255, 215, 106, ${a})`
      : `rgba(232, 190, 140, ${a * 0.55})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (p.kind === 'dust' ? 1 + p.age : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of fx.rings) {
    const t = r.age / r.life;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 1 - t;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 8 + t * r.maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const f of fx.floats) {
    const a = 1 - f.age / f.life;
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

/** The top HUD bar and the right-hand discovery log. */
function drawHud(ctx, state, nodes) {
  const rover = state.rover;
  const sitesFound = state.sites.filter((s) => s.scanned).length;
  ctx.save();
  // Top bar.
  ctx.fillStyle = PALETTE.hud;
  roundRect(ctx, 12, 10, FIELD.width - 24, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cable;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('TETHERLIGHT', 28, 38);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('VESKA-9 SURVEY', 28, 56);

  // ORE — the big number.
  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 26px ${FONT_MONO}`;
  ctx.fillText(`ORE ${Math.floor(state.ore)}/${ORE_TARGET}`, 250, 42);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('HAUL HOME TO BANK IT', 250, 60);

  // POWER bar.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('POWER', 470, 32);
  const powerColor = rover.power <= POWER.criticalWarn
    ? PALETTE.danger
    : rover.power <= POWER.lowWarn ? PALETTE.warn : PALETTE.ok;
  bar(ctx, 470, 38, 150, 14, rover.power / POWER.max, powerColor, 'rgba(255,255,255,0.18)');
  ctx.fillStyle = powerColor;
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillText(`${Math.round(rover.power)}%`, 628, 50);
  ctx.fillStyle = rover.connected ? PALETTE.ok : PALETTE.danger;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(rover.connected ? '● ON THE CABLE' : '● OFF THE CABLE', 470, 66);

  // CABLE distance.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 13px ${FONT}`;
  ctx.fillText('CABLE', 700, 32);
  const cableFrac = rover.cableDist / rover.cableMax;
  const cableColor = cableFrac > 0.95 ? PALETTE.danger : cableFrac > 0.85 ? PALETTE.warn : PALETTE.cable;
  ctx.fillStyle = cableColor;
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText(`${Math.round(rover.cableDist)} / ${rover.cableMax} m`, 700, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(`via ${rover.cableTo} · ${state.beacons.left} beacons left`, 700, 66);

  // STORM countdown.
  const stormUrgent = state.storm.left <= 30;
  ctx.fillStyle = stormUrgent ? PALETTE.danger : PALETTE.text;
  ctx.font = `800 24px ${FONT_MONO}`;
  ctx.fillText(stormText(state.storm.left), 920, 42);
  ctx.fillStyle = stormUrgent ? PALETTE.danger : PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('STORM ARRIVES', 920, 60);

  // SITES.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 24px ${FONT_MONO}`;
  ctx.fillText(`SITES ${sitesFound}/6`, 1090, 42);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText('SCAN WITH E', 1090, 60);

  // Discovery log, right side, lowered so the Wreck of the Meridian
  // (top-right site) stays visible above it.
  const logX = FIELD.width - 296;
  const logY = 296;
  const logH = 196;
  ctx.fillStyle = PALETTE.hud;
  roundRect(ctx, logX, logY, 284, logH, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText('DISCOVERY LOG', logX + 14, logY + 22);
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.35)';
  ctx.beginPath();
  ctx.moveTo(logX + 14, logY + 30);
  ctx.lineTo(logX + 270, logY + 30);
  ctx.stroke();
  const lines = state.log.slice(-HUD_LOG_MAX);
  ctx.font = `12px ${FONT_MONO}`;
  lines.forEach((entry, i) => {
    // Trim the line so it never runs past the panel's edge.
    let text = `${entry.t}  ${entry.text}`;
    while (text.length > 4 && ctx.measureText(text).width > 256) {
      text = text.slice(0, -4) + '…';
    }
    ctx.fillStyle = i === lines.length - 1 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(text, logX + 14, logY + 52 + i * 19);
  });
  if (state.log.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('No discoveries yet —', logX + 14, logY + 52);
    ctx.fillText('drive to a site and scan it.', logX + 14, logY + 71);
  }

  // Bottom hint bar.
  ctx.fillStyle = 'rgba(24, 16, 8, 0.6)';
  roundRect(ctx, 12, FIELD.height - 34, 560, 24, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText('WASD / arrows drive · E scan & harvest (hold) · B drop beacon · R restart · M mute', 24, FIELD.height - 17);

  // Context prompt near the rover when a site is in range.
  const site = state.workSite;
  if (site && state.screen === SCREEN_PLAY) {
    const label = !site.scanned
      ? `Hold E to SCAN ${site.name.toUpperCase()}`
      : site.oreLeft > 0
        ? `Hold E to HARVEST ${site.name.toUpperCase()}`
        : `${site.name.toUpperCase()} — DEPLETED`;
    ctx.font = `700 14px ${FONT}`;
    const w = ctx.measureText(label).width + 20;
    const px = Math.max(12, Math.min(FIELD.width - w - 12, rover.x - w / 2));
    const py = Math.max(88, rover.y - 78);
    ctx.fillStyle = 'rgba(24, 16, 8, 0.82)';
    roundRect(ctx, px, py, w, 26, 13);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cable;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(label, px + w / 2, py + 18);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

/** Warning banners: low power, off-cable, storm closing in. */
function drawWarnings(ctx, state) {
  const rover = state.rover;
  const warnings = [];
  if (!rover.connected) warnings.push({ text: '⚠ OFF THE CABLE — CRAWLING ON RESERVE POWER', color: PALETTE.danger });
  else if (rover.power <= POWER.criticalWarn) warnings.push({ text: '⚠ POWER CRITICAL — GET BACK TO THE NETWORK', color: PALETTE.danger });
  else if (rover.power <= POWER.lowWarn) warnings.push({ text: 'LOW POWER — RECHARGE AT THE LANDER OR A BEACON', color: PALETTE.warn });
  if (state.storm.left <= 30 && state.storm.left > 0) warnings.push({ text: `STORM IN ${Math.ceil(state.storm.left)} s — HEAD HOME`, color: PALETTE.danger });
  if (warnings.length === 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  warnings.forEach((w, i) => {
    ctx.font = `800 15px ${FONT}`;
    const width = ctx.measureText(w.text).width + 28;
    const y = 92 + i * 32;
    ctx.fillStyle = 'rgba(24, 16, 8, 0.82)';
    roundRect(ctx, FIELD.width / 2 - width / 2, y, width, 26, 13);
    ctx.fill();
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = w.color;
    ctx.fillText(w.text, FIELD.width / 2, y + 18);
  });
  ctx.restore();
}

/** A dim overlay panel with a title, body lines and a prompt. */
function drawPanel(ctx, title, lines, prompt, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 6, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const w = 560;
  const h = 150 + lines.length * 26;
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2;
  ctx.fillStyle = 'rgba(24, 16, 8, 0.92)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, y + 56);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `16px ${FONT}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, y + 96 + i * 26);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(prompt, FIELD.width / 2, y + h - 24);
  ctx.restore();
}

/** Paint one frame: world, effects, HUD, warnings, and any screen overlay. */
export function draw(renderer, state, screen) {
  const { ctx, canvas } = renderer;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const shake = shakeOffset(state.fx);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(shake.x, shake.y);
  ctx.clearRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  drawGround(ctx, state.terrain, state.fx.time);
  drawRings(ctx, state.nodes, state.fx.time);
  for (const site of state.sites) drawSite(ctx, site, state.fx.time);
  for (let i = 0; i < state.beacons.placed.length; i += 1) {
    drawBeacon(ctx, state.beacons.placed[i], i, state.fx.time);
  }
  drawLander(ctx, state.fx.time);
  drawCable(ctx, state, state.nodes, state.fx.time);
  drawRover(ctx, state.rover, state.fx.time);
  drawEffects(ctx, state.fx);
  drawHud(ctx, state, state.nodes);
  drawWarnings(ctx, state);
  if (state.fx.flash > 0) {
    ctx.globalAlpha = state.fx.flash * 0.35;
    ctx.fillStyle = state.fx.flashColor;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Screen overlays paint on top, unshaken.
  ctx.save();
  ctx.scale(scale, scale);
  if (screen === SCREEN_TITLE) {
    drawPanel(
      ctx,
      'TETHERLIGHT',
      [
        'Rover KITE-1 is tethered to lander ANCHOR by a power cable.',
        `Haul ${ORE_TARGET} ORE home before the solar storm hits in 04:00.`,
        'Scan the six sites, harvest the ore, drop relay beacons to reach further.',
      ],
      'Press ENTER or click to launch the rover',
      PALETTE.cable,
    );
  } else if (screen === SCREEN_PAUSED) {
    drawPanel(ctx, 'PAUSED', ['The storm waits for no one — but it waits for P.'], 'Press P or ENTER to keep driving', PALETTE.warn);
  } else if (screen === SCREEN_OVER) {
    drawPanel(
      ctx,
      state.overReason === 'storm' ? 'THE STORM HIT' : 'POWER LOST',
      [
        state.overReason === 'storm'
          ? 'The solar storm washed over VESKA-9.'
          : 'KITE-1 ran out of power beyond the cable.',
        `Ore hauled: ${Math.floor(state.ore)} / ${ORE_TARGET} · Sites scanned: ${state.sites.filter((s) => s.scanned).length} / 6`,
        'The survey zone keeps its secrets — for now.',
      ],
      'Press R to run the mission again',
      PALETTE.danger,
    );
  } else if (screen === SCREEN_WIN) {
    drawPanel(
      ctx,
      'MISSION COMPLETE',
      [
        `${ORE_TARGET} ORE banked at the lander with time to spare.`,
        `Sites scanned: ${state.sites.filter((s) => s.scanned).length} / 6 · Beacons placed: ${state.beacons.placed.length}`,
        'KITE-1 rides out the storm plugged into ANCHOR, hold full.',
      ],
      'Press R to survey VESKA-9 again',
      PALETTE.ok,
    );
  }
  ctx.restore();
}
