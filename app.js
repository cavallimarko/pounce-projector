/* Pounce Projector: floor games for cats.
   Plain JavaScript with no build step and no dependencies, so it can be served as-is from GitHub Pages. */
(() => {
'use strict';

// ---------- Game modes ----------
const MODES = [
  { id: 'mouse',   name: 'Mice',          desc: 'Darting, pausing, hiding mice' },
  { id: 'laser',   name: 'Laser dot',     desc: 'Zips, circles, stops, vanishes' },
  { id: 'bugs',    name: 'Bugs & flies',  desc: 'Erratic flyers that land' },
  { id: 'feather', name: 'Feather wand',  desc: 'A swooping feather on a string' },
  { id: 'snake',   name: 'Wiggly string', desc: 'A slithering ribbon or worm' },
  { id: 'fish',    name: 'Fish pond',     desc: 'Calm swimming fish with ripples' },
  { id: 'peek',    name: 'Peekaboo holes',desc: 'Mice pop out of holes' },
  { id: 'mix',     name: 'Mixed bag',     desc: 'A bit of everything' },
  { id: 'manual',  name: 'You drive',     desc: 'Your mouse or finger moves the dot' },
];

const DEFAULTS = {
  mode: 'mouse', theme: 'shadow', color: '#3fa9ff', speed: 1, count: 2, size: 1, bg: 0.85,
  sound: true, autoCycle: false, hideEdges: true, session: 10,
  mt: 0, mb: 0, ml: 0, mr: 0, showBounds: false,
  camFlipX: false, camFlipY: false, camSens: 5, camDebug: false,
};
let S = Object.assign({}, DEFAULTS);
try { Object.assign(S, JSON.parse(localStorage.getItem('pounce-settings') || '{}')); } catch (e) {}
const save = () => localStorage.setItem('pounce-settings', JSON.stringify(S));

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerpAngle = (a, b, t) => { let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t; };

const canvas = $('stage');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
let area = { x: 0, y: 0, w: 1, h: 1 };
let unit = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  computeArea();
}
function computeArea() {
  const x = W * S.ml / 100, y = H * S.mt / 100;
  area = { x, y, w: Math.max(50, W - x - W * S.mr / 100), h: Math.max(50, H - y - H * S.mb / 100) };
  unit = Math.min(area.w, area.h) / 800;
}
window.addEventListener('resize', resize);

function randIn(pad = 0.08) {
  return { x: area.x + area.w * rand(pad, 1 - pad), y: area.y + area.h * rand(pad, 1 - pad) };
}
function offEdge(extra) {
  const e = extra * unit;
  switch (Math.floor(Math.random() * 4)) {
    case 0: return { x: area.x - e, y: area.y + rand(0.1, 0.9) * area.h };
    case 1: return { x: area.x + area.w + e, y: area.y + rand(0.1, 0.9) * area.h };
    case 2: return { x: area.x + rand(0.1, 0.9) * area.w, y: area.y - e };
    default: return { x: area.x + rand(0.1, 0.9) * area.w, y: area.y + area.h + e };
  }
}
function nearestEdgeOut(x, y, extra) {
  const e = extra * unit;
  const dl = x - area.x, dr = area.x + area.w - x, dt = y - area.y, db = area.y + area.h - y;
  const m = Math.min(dl, dr, dt, db);
  if (m === dl) return { x: area.x - e, y };
  if (m === dr) return { x: area.x + area.w + e, y };
  if (m === dt) return { x, y: area.y - e };
  return { x, y: area.y + area.h + e };
}
function outside(p, margin) {
  const m = margin * unit;
  return p.x < area.x - m || p.x > area.x + area.w + m || p.y < area.y - m || p.y > area.y + area.h + m;
}

// ---------- Colors ----------
function colors() {
  const b = Math.round(S.bg * 255);
  if (S.theme === 'shadow') {
    return { bg: `rgb(${b},${b},${b})`, fg: '#0b0b0b', soft: 'rgba(0,0,0,0.25)', glow: false };
  }
  return { bg: `rgb(${Math.round(b * 0.3)},${Math.round(b * 0.3)},${Math.round(b * 0.35)})`, fg: S.color, soft: hexA(S.color, 0.3), glow: true };
}
function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}

// ---------- Sound (synthesized, no audio files needed) ----------
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(f0, f1, dur, type = 'sine', vol = 0.12, delay = 0) {
  if (!S.sound) return;
  const a = audio(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
const SFX = {
  squeak() { const f = rand(2400, 3400); tone(f, f * 1.35, 0.08, 'sine', 0.1); if (Math.random() < 0.5) tone(f * 1.1, f * 1.5, 0.07, 'sine', 0.08, 0.11); },
  chirp()  { for (let i = 0; i < 3; i++) tone(rand(4000, 5200), rand(5500, 6500), 0.04, 'sine', 0.06, i * 0.07); },
  bloop()  { tone(500, 180, 0.18, 'sine', 0.12); },
  zip()    { tone(900, 2400, 0.12, 'triangle', 0.04); },
  catch()  { tone(1800, 3600, 0.1, 'sine', 0.12); tone(2600, 1400, 0.14, 'sine', 0.1, 0.1); tone(3000, 4200, 0.08, 'sine', 0.09, 0.25); },
};

// ---------- Particles (the "poof" when prey is caught) ----------
let particles = [];
function poof(x, y) {
  for (let i = 0; i < 18; i++) {
    const a = rand(0, Math.PI * 2), s = rand(60, 260) * unit;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.9), t: 0, r: rand(3, 8) * unit });
  }
}

