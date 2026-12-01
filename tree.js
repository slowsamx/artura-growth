const canvas = document.querySelector('#tree');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const branches = [];
const leaves = [];
const stars = [];
let seed = 19379;
let frame;
let startedAt;

function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}

function grow(x, y, length, angle, depth, width, time, roots = false) {
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;
  const bend = (random() - .5) * .52;
  const controlX = x + Math.cos(angle + bend) * length * .58;
  const controlY = y + Math.sin(angle + bend) * length * .58;
  const duration = .14 + depth * .028;
  branches.push({ x, y, endX, endY, controlX, controlY, width, time, duration, roots });
  if (depth === 0) {
    if (!roots) {
      for (let i = 0; i < 16; i++) {
        const theta = random() * Math.PI * 2;
        const radius = Math.sqrt(random()) * 23;
        leaves.push([endX + Math.cos(theta) * radius, endY + Math.sin(theta) * radius * .64,
          .35 + random() * 1.35, time + duration + random() * .32, random()]);
      }
    }
    return;
  }
  const next = time + duration * .88;
  const spread = depth > 4 ? .57 : .4;
  grow(endX, endY, length * (.67 + random() * .16), angle - spread - random() * .24, depth - 1, width * .65, next, roots);
  grow(endX, endY, length * (.66 + random() * .19), angle + spread + random() * .24, depth - 1, width * .63, next, roots);
  if (depth > 2 && random() > .12) {
    grow(endX, endY, length * .72, angle + (random() - .5) * .55, depth - 1, width * .60, next, roots);
  }
}

grow(452, 549, 142, -1.61, 6, 10, 0);
grow(450, 514, 134, -2.43, 5, 5.7, .14);
grow(453, 480, 141, -.53, 5, 5.4, .26);
grow(452, 549, 96, .17, 4, 4.5, .03, true);
grow(452, 549, 101, 2.89, 4, 4.5, .03, true);
grow(452, 549, 61, 1.85, 3, 3.7, .03, true);
for (let i = 0; i < 125; i++) {
  stars.push([75 + random() * 750, 32 + random() * 575, .25 + random() * .85, .12 + random() * .52]);
}

function render(time) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const pixelWidth = Math.max(1, Math.round(w * dpr));
  const pixelHeight = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const mobile = w <= 650;
  const scale = mobile ? Math.min(w / 670, .65) : Math.min(w / 1320 + .13, h / 645);
  const baseX = w * (mobile ? .54 : .73);
  const baseY = h * (mobile ? .91 : .89);
  ctx.translate(baseX - 452 * scale, baseY - 549 * scale);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(452, 552);
  ctx.scale(1, .21);
  const ground = ctx.createRadialGradient(0, 0, 0, 0, 0, 303);
  ground.addColorStop(0, '#7468ec5e');
  ground.addColorStop(.4, '#534dcb26');
  ground.addColorStop(1, '#534dcb00');
  ctx.fillStyle = ground;
  ctx.fillRect(-303, -303, 606, 606);
  ctx.restore();

  for (const [x, y, radius, alpha] of stars) {
    ctx.fillStyle = `rgba(174,183,255,${alpha * Math.min(time, 1)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  const wood = ctx.createLinearGradient(0, 590, 0, 110);
  wood.addColorStop(0, '#6753b9');
  wood.addColorStop(.47, '#a5b0ff');
  wood.addColorStop(1, '#d1e4ff');
  ctx.lineCap = 'round';
  for (const b of branches) {
    const p = Math.min(1, (time - b.time) / b.duration);
    if (p <= 0) continue;
    const midX = b.x + (b.controlX - b.x) * p;
    const midY = b.y + (b.controlY - b.y) * p;
    const tipX = midX + (b.controlX + (b.endX - b.controlX) * p - midX) * p;
    const tipY = midY + (b.controlY + (b.endY - b.controlY) * p - midY) * p;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    ctx.strokeStyle = b.roots ? '#8b83ee85' : '#8780ff38';
    ctx.lineWidth = b.width * 3.1;
    if (!b.roots && b.width > .4) ctx.stroke();
    ctx.strokeStyle = b.roots ? '#9d8aed77' : wood;
    ctx.lineWidth = b.width;
    ctx.stroke();
  }

  for (const [x, y, radius, delay, tint] of leaves) {
    const opacity = Math.min(1, (time - delay) * 3) * (.32 + tint * .56);
    if (opacity <= 0) continue;
    ctx.fillStyle = tint > .63 ? `rgba(172,226,255,${opacity})` : `rgba(160,148,255,${opacity})`;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.5, radius, tint * 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function animate(now) {
  startedAt ??= now;
  const time = Math.min(3.4, (now - startedAt) / 1000 + .12);
  render(time);
  if (time < 3.4) frame = requestAnimationFrame(animate);
}

function start() {
  cancelAnimationFrame(frame);
  startedAt = undefined;
  if (reducedMotion.matches) render(3.4);
  else frame = requestAnimationFrame(animate);
}

if (ctx) {
  start();
  reducedMotion.addEventListener('change', start);
  window.addEventListener('resize', () => {
    render(reducedMotion.matches ? 3.4 : Math.min(3.4, (performance.now() - (startedAt ?? performance.now())) / 1000 + .12));
  });
}
