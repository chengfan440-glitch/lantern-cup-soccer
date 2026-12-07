// Lantern Cup Soccer — keyboard and mouse.
// One file, one job: turn keys and pointer into a player intent.
// WASD/arrows move, X or click passes toward the pointer, Space or click
// shoots toward the pointer, Shift sprints. The human always drives the
// home player nearest the ball; a pass switches control to the receiver.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    passPressed: false,
    shootPressed: false,
    anyKeyPressed: false,
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        if (!e.repeat) input.anyKeyPressed = true;
        input.keys.add(e.key.toLowerCase());
        if (e.key.toLowerCase() === 'x') input.passPressed = true;
        if (e.key === ' ') input.shootPressed = true;
      });
      window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      });
      canvas.addEventListener('mousedown', (e) => {
        input.mouse.down = true;
        const r = canvas.getBoundingClientRect();
        input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
        if (e.button === 0) input.passPressed = true;
        if (e.button === 2) input.shootPressed = true;
        input.anyKeyPressed = true;
      });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      window.addEventListener('mouseup', () => { input.mouse.down = false; });
      window.addEventListener('blur', () => input.keys.clear());
    },
  };
  return input;
}

export function humanIntent(match, input, controlled) {
  const k = input.keys;
  let mx = 0;
  let my = 0;
  if (k.has('a') || k.has('arrowleft')) mx -= 1;
  if (k.has('d') || k.has('arrowright')) mx += 1;
  if (k.has('w') || k.has('arrowup')) my -= 1;
  if (k.has('s') || k.has('arrowdown')) my += 1;
  const intent = {
    mx,
    my,
    sprint: k.has('shift'),
    action: null,
    target: null,
    aimY: null,
  };
  if (input.shootPressed || (input.mouse.down && controlled.hasBall)) {
    // Shoot toward the pointer (or toward goal when using Space).
    intent.action = 'shoot';
    intent.aimY = input.mouse.y;
  } else if (input.passPressed) {
    intent.action = 'pass';
    intent.target = bestReceiver(match, controlled, input.mouse.x, input.mouse.y);
  }
  input.passPressed = false;
  input.shootPressed = false;
  return intent;
}

function bestReceiver(match, passer, mx, my) {
  // The teammate nearest the pointer, so a click passes where you point.
  let best = null;
  let bestD = Infinity;
  for (const q of match.players) {
    if (q.team !== passer.team || q === passer) continue;
    const d = Math.hypot(q.x - mx, q.y - my);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

export function nearestHomeOutfield(match) {
  const ball = match.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== 'home' || p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