// ---------- Base prey ----------
let speedMul = 1; // lowered during the session cool-down
class Prey {
  constructor() {
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.angle = 0;
    this.t = rand(0, 100); this.fleeT = 0; this.fleeFrom = null;
    this.dead = false; this.respawn = 0; this.visible = true;
  }
  get r() { return 30 * unit * S.size; } // radius used to detect catches
  steer(tx, ty, maxSpeed, accel, dt) {
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1;
    const sp = maxSpeed * Math.min(1, d / (60 * unit));
    const k = Math.min(1, accel * dt);
    this.vx += (dx / d * sp - this.vx) * k;
    this.vy += (dy / d * sp - this.vy) * k;
    this.x += this.vx * dt; this.y += this.vy * dt;
    return d;
  }
  faceVelocity(dt, rate = 10) {
    if (Math.hypot(this.vx, this.vy) > 5 * unit) this.angle = lerpAngle(this.angle, Math.atan2(this.vy, this.vx), Math.min(1, rate * dt));
  }
  scare(x, y) { this.fleeT = 1.2; this.fleeFrom = { x, y }; }
  fleeTarget(dist = 350) {
    const dx = this.x - this.fleeFrom.x, dy = this.y - this.fleeFrom.y, d = Math.hypot(dx, dy) || 1;
    return { x: clamp(this.x + dx / d * dist * unit, area.x, area.x + area.w), y: clamp(this.y + dy / d * dist * unit, area.y, area.y + area.h) };
  }
  caught() {
    if (this.dead || !this.visible) return false;
    this.dead = true; this.respawn = rand(1.2, 2.5);
    poof(this.x, this.y); SFX.catch();
    return true;
  }
  tick(dt) {
    this.t += dt;
    if (this.fleeT > 0) this.fleeT -= dt;
    if (this.dead) {
      this.respawn -= dt;
      if (this.respawn <= 0) { this.dead = false; this.reset(); }
      return;
    }
    this.update(dt);
  }
  reset() {}
}

// ---------- Mouse ----------
class Mouse extends Prey {
  constructor() { super(); this.reset(); }
  reset() {
    const p = offEdge(60); this.x = p.x; this.y = p.y;
    this.state = 'run'; this.target = randIn(); this.timer = 0; this.visible = true;
    this.angle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    this.wiggle = rand(0, 10);
  }
  get r() { return 34 * unit * S.size; }
  update(dt) {
    const base = 330 * unit * S.speed * speedMul;
    if (this.fleeT > 0 && this.state !== 'hidden') {
      this.state = 'run'; this.target = S.hideEdges && Math.random() < 0.02 ? nearestEdgeOut(this.x, this.y, 80) : this.fleeTarget();
      this.steer(this.target.x, this.target.y, base * 2, 8, dt); this.faceVelocity(dt, 14); return;
    }
    switch (this.state) {
      case 'run': {
        // curve the path a little so it doesn't move in straight lines
        const off = Math.sin(this.t * 3 + this.wiggle) * 40 * unit;
        const d = this.steer(this.target.x + off, this.target.y - off, base * (this.dash ? 1.8 : 1), 5, dt);
        this.faceVelocity(dt, 9);
        if (d < 25 * unit) {
          if (this.hiding) { this.state = 'hidden'; this.visible = false; this.timer = rand(1.5, 5); this.hiding = false; break; }
          this.state = 'pause'; this.timer = rand(0.3, 2.2) / Math.sqrt(S.speed);
          if (Math.random() < 0.3) SFX.squeak();
        }
        break;
      }
      case 'pause':
        this.vx *= 0.8; this.vy *= 0.8;
        this.timer -= dt;
        if (Math.random() < dt * 3) this.angle += rand(-0.4, 0.4); // nervous twitch
        if (this.timer <= 0) this.nextTarget();
        break;
      case 'hidden':
        this.timer -= dt;
        if (this.timer <= 0) { const p = offEdge(60); this.x = p.x; this.y = p.y; this.visible = true; this.nextTarget(); }
        break;
    }
  }
  nextTarget() {
    this.state = 'run'; this.dash = Math.random() < 0.35;
    if (S.hideEdges && Math.random() < 0.15) { this.hiding = true; this.target = nearestEdgeOut(this.x, this.y, 80); }
    else if (Math.random() < 0.4) {
      // a short hop nearby
      const a = rand(0, Math.PI * 2), r = rand(80, 200) * unit;
      this.target = { x: clamp(this.x + Math.cos(a) * r, area.x + 20, area.x + area.w - 20), y: clamp(this.y + Math.sin(a) * r, area.y + 20, area.y + area.h - 20) };
    } else this.target = randIn();
  }
  draw(c) { if (this.visible) drawMouse(c, this.x, this.y, this.angle, S.size, this.t, Math.hypot(this.vx, this.vy)); }
}

function drawMouse(c, x, y, angle, size, t, speed) {
  const s = 30 * unit * size;
  c.save(); c.translate(x, y); c.rotate(angle);
  // tail
  const sw = Math.sin(t * (speed > 10 ? 14 : 4)) * 0.5;
  c.lineWidth = s * 0.12; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-s * 0.9, 0);
  c.bezierCurveTo(-s * 1.6, sw * s, -s * 2.0, -sw * s, -s * 2.6, sw * s * 0.6);
  c.stroke();
  // body
  c.beginPath(); c.ellipse(0, 0, s, s * 0.55, 0, 0, Math.PI * 2); c.fill();
  // head
  c.beginPath(); c.ellipse(s * 0.95, 0, s * 0.5, s * 0.38, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(s * 1.2, -s * 0.2); c.lineTo(s * 1.6, 0); c.lineTo(s * 1.2, s * 0.2); c.fill();
  // ears
  c.beginPath(); c.arc(s * 0.7, -s * 0.38, s * 0.24, 0, Math.PI * 2); c.arc(s * 0.7, s * 0.38, s * 0.24, 0, Math.PI * 2); c.fill();
  // feet move while running
  if (speed > 10) {
    const k = Math.sin(t * 30) * s * 0.25;
    c.beginPath(); c.arc(s * 0.4 + k, -s * 0.55, s * 0.12, 0, 7); c.arc(s * 0.4 - k, s * 0.55, s * 0.12, 0, 7);
    c.arc(-s * 0.5 - k, -s * 0.55, s * 0.12, 0, 7); c.arc(-s * 0.5 + k, s * 0.55, s * 0.12, 0, 7); c.fill();
  }
  c.restore();
}

