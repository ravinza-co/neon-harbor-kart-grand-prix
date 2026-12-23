// Drawing the karts and the harbour props. Everything is chunky shapes with
// dark outlines so a kart reads at thumbnail size: big rear wheels, a spoiler,
// a helmet with a stripe, exhaust flames when the boost is lit.

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKart(ctx, x, y, width, kart, opts = {}) {
  const w = width;
  const h = width * 0.82;
  const lean = (kart.steer || 0) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  // ground shadow
  ctx.fillStyle = 'rgba(10,10,40,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.10, 0, 0, 6.29); ctx.fill();
  // exhaust flames first, behind the body
  if (opts.boosting) {
    for (const side of [-1, 1]) {
      const fx = side * w * 0.20;
      const flame = h * (0.62 + 0.16 * Math.sin((opts.time || 0) * 40 + side));
      const grad = ctx.createLinearGradient(0, -h * 0.16, 0, -h * 0.16 + flame);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.22, '#7df9ff'); grad.addColorStop(0.5, '#ff9f1c'); grad.addColorStop(1, 'rgba(255,45,120,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.085, -h * 0.16);
      ctx.lineTo(fx + w * 0.085, -h * 0.16);
      ctx.lineTo(fx, -h * 0.16 + flame);
      ctx.closePath(); ctx.fill();
    }
  }
  if (opts.boosting) {
    // side jet cones spilling past the rear wheels — visible at frame bottom
    for (const side of [-1, 1]) {
      const jg = ctx.createLinearGradient(side*w*0.28, -h*0.14, side*w*0.62, h*0.10);
      jg.addColorStop(0,'rgba(255,255,255,0.95)'); jg.addColorStop(0.35,'rgba(125,249,255,0.85)');
      jg.addColorStop(0.7,'rgba(255,159,28,0.75)'); jg.addColorStop(1,'rgba(255,45,120,0)');
      ctx.fillStyle=jg; ctx.beginPath();
      ctx.moveTo(side*w*0.24,-h*0.20); ctx.lineTo(side*w*0.66,h*0.06); ctx.lineTo(side*w*0.30,-h*0.02);
      ctx.closePath(); ctx.fill();
    }
    const glow=ctx.createRadialGradient(0,-h*0.05,4,0,-h*0.05,w*0.72);
    glow.addColorStop(0,'rgba(255,170,40,0.55)');glow.addColorStop(1,'rgba(255,80,40,0)');
    ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(0,-h*0.02,w*0.72,h*0.30,0,0,6.29);ctx.fill();
  }
  // rear wheels
  for (const side of [-1, 1]) {
    const wx = side * w * 0.40 - w * 0.11;
    ctx.fillStyle = '#14141f';
    rounded(ctx, wx, -h * 0.34, w * 0.22, h * 0.34, w * 0.06); ctx.fill();
    ctx.fillStyle = '#2c2c3e';
    rounded(ctx, wx + w * 0.035, -h * 0.30, w * 0.15, h * 0.26, w * 0.04); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(wx + w * 0.11, -h * 0.17, w * 0.045, 0, 6.29); ctx.fill();
  }
  // tyre tread stripes + exhaust pipes
  ctx.fillStyle='rgba(255,255,255,0.20)';
  for(const side of[-1,1])for(let i=0;i<3;i++)ctx.fillRect(side*w*0.40-w*0.085,-h*(0.30-i*0.09),w*0.17,h*0.028);
  ctx.fillStyle='#3a3a52';
  for(const side of[-1,1]){rounded(ctx,side*w*0.20-w*0.045,-h*0.20,w*0.09,h*0.10,w*0.03);ctx.fill();}
  ctx.fillStyle='#0c0c18';
  for(const side of[-1,1]){ctx.beginPath();ctx.ellipse(side*w*0.20,-h*0.115,w*0.032,h*0.022,0,0,6.29);ctx.fill();}
  // body shell with sunset shading: lit top, deep base
  const bodyGrad=ctx.createLinearGradient(0,-h*0.56,0,0);
  bodyGrad.addColorStop(0,kart.color);bodyGrad.addColorStop(0.55,kart.color);bodyGrad.addColorStop(1,'rgba(10,10,40,0.55)');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = 'rgba(12,12,32,0.85)';
  ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.10);
  ctx.lineTo(-w * 0.36, -h * 0.44);
  ctx.quadraticCurveTo(0, -h * 0.56, w * 0.36, -h * 0.44);
  ctx.lineTo(w * 0.42, -h * 0.10);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.42, -h * 0.10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // white racing stripe + number plate
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.moveTo(-w * 0.09, -h * 0.50); ctx.lineTo(w * 0.09, -h * 0.50);
  ctx.lineTo(w * 0.13, -h * 0.06); ctx.lineTo(-w * 0.13, -h * 0.06);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14142b';
  ctx.font = `900 ${Math.round(w * 0.17)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number ?? ''), 0, -h * 0.27);
  // side pods + glossy top highlight
  ctx.fillStyle='rgba(0,0,0,0.28)';
  for(const side of[-1,1]){rounded(ctx,side>0?w*0.24:-w*0.40,-h*0.34,w*0.16,h*0.20,w*0.05);ctx.fill();}
  ctx.fillStyle='rgba(255,255,255,0.38)';
  ctx.beginPath();ctx.ellipse(-w*0.20,-h*0.46,w*0.15,h*0.045,-0.18,0,6.29);ctx.fill();
  ctx.fillStyle='rgba(255,90,90,0.95)';
  for(const side of[-1,1]){rounded(ctx,side*w*0.30-w*0.045,-h*0.17,w*0.09,h*0.045,w*0.02);ctx.fill();}
  // seat + driver torso
  ctx.fillStyle = '#1d1d33';
  rounded(ctx, -w * 0.20, -h * 0.72, w * 0.40, h * 0.30, w * 0.08); ctx.fill();
  ctx.fillStyle = kart.color;
  rounded(ctx, -w * 0.155, -h * 0.78, w * 0.31, h * 0.34, w * 0.09); ctx.fill(); ctx.stroke();
  // arms to the wheel
  ctx.strokeStyle = kart.color;
  ctx.lineWidth = w * 0.075; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.14, -h * 0.70);
    ctx.lineTo(side * w * 0.24, -h * 0.52);
    ctx.stroke();
  }
  // helmet with stripe and visor shadow
  const hr = w * 0.145;
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(0, -h * 0.88, hr, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(12,12,32,0.85)'; ctx.lineWidth = Math.max(1.5, w * 0.012); ctx.stroke();
  ctx.fillStyle = kart.color;
  ctx.beginPath(); ctx.arc(0, -h * 0.88, hr, -1.95, -1.19); ctx.lineTo(0, -h * 0.88); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(-hr * 0.38, -h * 0.88 - hr * 0.42, hr * 0.30, hr * 0.16, -0.6, 0, 6.29); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.92)';
  ctx.fillRect(-w*0.035,-h*0.78,w*0.07,h*0.30);
  ctx.fillStyle='rgba(12,12,32,0.88)';
  ctx.beginPath();ctx.ellipse(0,-h*0.88+hr*0.34,hr*0.82,hr*0.30,0,0,Math.PI);ctx.fill();
  ctx.fillStyle='#ffe45e';ctx.font=`900 ${Math.round(w*0.055)}px system-ui,sans-serif`;
  ctx.fillText(String(opts.number??''),0,-h*0.88+hr*0.52);
  // spoiler on struts, above everything
  ctx.fillStyle = '#14142b';
  ctx.fillRect(-w * 0.30, -h * 0.62, w * 0.05, h * 0.20);
  ctx.fillRect(w * 0.25, -h * 0.62, w * 0.05, h * 0.20);
  ctx.fillStyle = kart.color;
  rounded(ctx, -w * 0.43, -h * 0.72, w * 0.86, h * 0.11, w * 0.04); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#14142b';
  for(const side of[-1,1]){rounded(ctx,side*w*0.43-(side>0?0:w*0.045),-h*0.80,w*0.045,h*0.20,w*0.02);ctx.fill();}
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `800 ${Math.round(w * 0.075)}px system-ui, sans-serif`;
  ctx.fillText(opts.spoilerText || 'NEON HARBOR', 0, -h * 0.665);
  // coconut shield bubble
  if (opts.shield) {
    ctx.strokeStyle = 'rgba(140,240,255,0.9)';
    ctx.fillStyle = 'rgba(140,240,255,0.16)';
    ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath(); ctx.arc(0, -h * 0.48, w * 0.58, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (opts.nameTag) {
    // Variant B: rival-memory name plate — big, colour-coded, mood + grudge pips
    const MOOD = { furious: '🔥 FURIOUS', annoyed: '😤 ANNOYED', wary: '👀 WARY', hunting: '🎯 HUNTING YOU', respect: '🤝 RESPECT', calm: '' };
    const moodLabel = MOOD[opts.mood] || '';
    const label = moodLabel ? `${opts.nameTag} · ${moodLabel}` : opts.nameTag;
    const fs = Math.min(27, Math.max(14, Math.round(width * 0.135)));
    ctx.save();
    ctx.font = `900 ${fs}px system-ui, sans-serif`;
    const tw = ctx.measureText(label).width + 30;
    const th = Math.min(42, Math.max(26, width * 0.21));
    const tx = Math.max(6, Math.min(1274 - tw, x - tw / 2)), ty = Math.max(192, y - h * 1.30);
    if (opts.grudge) { // pulsing target ring under a rival who remembers you
      ctx.strokeStyle = 'rgba(255,46,88,0.9)'; ctx.lineWidth = Math.max(3, width * 0.03);
      ctx.beginPath(); ctx.ellipse(x, y + h * 0.02, w * 0.62, h * 0.14, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,228,94,0.85)'; ctx.lineWidth = Math.max(2, width * 0.018);
      ctx.beginPath(); ctx.ellipse(x, y + h * 0.02, w * 0.72, h * 0.18, 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = opts.grudge ? 'rgba(90,8,36,0.94)' : 'rgba(10,12,38,0.9)';
    rounded(ctx, tx, ty, tw, th, 10); ctx.fill();
    ctx.strokeStyle = kart.color; ctx.lineWidth = Math.max(2.5, width * 0.028); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, tx + tw / 2, ty + th / 2 + 1);
    // grudge pips: one red dot per remembered bump/overtake
    const pips = Math.min(5, opts.grudge || 0);
    for (let i = 0; i < pips; i++) {
      ctx.fillStyle = '#ff2e58';
      ctx.beginPath(); ctx.arc(x - (pips - 1) * 11 + i * 22, ty + th + 12, 7, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    // pointer notch down to the helmet
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.moveTo(x - 9, ty + th); ctx.lineTo(x + 9, ty + th); ctx.lineTo(x, ty + th + (pips ? 24 : 13)); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawSpeechBubble(ctx, x, y, text) {
  // Variant B: revenge bubble, bigger and bolder so the grudge reads at thumbnail size
  ctx.save();
  ctx.font = '900 21px system-ui, sans-serif';
  const tw = ctx.measureText(text).width + 36;
  x = Math.max(tw / 2 + 8, Math.min(1272 - tw / 2, x));
  ctx.fillStyle = 'rgba(10,10,40,0.35)';
  rounded(ctx, x - tw / 2 + 4, y - 46, tw, 46, 14); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ff2e58'; ctx.lineWidth = 4;
  rounded(ctx, x - tw / 2, y - 50, tw, 46, 14); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 5); ctx.lineTo(x + 11, y - 5); ctx.lineTo(x, y + 15);
  ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#14142b';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - 27);
  ctx.restore();
}

const BILLBOARDS = ['NEON HARBOR GP', 'SAMBAL BOOST!', 'LAP 3 = GLORY', 'MIND THE KITES', 'SUNSET CUP'];

export function drawProp(ctx, kind, x, y, scale, seedIndex) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'palm') {
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 14 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(26 * s, -150 * s, 58 * s, -270 * s); ctx.stroke();
    ctx.strokeStyle = '#1f9d63'; ctx.lineWidth = 11 * s;
    for (let i = 0; i < 7; i++) {
      const a = -2.9 + i * 0.48;
      ctx.beginPath();
      ctx.moveTo(58 * s, -270 * s);
      ctx.quadraticCurveTo((58 + Math.cos(a) * 95) * s, (-270 + Math.sin(a) * 70 - 34) * s,
        (58 + Math.cos(a) * 165) * s, (-270 + Math.sin(a) * 105 + 42) * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(48 * s, -256 * s, 13 * s, 0, 6.29); ctx.arc(70 * s, -250 * s, 12 * s, 0, 6.29); ctx.fill();
  } else if (kind === 'lamp') {
    ctx.strokeStyle = '#23233d'; ctx.lineWidth = 8 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -240 * s); ctx.lineTo(-52 * s, -252 * s); ctx.stroke();
    const glow = ctx.createRadialGradient(-58 * s, -250 * s, 2, -58 * s, -250 * s, 52 * s);
    glow.addColorStop(0, 'rgba(255,240,180,0.95)'); glow.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-58 * s, -250 * s, 52 * s, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath(); ctx.arc(-58 * s, -250 * s, 11 * s, 0, 6.29); ctx.fill();
  } else if (kind === 'boat') {
    ctx.fillStyle = '#274156';
    ctx.beginPath();
    ctx.moveTo(-120 * s, 0); ctx.lineTo(120 * s, 0); ctx.lineTo(86 * s, 34 * s); ctx.lineTo(-86 * s, 34 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5d73'; ctx.fillRect(-120 * s, -12 * s, 240 * s, 12 * s);
    ctx.strokeStyle = '#3a2e2e'; ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -210 * s); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(6 * s, -205 * s); ctx.lineTo(6 * s, -16 * s); ctx.lineTo(96 * s, -16 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(-6 * s, -190 * s); ctx.lineTo(-6 * s, -16 * s); ctx.lineTo(-78 * s, -16 * s); ctx.closePath(); ctx.fill();
  } else if (kind === 'crane') {
    ctx.strokeStyle = '#1c2b4a'; ctx.lineWidth = 16 * s;
    ctx.beginPath();
    ctx.moveTo(-60 * s, 0); ctx.lineTo(-60 * s, -330 * s); ctx.lineTo(230 * s, -330 * s);
    ctx.moveTo(60 * s, 0); ctx.lineTo(60 * s, -330 * s);
    ctx.moveTo(-60 * s, -330 * s); ctx.lineTo(60 * s, -180 * s);
    ctx.moveTo(60 * s, -330 * s); ctx.lineTo(-60 * s, -180 * s);
    ctx.stroke();
    ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(190 * s, -330 * s); ctx.lineTo(190 * s, -210 * s); ctx.stroke();
    ctx.fillStyle = seedIndex % 2 ? '#ff8c42' : '#2ec4b6';
    ctx.fillRect(130 * s, -210 * s, 120 * s, 52 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 1; i < 5; i++) ctx.fillRect((130 + i * 24) * s, -210 * s, 4 * s, 52 * s);
  } else if (kind === 'stand') {
    ctx.fillStyle = '#2b2d5c';
    ctx.beginPath();
    ctx.moveTo(-210 * s, 0); ctx.lineTo(-170 * s, -190 * s); ctx.lineTo(170 * s, -190 * s); ctx.lineTo(210 * s, 0);
    ctx.closePath(); ctx.fill();
    const crowdColors = ['#ffd166', '#ff5d73', '#4cc9f0', '#ffffff', '#06d6a0', '#f4845f'];
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = crowdColors[(i * 7 + row * 3 + seedIndex) % crowdColors.length];
        const cx = (-150 + i * 20 + (row % 2) * 9) * s;
        const cy = (-160 + row * 32) * s;
        ctx.beginPath(); ctx.arc(cx, cy, 8.5 * s, 0, 6.29); ctx.fill();
      }
    }
    ctx.fillStyle = '#ffcf3f';
    ctx.fillRect(-185 * s, -228 * s, 370 * s, 34 * s);
    ctx.fillStyle = '#14142b';
    ctx.font = `900 ${Math.round(24 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('NEON HARBOR GP', 0, -210 * s);
  } else if (kind === 'balloon') {
    const colors = ['#ff5d73', '#ffd166', '#4cc9f0'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = colors[(i + seedIndex) % 3];
      ctx.beginPath();
      ctx.ellipse((i - 1) * 58 * s, (-330 - (i % 2) * 44) * s, 52 * s, 66 * s, 0, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse((i - 1) * 58 * s - 16 * s, (-356 - (i % 2) * 44) * s, 15 * s, 26 * s, -0.4, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,20,43,0.6)'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(0, -250 * s); ctx.lineTo(0, -120 * s); ctx.stroke();
    ctx.fillStyle = '#7a4a2b'; ctx.fillRect(-26 * s, -120 * s, 52 * s, 34 * s);
  } else if (kind === 'billboard') {
    ctx.fillStyle = '#23233d';
    ctx.fillRect(-8 * s, -150 * s, 16 * s, 150 * s);
    ctx.fillStyle = '#10102e';
    rounded(ctx, -150 * s, -262 * s, 300 * s, 112 * s, 14 * s); ctx.fill();
    ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = 5 * s; ctx.stroke();
    ctx.fillStyle = '#ffe45e';
    ctx.font = `900 ${Math.round(37 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(BILLBOARDS[seedIndex % BILLBOARDS.length], 0, -206 * s);
  }
  ctx.restore();
}

export function drawItemBox(ctx, x, y, size, spin, time) {
  const bob = Math.sin(time * 3 + spin) * size * 0.10;
  ctx.save();
  ctx.fillStyle='rgba(10,10,40,0.35)';
  ctx.beginPath();ctx.ellipse(x,y+size*0.72,size*0.42,size*0.12,0,0,6.29);ctx.fill();
  const glow=ctx.createRadialGradient(x,y+bob,2,x,y+bob,size*0.95);
  glow.addColorStop(0,'rgba(255,200,60,0.55)');glow.addColorStop(1,'rgba(255,160,40,0)');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y+bob,size*0.95,0,6.29);ctx.fill();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 2.2 + spin) * 0.16);
  const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffe45e'); grad.addColorStop(0.55, '#ff9f1c'); grad.addColorStop(1, '#ff2e88');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, size * 0.07);
  rounded(ctx, -size / 2, -size / 2, size, size, size * 0.18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(size * 0.72)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.restore();
}

export function drawKiteTrap(ctx, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y - size * (0.55 + 0.08 * Math.sin(time * 4)));
  ctx.rotate(Math.sin(time * 3) * 0.22);
  ctx.fillStyle = '#ff2e88';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.6); ctx.lineTo(size * 0.45, 0); ctx.lineTo(0, size * 0.6); ctx.lineTo(-size * 0.45, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.6); ctx.lineTo(size * 0.45, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.beginPath(); ctx.moveTo(0, size * 0.6); ctx.quadraticCurveTo(size * 0.3, size * 1.0, -size * 0.1, size * 1.35); ctx.stroke();
  ctx.restore();
}