// ---------- Laser dot ----------
class Laser extends Prey {
  constructor() { super(); this.reset(); }
  reset() { const p = randIn(); this.x = p.x; this.y = p.y; this.newPattern(); this.visible = true; }
  get r() { return 26 * unit * S.size; }
  newPattern() {
    this.pattern = pick(['dart', 'dart', 'circle', 'jitter', 'zigzag', 'stop', 'vanish']);
    this.timer = rand(0.8, 2.8);
    this.target = randIn(0.05);
    this.cx = this.x; this.cy = this.y; this.orbit = rand(40, 140) * unit; this.dir = Math.random() < 0.5 ? 1 : -1;
    if (this.pattern === 'dart' && Math.random() < 0.3) SFX.zip();
    if (this.pattern === 'vanish' && S.hideEdges) { this.visible = false; this.timer = rand(0.6, 2); }
  }
  update(dt) {
    const v = 600 * unit * S.speed * speedMul;
    this.timer -= dt;
    if (this.fleeT > 0 && this.visible) { const f = this.fleeTarget(450); this.steer(f.x, f.y, v * 2, 12, dt); return; }
    switch (this.pattern) {
      case 'dart': this.steer(this.target.x, this.target.y, v * 1.4, 9, dt); break;
      case 'circle': {
        const a = this.t * 4 * S.speed * this.dir;
        this.steer(this.cx + Math.cos(a) * this.orbit, this.cy + Math.sin(a) * this.orbit, v, 10, dt); break;
      }
      case 'jitter': this.steer(this.cx + rand(-15, 15) * unit, this.cy + rand(-15, 15) * unit, v * 0.5, 15, dt); break;
      case 'zigzag': {
        const k = Math.sign(Math.sin(this.t * 8)) * 60 * unit;
        this.steer(this.target.x + k, this.target.y - k, v, 10, dt); break;
      }
      case 'stop': this.vx = this.vy = 0; break;
      case 'vanish':
        if (this.timer <= 0) { const p = randIn(); this.x = p.x; this.y = p.y; this.visible = true; }
        break;
    }
    if (this.timer <= 0) this.newPattern();
  }
  draw(c, col) {
    if (!this.visible) return;
    const r = 9 * unit * S.size;
    if (col.glow) {
      const g = c.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 4);
      g.addColorStop(0, hexA(S.color, 0.8)); g.addColorStop(1, hexA(S.color, 0));
      c.fillStyle = g; c.beginPath(); c.arc(this.x, this.y, r * 4, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(this.x, this.y, r * 0.6, 0, 7); c.fill();
      c.fillStyle = col.fg;
    } else { c.beginPath(); c.arc(this.x, this.y, r * 1.3, 0, 7); c.fill(); }
  }
}

// ---------- Bugs and flies ----------
class Bug extends Prey {
  constructor() { super(); this.reset(); }
  reset() { const p = offEdge(30); this.x = p.x; this.y = p.y; this.heading = Math.atan2(area.y + area.h / 2 - p.y, area.x + area.w / 2 - p.x); this.landed = 0; this.visible = true; }
  get r() { return 22 * unit * S.size; }
  update(dt) {
    const v = 280 * unit * S.speed * speedMul;
    if (this.fleeT > 0) { this.landed = 0; const f = this.fleeTarget(300); this.heading = Math.atan2(f.y - this.y, f.x - this.x) + rand(-0.6, 0.6); }
    if (this.landed > 0) {
      this.landed -= dt; this.vx = this.vy = 0;
      if (Math.random() < dt * 2) this.angle += rand(-0.5, 0.5);
      return;
    }
    this.heading += rand(-1, 1) * 9 * dt + Math.sin(this.t * 7) * 3 * dt;
    // steer back toward the middle when near an edge
    const cx = area.x + area.w / 2, cy = area.y + area.h / 2;
    if (outside({ x: this.x, y: this.y }, -40)) this.heading = lerpAngle(this.heading, Math.atan2(cy - this.y, cx - this.x), 4 * dt);
    const sp = v * (this.fleeT > 0 ? 2.2 : 1) * (0.6 + 0.4 * Math.sin(this.t * 5));
    this.vx = Math.cos(this.heading) * sp; this.vy = Math.sin(this.heading) * sp;
    this.x += this.vx * dt; this.y += this.vy * dt; this.angle = this.heading;
    if (Math.random() < dt * 0.25) { this.landed = rand(0.5, 2.5); }
    if (Math.random() < dt * 0.15) SFX.chirp();
  }
  draw(c) {
    const s = 14 * unit * S.size;
    c.save(); c.translate(this.x, this.y); c.rotate(this.angle);
    const flap = this.landed > 0 ? 0.3 : Math.abs(Math.sin(this.t * 60));
    c.globalAlpha = 0.55;
    c.beginPath(); c.ellipse(-s * 0.2, -s * 0.7, s * 0.9, s * 0.45 * (0.4 + flap), -0.5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-s * 0.2, s * 0.7, s * 0.9, s * 0.45 * (0.4 + flap), 0.5, 0, 7); c.fill();
    c.globalAlpha = 1;
    c.beginPath(); c.ellipse(0, 0, s, s * 0.5, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(s * 0.9, 0, s * 0.4, 0, 7); c.fill();
    c.restore();
  }
}

// ---------- Feather wand ----------
class Feather extends Prey {
  constructor() { super(); this.reset(); }
  reset() {
    const p = offEdge(100); this.ax = p.x; this.ay = p.y; this.x = p.x; this.y = p.y;
    this.target = randIn(); this.timer = rand(1, 3); this.visible = true; this.len = rand(120, 200);
  }
  get r() { return 32 * unit * S.size; }
  update(dt) {
    const v = 450 * unit * S.speed * speedMul;
    this.timer -= dt;
    if (this.fleeT > 0) { this.target = this.fleeTarget(400); }
    else if (this.timer <= 0) {
      const r = Math.random();
      if (r < 0.15 && S.hideEdges) this.target = nearestEdgeOut(this.ax, this.ay, 200); // lift the wand away
      else if (r < 0.45) { // quick flick near the current spot
        const a = rand(0, 7); this.target = { x: this.ax + Math.cos(a) * 160 * unit, y: this.ay + Math.sin(a) * 160 * unit };
      } else this.target = randIn();
      this.timer = rand(0.6, 2.5);
    }
    // the hand moves smoothly
    const dx = this.target.x - this.ax, dy = this.target.y - this.ay, d = Math.hypot(dx, dy) || 1;
    const sp = Math.min(v * (this.fleeT > 0 ? 1.8 : 1), d * 4);
    this.ax += dx / d * sp * dt; this.ay += dy / d * sp * dt;
    // the feather follows on a springy string
    const fx = (this.ax - this.x) * 18 - this.vx * 3.2;
    const fy = (this.ay - this.y) * 18 - this.vy * 3.2;
    this.vx += fx * dt; this.vy += fy * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.faceVelocity(dt, 6);
  }
  draw(c, col) {
    const s = 40 * unit * S.size;
    c.save(); c.strokeStyle = col.fg; c.lineWidth = 2 * unit;
    c.beginPath(); c.moveTo(this.ax, this.ay);
    c.quadraticCurveTo((this.ax + this.x) / 2, (this.ay + this.y) / 2 + 40 * unit, this.x, this.y); c.stroke();
    c.translate(this.x, this.y); c.rotate(this.angle + Math.PI);
    const flutter = Math.sin(this.t * 20) * 0.15;
    c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(s * 0.6, -s * (0.45 + flutter), s * 1.6, 0);
    c.quadraticCurveTo(s * 0.6, s * (0.45 - flutter), 0, 0); c.fill();
    c.lineWidth = 1.5 * unit; c.strokeStyle = col.bg;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(s * i * 0.25, 0); c.lineTo(s * i * 0.25 + s * 0.15, -s * 0.25); c.moveTo(s * i * 0.25, 0); c.lineTo(s * i * 0.25 + s * 0.15, s * 0.25); c.stroke(); }
    c.restore();
  }
}

// ---------- Wiggly string or worm ----------
class Snake extends Prey {
  constructor() { super(); this.reset(); }
  reset() {
    const p = offEdge(60); this.x = p.x; this.y = p.y; this.target = randIn(); this.pause = 0; this.visible = true;
    this.pts = Array.from({ length: 22 }, () => ({ x: p.x, y: p.y }));
  }
  get r() { return 28 * unit * S.size; }
  update(dt) {
    const v = 260 * unit * S.speed * speedMul;
    if (this.fleeT > 0) { this.pause = 0; this.target = this.fleeTarget(); }
    if (this.pause > 0) { this.pause -= dt; this.vx *= 0.85; this.vy *= 0.85; }
    else {
      const perp = Math.atan2(this.target.y - this.y, this.target.x - this.x) + Math.PI / 2;
      const w = Math.sin(this.t * 6) * 90 * unit;
      const d = this.steer(this.target.x + Math.cos(perp) * w, this.target.y + Math.sin(perp) * w, v * (this.fleeT > 0 ? 2 : 1), 4, dt);
      if (d < 50 * unit) {
        if (Math.random() < 0.35) this.pause = rand(0.4, 1.8);
        this.target = S.hideEdges && Math.random() < 0.1 ? offEdge(200) : randIn();
      }
      if (outside(this, 300)) this.target = randIn();
    }
    // each segment trails the one in front of it
    const seg = 9 * unit * S.size;
    this.pts[0].x = this.x; this.pts[0].y = this.y;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d > seg) { b.x = a.x + dx / d * seg; b.y = a.y + dy / d * seg; }
    }
  }
  draw(c, col) {
    c.save(); c.strokeStyle = col.fg; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 1; i < this.pts.length; i++) {
      c.lineWidth = (12 - i * 0.4) * unit * S.size;
      c.beginPath(); c.moveTo(this.pts[i - 1].x, this.pts[i - 1].y); c.lineTo(this.pts[i].x, this.pts[i].y); c.stroke();
    }
    c.beginPath(); c.arc(this.x, this.y, 8 * unit * S.size, 0, 7); c.fill();
    c.restore();
  }
}

// ---------- Fish ----------
let ripples = [];
class Fish extends Prey {
  constructor() { super(); this.reset(); }
  reset() { const p = randIn(); this.x = p.x; this.y = p.y; this.heading = rand(0, 7); this.turn = 0; this.visible = true; this.burst = 0; }
  get r() { return 36 * unit * S.size; }
  update(dt) {
    let v = 140 * unit * S.speed * speedMul;
    if (this.fleeT > 0 && this.burst <= 0) {
      this.burst = 0.8; const f = this.fleeTarget(); this.heading = Math.atan2(f.y - this.y, f.x - this.x);
      ripples.push({ x: this.x, y: this.y, t: 0 }); SFX.bloop();
    }
    if (this.burst > 0) { this.burst -= dt; v *= 3.5; }
    if (Math.random() < dt * 0.6) this.turn = rand(-1.5, 1.5);
    if (Math.random() < dt * 0.12 && this.burst <= 0) { this.burst = 0.5; ripples.push({ x: this.x, y: this.y, t: 0 }); if (Math.random() < 0.5) SFX.bloop(); }
    this.heading += this.turn * dt;
    const cx = area.x + area.w / 2, cy = area.y + area.h / 2;
    if (outside(this, -60)) this.heading = lerpAngle(this.heading, Math.atan2(cy - this.y, cx - this.x), 2.5 * dt);
    this.vx = Math.cos(this.heading) * v; this.vy = Math.sin(this.heading) * v;
    this.x += this.vx * dt; this.y += this.vy * dt; this.angle = this.heading;
  }
  draw(c) {
    const s = 34 * unit * S.size, sw = Math.sin(this.t * (this.burst > 0 ? 22 : 8)) * 0.35;
    c.save(); c.translate(this.x, this.y); c.rotate(this.angle);
    c.beginPath(); c.ellipse(0, 0, s, s * 0.42, 0, 0, 7); c.fill();
    c.save(); c.translate(-s * 0.9, 0); c.rotate(sw);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-s * 0.7, -s * 0.45); c.lineTo(-s * 0.55, 0); c.lineTo(-s * 0.7, s * 0.45); c.closePath(); c.fill();
    c.restore();
    c.beginPath(); c.moveTo(-s * 0.1, -s * 0.35); c.lineTo(s * 0.3, -s * 0.7 - sw * s * 0.2); c.lineTo(s * 0.4, -s * 0.3); c.fill();
    c.restore();
  }
}

// ---------- Peekaboo holes ----------
let holes = [];
function makeHoles(n) {
  holes = [];
  let guard = 0;
  while (holes.length < n && guard++ < 500) {
    const p = randIn(0.12);
    if (holes.every(h => Math.hypot(h.x - p.x, h.y - p.y) > 180 * unit)) holes.push({ x: p.x, y: p.y, busy: false });
  }
}
class Peek extends Prey {
  constructor() { super(); this.reset(); }
  reset() { this.state = 'in'; this.timer = rand(0.5, 2.5); this.hole = null; this.visible = false; this.out = 0; }
  get r() { return 34 * unit * S.size; }
  freeHole(exclude) { const free = holes.filter(h => !h.busy && h !== exclude); return free.length ? pick(free) : null; }
  update(dt) {
    const v = 380 * unit * S.speed * speedMul;
    this.timer -= dt;
    switch (this.state) {
      case 'in':
        if (this.timer <= 0) {
          const h = this.freeHole(); if (!h) { this.timer = 0.5; break; }
          this.hole = h; h.busy = true; this.x = h.x; this.y = h.y; this.angle = rand(0, 7);
          this.state = 'peek'; this.timer = rand(1, 3.5) / Math.sqrt(S.speed); this.visible = true; this.out = 0;
          if (Math.random() < 0.4) SFX.squeak();
        }
        break;
      case 'peek':
        this.out = Math.min(1, this.out + dt * 4);
        if (Math.random() < dt * 2) this.angle += rand(-0.6, 0.6);
        if (this.fleeT > 0) this.timer = Math.min(this.timer, 0);
        if (this.timer <= 0) {
          if (Math.random() < 0.45 && this.fleeT <= 0) { // run across to another hole
            const h2 = this.freeHole(this.hole);
            if (h2) { this.hole.busy = false; this.hole = h2; h2.busy = true; this.state = 'dash'; break; }
          }
          this.state = 'sink';
        }
        break;
      case 'dash': {
        const d = this.steer(this.hole.x, this.hole.y, v, 8, dt); this.faceVelocity(dt, 12);
        if (d < 15 * unit) { this.state = 'sink'; this.vx = this.vy = 0; }
        break;
      }
      case 'sink':
        this.out -= dt * 5;
        if (this.out <= 0) { this.visible = false; if (this.hole) this.hole.busy = false; this.state = 'in'; this.timer = rand(0.6, 3); }
        break;
    }
  }
  caught() { if (this.hole) this.hole.busy = false; this.hole = null; return super.caught(); }
  draw(c) {
    if (!this.visible) return;
    if (this.state === 'dash') { drawMouse(c, this.x, this.y, this.angle, S.size, this.t, 100); return; }
    // only the head pokes out of the hole
    const s = 30 * unit * S.size * this.out;
    c.save(); c.translate(this.x, this.y); c.rotate(this.angle);
    c.beginPath(); c.ellipse(s * 0.3, 0, s * 0.55, s * 0.42, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(s * 0.6, -s * 0.2); c.lineTo(s * 1.05, 0); c.lineTo(s * 0.6, s * 0.2); c.fill();
    c.beginPath(); c.arc(0, -s * 0.42, s * 0.26, 0, 7); c.arc(0, s * 0.42, s * 0.26, 0, 7); c.fill();
    c.restore();
  }
}

// ---------- Manual (you drive) ----------
const pointer = { x: 0, y: 0, active: false };
class Manual extends Prey {
  constructor() { super(); this.x = area.x + area.w / 2; this.y = area.y + area.h / 2; }
  update(dt) {
    if (pointer.active) { this.vx = (pointer.x - this.x) * 12; this.vy = (pointer.y - this.y) * 12; this.x += this.vx * dt; this.y += this.vy * dt; }
  }
  caught() { return false; }
  draw(c, col) { Laser.prototype.draw.call(Object.assign(Object.create(Laser.prototype), { x: this.x, y: this.y, visible: true }), c, col); }
}

// ---------- World ----------
let prey = [];
let score = 0;
const MAKERS = { mouse: Mouse, laser: Laser, bugs: Bug, feather: Feather, snake: Snake, fish: Fish, peek: Peek };

function buildWorld() {
  prey = []; ripples = []; holes = [];
  const n = S.count;
  if (S.mode === 'manual') { prey.push(new Manual()); return; }
  if (S.mode === 'peek') { makeHoles(Math.max(4, n + 3)); for (let i = 0; i < n; i++) prey.push(new Peek()); return; }
  if (S.mode === 'mix') { const kinds = [Mouse, Bug, Laser, Fish, Snake, Feather]; for (let i = 0; i < Math.max(2, n); i++) prey.push(new (kinds[i % kinds.length])()); return; }
  // feathers and lasers get busy fast, so keep fewer of them
  const max = { feather: 3, laser: 4 }[S.mode] || 8;
  for (let i = 0; i < Math.min(n, max); i++) prey.push(new MAKERS[S.mode]());
}

// ---------- Session timer and auto-cycle ----------
let paused = false, running = false, sessionT = 0, cycleT = 0, ended = false;
function endSession() {
  ended = true; paused = true;
  prey.forEach(p => { if (p.visible && !p.dead) poof(p.x, p.y); });
  SFX.catch();
}

// ---------- Main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const col = colors();

  if (running && !paused) {
    sessionT += dt; cycleT += dt;
    const total = S.session * 60;
    speedMul = 1;
    if (S.session > 0) {
      const left = total - sessionT;
      if (left < 60) speedMul = 0.35 + 0.65 * Math.max(0, left / 60); // slow cool-down in the last minute
      if (left <= 0) endSession();
    }
    if (S.autoCycle && cycleT > 120 && S.mode !== 'manual') {
      cycleT = 0;
      const auto = MODES.filter(m => m.id !== 'manual' && m.id !== 'mix');
      const i = auto.findIndex(m => m.id === S.mode);
      setMode(auto[(i + 1) % auto.length].id, true);
    }
    prey.forEach(p => p.tick(dt));
    if (cam.on) camCheck();
  }
  particles.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.93; p.vy *= 0.93; });
  particles = particles.filter(p => p.t < p.life);
  ripples.forEach(r => r.t += dt); ripples = ripples.filter(r => r.t < 1.2);

  // drawing: everything outside the play area stays black so the projector puts no light there
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = col.bg; ctx.fillRect(area.x, area.y, area.w, area.h);
  ctx.save();
  ctx.beginPath(); ctx.rect(area.x, area.y, area.w, area.h); ctx.clip();
  ctx.fillStyle = col.fg; ctx.strokeStyle = col.fg;

  if (holes.length) {
    ctx.fillStyle = S.theme === 'shadow' ? 'rgba(0,0,0,0.55)' : hexA(S.color, 0.18);
    holes.forEach(h => { ctx.beginPath(); ctx.ellipse(h.x, h.y, 42 * unit * S.size, 26 * unit * S.size, 0, 0, 7); ctx.fill(); });
    ctx.fillStyle = col.fg;
  }
  ripples.forEach(r => {
    ctx.globalAlpha = 1 - r.t / 1.2; ctx.lineWidth = 2 * unit;
    ctx.beginPath(); ctx.arc(r.x, r.y, (20 + r.t * 120) * unit * S.size, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(r.x, r.y, (10 + r.t * 70) * unit * S.size, 0, 7); ctx.stroke();
  });
  ctx.globalAlpha = 1;
  if (col.glow) { ctx.shadowColor = S.color; ctx.shadowBlur = 18 * unit; }
  prey.forEach(p => { if (!p.dead) { ctx.fillStyle = col.fg; ctx.strokeStyle = col.fg; p.draw(ctx, col); } });
  ctx.shadowBlur = 0;
  ctx.fillStyle = col.fg;
  particles.forEach(p => { ctx.globalAlpha = 1 - p.t / p.life; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  if (cam.on && S.camDebug) drawMotion();
  ctx.restore();

  if (S.showBounds) { ctx.strokeStyle = '#ff3d7f'; ctx.lineWidth = 4; ctx.setLineDash([16, 10]); ctx.strokeRect(area.x + 2, area.y + 2, area.w - 4, area.h - 4); ctx.setLineDash([]); }
  if (ended) bigText(col, 'Good hunting! 🐾', 'Now give your cat a real toy or a treat so the hunt ends with a catch.  ·  Press Space to play again');
  else if (paused && running) bigText(col, 'Paused', 'Press Space to continue');

  requestAnimationFrame(frame);
}
function bigText(col, a, b) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = S.theme === 'shadow' ? '#111' : '#fff';
  ctx.font = `700 ${Math.round(48 * unit + 16)}px system-ui, sans-serif`;
  ctx.fillText(a, area.x + area.w / 2, area.y + area.h / 2);
  ctx.font = `${Math.round(18 * unit + 8)}px system-ui, sans-serif`;
  ctx.fillText(b, area.x + area.w / 2, area.y + area.h / 2 + 40 * unit + 16);
  ctx.restore();
}

function addCatch(p) {
  if (p.caught()) { score++; $('score').textContent = `Catches: ${score}`; toast(`Catch! (${score})`); }
}

// Tapping prey on a touchscreen counts as a catch. That handles a tablet on the floor, or a person standing in for the cat.
canvas.addEventListener('pointerdown', e => {
  audio();
  if (S.mode === 'manual') { pointer.active = true; pointer.x = e.clientX; pointer.y = e.clientY; return; }
  for (const p of prey) {
    if (!p.dead && p.visible && Math.hypot(p.x - e.clientX, p.y - e.clientY) < p.r * 1.6) { addCatch(p); break; }
  }
});
canvas.addEventListener('pointermove', e => { if (S.mode === 'manual') { pointer.active = true; pointer.x = e.clientX; pointer.y = e.clientY; } });

// ---------- Camera motion detection ----------
const cam = { on: false, stream: null, w: 64, h: 48, prev: null, motion: null, c: null, x: null, last: 0 };
async function toggleCam() {
  if (cam.on) {
    cam.stream.getTracks().forEach(t => t.stop()); cam.on = false; $('camBtn').textContent = 'Turn camera on'; return;
  }
  try {
    cam.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'environment' }, audio: false });
    const v = $('cam'); v.srcObject = cam.stream; await v.play();
    cam.c = document.createElement('canvas'); cam.c.width = cam.w; cam.c.height = cam.h;
    cam.x = cam.c.getContext('2d', { willReadFrequently: true });
    cam.prev = null; cam.motion = new Uint8Array(cam.w * cam.h); cam.on = true;
    $('camBtn').textContent = 'Turn camera off';
    toast('Camera on. Frame the projected area with it.');
  } catch (e) { toast('Camera unavailable: ' + e.message); }
}
function camCheck() {
  const now = performance.now();
  if (now - cam.last < 66) return; // about 15 checks per second is plenty
  cam.last = now;
  const v = $('cam'); if (v.readyState < 2) return;
  cam.x.drawImage(v, 0, 0, cam.w, cam.h);
  const d = cam.x.getImageData(0, 0, cam.w, cam.h).data;
  const lum = new Uint8Array(cam.w * cam.h);
  for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) | 0;
  if (!cam.prev) { cam.prev = lum; return; }
  const thr = 55 - S.camSens * 4.5;
  let total = 0;
  for (let i = 0; i < lum.length; i++) { const m = Math.abs(lum[i] - cam.prev[i]) > thr ? 1 : 0; cam.motion[i] = m; total += m; }
  cam.prev = lum;
  if (total > lum.length * 0.35) return; // the whole picture changed (lights or exposure), so ignore this frame

  for (const p of prey) {
    if (p.dead || !p.visible) continue;
    // where the prey sits in camera-grid coordinates (the camera is assumed to frame the play area)
    let gx = (p.x - area.x) / area.w * cam.w, gy = (p.y - area.y) / area.h * cam.h;
    if (S.camFlipX) gx = cam.w - gx; if (S.camFlipY) gy = cam.h - gy;
    const rIn = Math.max(1.5, p.r / area.w * cam.w), rOut = rIn * 3.5;
    let inner = 0, ring = 0, sx = 0, sy = 0;
    for (let y = Math.max(0, gy - rOut | 0); y < Math.min(cam.h, gy + rOut + 1); y++) {
      for (let x = Math.max(0, gx - rOut | 0); x < Math.min(cam.w, gx + rOut + 1); x++) {
        if (!cam.motion[y * cam.w + x]) continue;
        const dd = Math.hypot(x - gx, y - gy);
        if (dd <= rIn) inner++;
        else if (dd <= rOut) { ring++; sx += x; sy += y; }
      }
    }
    // the prey's own movement only lights up cells right around it, while a cat lights up a bigger blob
    if (ring >= 6 && inner >= rIn * rIn * 1.5) addCatch(p);
    else if (ring >= 4) {
      let mx = sx / ring, my = sy / ring;
      if (S.camFlipX) mx = cam.w - mx; if (S.camFlipY) my = cam.h - my;
      p.scare(area.x + mx / cam.w * area.w, area.y + my / cam.h * area.h);
    }
  }
}
function drawMotion() {
  const cw = area.w / cam.w, ch = area.h / cam.h;
  ctx.fillStyle = 'rgba(255,0,120,0.45)';
  for (let y = 0; y < cam.h; y++) for (let x = 0; x < cam.w; x++) {
    if (!cam.motion[y * cam.w + x]) continue;
    const sx = S.camFlipX ? cam.w - 1 - x : x, sy = S.camFlipY ? cam.h - 1 - y : y;
    ctx.fillRect(area.x + sx * cw, area.y + sy * ch, cw, ch);
  }
}

// ---------- UI ----------
function toast(msg, ms = 1800) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms); }

function setMode(id, announce) {
  S.mode = id; save(); $('mode').value = id; buildWorld(); cycleT = 0;
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
  if (announce) toast(MODES.find(m => m.id === id).name);
}

const grid = $('modeGrid');
MODES.forEach((m, i) => {
  const b = document.createElement('button'); b.className = 'mode'; b.dataset.id = m.id;
  b.innerHTML = `<span class="k">${i + 1}</span><b>${m.name}</b><span>${m.desc}</span>`;
  b.onclick = () => setMode(m.id);
  grid.appendChild(b);
  const o = document.createElement('option'); o.value = m.id; o.textContent = `${i + 1}. ${m.name}`; $('mode').appendChild(o);
});

const sliders = { speed: v => `${v}×`, count: v => v, size: v => `${v}×`, bg: v => `${Math.round(v * 100)}%`, session: v => v == 0 ? 'off' : `${v} min`,
  mt: v => `${v}%`, mb: v => `${v}%`, ml: v => `${v}%`, mr: v => `${v}%`, camSens: v => v };
const rebuildOn = new Set(['count']);
const areaOn = new Set(['mt', 'mb', 'ml', 'mr']);
function syncUI() {
  for (const k in sliders) { $(k).value = S[k]; $(k + 'Val').textContent = sliders[k](S[k]); }
  ['sound', 'autoCycle', 'hideEdges', 'showBounds', 'camFlipX', 'camFlipY', 'camDebug'].forEach(k => $(k).checked = S[k]);
  $('theme').value = S.theme; $('color').value = S.color; $('mode').value = S.mode;
  document.querySelectorAll('.mode').forEach(b => b.classList.toggle('sel', b.dataset.id === S.mode));
}
for (const k in sliders) {
  $(k).addEventListener('input', e => {
    S[k] = parseFloat(e.target.value); $(k + 'Val').textContent = sliders[k](S[k]); save();
    if (rebuildOn.has(k)) buildWorld();
    if (areaOn.has(k)) { computeArea(); S.showBounds = true; $('showBounds').checked = true; }
    if (k === 'session') { sessionT = 0; ended = false; }
  });
}
['sound', 'autoCycle', 'hideEdges', 'showBounds', 'camFlipX', 'camFlipY', 'camDebug'].forEach(k =>
  $(k).addEventListener('change', e => { S[k] = e.target.checked; save(); }));
$('theme').addEventListener('change', e => { S.theme = e.target.value; S.bg = S.theme === 'shadow' ? 0.85 : 0; syncUI(); save(); });
$('color').addEventListener('change', e => { S.color = e.target.value; save(); });
$('mode').addEventListener('change', e => setMode(e.target.value, true));
$('camBtn').onclick = toggleCam;
$('resetBtn').onclick = () => { S = Object.assign({}, DEFAULTS); save(); syncUI(); computeArea(); buildWorld(); };
$('pauseBtn').onclick = () => togglePause();
$('fsBtn').onclick = () => toggleFS();
$('gear').onclick = () => togglePanel();
$('closePanel').onclick = () => togglePanel(false);

function togglePanel(force) {
  const p = $('panel'); const show = force ?? p.classList.contains('hidden'); p.classList.toggle('hidden', !show);
  if (show) $('mode').focus(); else document.activeElement?.blur();
}
function togglePause() {
  if (ended) { ended = false; sessionT = 0; paused = false; buildWorld(); return; }
  paused = !paused; $('pauseBtn').textContent = paused ? 'Resume' : 'Pause';
}
function toggleFS() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

let wakeLock = null;
async function keepAwake() { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && running) keepAwake(); });

function start(fs) {
  audio(); running = true; paused = false; ended = false; sessionT = 0;
  $('intro').classList.add('hidden'); $('gear').classList.remove('hidden');
  document.body.classList.add('playing');
  if (fs) toggleFS();
  keepAwake(); buildWorld();
  document.activeElement?.blur();
  setTimeout(() => toast('Remote: ◀ ▶ game · ▲ ▼ speed · OK settings · Back menu', 5000), 600);
}
$('startBtn').onclick = () => start(true);
$('startWindowBtn').onclick = () => start(false);

// ---------- Keyboard and TV remote ----------
// A TV remote sends arrow keys, Enter (OK) and Back. Back usually leaves the page, so an extra
// history entry catches it instead.
function visible(el) { return el.offsetParent !== null && !el.disabled; }
function spatialNav(dir, els) {
  const cur = document.activeElement;
  if (!els.includes(cur)) { els[0]?.focus(); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestScore = Infinity;
  for (const el of els) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    const main = { left: -dx, right: dx, up: -dy, down: dy }[dir];
    if (main <= 4) continue;
    const side = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = main + side * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}
const DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const panelOpen = () => !$('panel').classList.contains('hidden');

function onBack() {
  if (panelOpen()) { togglePanel(false); return true; }
  if (running) { stopToMenu(); return true; }
  return false;
}
function stopToMenu() {
  running = false; paused = false; ended = false;
  $('intro').classList.remove('hidden'); $('gear').classList.add('hidden');
  document.body.classList.remove('playing');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  focusSelectedMode();
}
function focusSelectedMode() { (document.querySelector('.mode.sel') || $('startBtn')).focus(); }
history.pushState({ pounce: 1 }, '');
window.addEventListener('popstate', () => { if (onBack()) history.pushState({ pounce: 1 }, ''); });

window.addEventListener('keydown', e => {
  const key = e.key, k = key.toLowerCase(), dir = DIRS[key];
  const isOK = key === 'Enter' || key === 'Select' || e.keyCode === 23;
  if (key === 'Escape' || key === 'GoBack' || key === 'BrowserBack' || key === 'Backspace') {
    if (onBack()) e.preventDefault(); return;
  }
  if (key === 'MediaPlayPause' || key === 'MediaPlay' || key === 'MediaPause') { if (running) togglePause(); return; }

  // start menu: arrows move between tiles, OK on a tile starts that game
  if (!running) {
    if (dir) { e.preventDefault(); spatialNav(dir, [...document.querySelectorAll('#intro button, #intro summary')].filter(visible)); return; }
    if (isOK && document.activeElement?.classList.contains('mode')) { e.preventDefault(); setMode(document.activeElement.dataset.id); start(true); return; }
    if (isOK && !document.activeElement?.matches('button, summary')) { e.preventDefault(); start(true); }
    return;
  }

  // settings panel: up/down moves between controls, left/right changes the value
  if (panelOpen()) {
    const el = document.activeElement, inPanel = $('panel').contains(el);
    if (dir === 'up' || dir === 'down') { e.preventDefault(); spatialNav(dir, [...$('panel').querySelectorAll('select, input, button')].filter(visible)); return; }
    if ((dir === 'left' || dir === 'right') && inPanel) {
      if (el.tagName === 'SELECT') {
        e.preventDefault();
        el.selectedIndex = clamp(el.selectedIndex + (dir === 'right' ? 1 : -1), 0, el.options.length - 1);
        el.dispatchEvent(new Event('change'));
      } else if (el.type === 'checkbox') { e.preventDefault(); el.checked = dir === 'right'; el.dispatchEvent(new Event('change')); }
      else if (el.tagName === 'BUTTON') { e.preventDefault(); spatialNav(dir, [...$('panel').querySelectorAll('button')].filter(visible)); }
      return; // range sliders handle left/right on their own
    }
    if (isOK && inPanel && el.type === 'checkbox') { e.preventDefault(); el.checked = !el.checked; el.dispatchEvent(new Event('change')); return; }
    if (isOK && inPanel && el.tagName === 'SELECT') { e.preventDefault(); return; } // left/right changes it; skip the popup list
    if (k === 'h') togglePanel(false);
    return;
  }

  // playing: left/right switches game, up/down changes speed, OK opens settings
  if (dir === 'left' || dir === 'right') {
    e.preventDefault();
    const i = MODES.findIndex(m => m.id === S.mode);
    setMode(MODES[(i + (dir === 'right' ? 1 : MODES.length - 1)) % MODES.length].id, true);
  } else if (dir === 'up' || dir === 'down') {
    e.preventDefault();
    S.speed = Math.round(clamp(S.speed + (dir === 'up' ? 0.1 : -0.1), 0.3, 2.5) * 10) / 10;
    save(); syncUI(); toast(`Speed ${S.speed}×`);
  } else if (isOK) {
    e.preventDefault();
    if (paused) togglePause(); else togglePanel(true);
  }
  else if (k === 'h') togglePanel();
  else if (k === 'f') toggleFS();
  else if (k === ' ') { e.preventDefault(); togglePause(); }
  else if (/^[1-9]$/.test(k) && MODES[+k - 1]) setMode(MODES[+k - 1].id, true);
});

// hide the cursor and the gear button after 3 seconds without mouse movement
let idleT;
window.addEventListener('mousemove', () => {
  document.body.classList.remove('idle'); clearTimeout(idleT);
  idleT = setTimeout(() => document.body.classList.add('idle'), 3000);
});

resize(); syncUI(); buildWorld(); focusSelectedMode();
requestAnimationFrame(frame);
})();
