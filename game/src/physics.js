// Lantern Cup Soccer — the simulation step.
// One file, one job: move players and the ball, resolve tackles, passes,
// shots and goals. Pure numbers in, pure numbers out — no DOM, no canvas,
// so the same code runs the browser game and the headless playtest.

import {
  BALL_FRICTION, BALL_MAX_SPEED, BALL_R, GOAL_DEPTH, GOAL_MOUTH,
  MATCH_SECONDS, PASS_SPEED, PITCH, PLAYER_R, POSSESS_RADIUS,
  SHOT_SPEED, SPRINT_SPEED, STAMINA_DRAIN, STAMINA_MAX, STAMINA_REGEN,
  STAMINA_SHOOT_MIN, TACKLE_RADIUS, TACKLE_TIME, TEAMS,
  WALK_SPEED, GK_SPEED,
} from './config.js';
import { clamp, dist, range } from './random.js';
import { ballInGoalMouth, recordGoal, resetPositions, setPhase, PHASES } from './world.js';

const GRAVITY = 520; // ball height falls back to the grass at this rate
const CROSSBAR_Z = 26; // a shot higher than this sails over the bar
const DRIBBLE_SLOW = 0.82; // carrying the ball costs a little pace

export function stepMatch(match, dt, intents) {
  if (match.phase !== PHASES.PLAY) return;
  match.clock += dt;
  match.phaseT += dt;
  match.crowdExcite = Math.max(0, match.crowdExcite - dt * 0.08);

  stepPlayers(match, dt, intents);
  stepBall(match, dt);
  checkGoal(match);

  if (match.clock >= MATCH_SECONDS) {
    match.clock = MATCH_SECONDS;
    setPhase(match, PHASES.FULLTIME, 'FULL TIME');
    match.ball.owner = null;
  }
}

function stepPlayers(match, dt, intents) {
  const ball = match.ball;
  for (const p of match.players) {
    const intent = intents.get(p) || { mx: 0, my: 0, sprint: false, action: null };
    const top = p.role === 'GK' ? GK_SPEED : intent.sprint && p.stamina > 1 ? SPRINT_SPEED : WALK_SPEED;
    const speed = p.hasBall ? top * DRIBBLE_SLOW : top;
    const len = Math.hypot(intent.mx, intent.my);
    if (len > 0.01) {
      p.vx = (intent.mx / len) * speed;
      p.vy = (intent.my / len) * speed;
      p.facing = intent.mx !== 0 ? Math.sign(intent.mx) : p.facing;
      p.walkPhase += dt * (intent.sprint ? 16 : 10);
    } else {
      p.vx *= 0.8;
      p.vy *= 0.8;
    }
    p.x = clamp(p.x + p.vx * dt, PITCH.x - GOAL_DEPTH, PITCH.x + PITCH.w + GOAL_DEPTH);
    p.y = clamp(p.y + p.vy * dt, PITCH.y + 4, PITCH.y + PITCH.h - 4);
    p.stamina = clamp(
      p.stamina + (intent.sprint && len > 0.01 ? -STAMINA_DRAIN : STAMINA_REGEN) * dt,
      0, STAMINA_MAX,
    );
    p.sprinting = intent.sprint && len > 0.01 && p.stamina > 1;
    if (p.celebrate > 0) p.celebrate -= dt;
    if (p.actCd > 0) p.actCd -= dt;
    if (p.hasBall && intent.action) doBallAction(match, p, intent);
  }
  separatePlayers(match);
  resolveTackles(match, dt);
}

function doBallAction(match, player, intent) {
  const ball = match.ball;
  const team = TEAMS[player.team];
  if (intent.action === 'pass') {
    const target = intent.target;
    if (target && target !== player) {
      const d = dist(player.x, player.y, target.x, target.y);
      const sp = Math.min(PASS_SPEED, 260 + d * 0.9);
      releaseBall(match, player, target.x, target.y, sp, 0);
      player.actCd = 0.6;
      match.passCount[player.team] += 1;
    }
  } else if (intent.action === 'shoot') {
    const goalX = team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
    // aimY is an absolute pitch y (the pointer, or a spot inside the mouth).
    const goalY = intent.aimY ?? PITCH.y + PITCH.h / 2 + range(match.rng, -40, 40);
    const power = player.stamina < STAMINA_SHOOT_MIN ? 0.75 : 1;
    releaseBall(match, player, goalX, goalY, SHOT_SPEED * power, 140);
    player.actCd = 0.6;
    match.shotCount[player.team] += 1;
  }
}

function releaseBall(match, player, tx, ty, speed, vz) {
  const ball = match.ball;
  const dx = tx - player.x;
  const dy = ty - player.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  player.hasBall = false;
  ball.x = player.x + (dx / len) * (PLAYER_R + BALL_R + 2);
  ball.y = player.y + (dy / len) * (PLAYER_R + BALL_R + 2);
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = vz;
}

function stepBall(match, dt) {
  const ball = match.ball;
  if (ball.owner) {
    const o = ball.owner;
    const dir = TEAMS[o.team].attackDir;
    ball.x = o.x + dir * 20;
    ball.y = o.y + (o.vy * 0.02);
    ball.vx = o.vx;
    ball.vy = o.vy;
    ball.z = 0;
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vz -= GRAVITY * dt;
    ball.z += ball.vz * dt;
    if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
    ball.vx *= BALL_FRICTION;
    ball.vy *= BALL_FRICTION;
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp > BALL_MAX_SPEED) {
      ball.vx = (ball.vx / sp) * BALL_MAX_SPEED;
      ball.vy = (ball.vy / sp) * BALL_MAX_SPEED;
    }
    bounceOffWalls(match);
    deflectOffPlayers(match);
    tryPossess(match);
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 14) ball.trail.shift();
}

function bounceOffWalls(match) {
  const ball = match.ball;
  // Touchlines (top/bottom): the ball stays in play, arcade style.
  if (ball.y < PITCH.y + BALL_R) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) { ball.y = PITCH.y + PITCH.h - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.7; }
  // Goal lines outside the mouth: bounce back off the boards.
  const inMouth = ballInGoalMouth(ball.y);
  if (ball.x < PITCH.x + BALL_R && !inMouth) { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.7; }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouth) { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.7; }
  // Inside the mouth but over the bar: the crossbar sends it back.
  if (inMouth && ball.z >= CROSSBAR_Z) {
    if (ball.x < PITCH.x) { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.5; }
    if (ball.x > PITCH.x + PITCH.w) { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.5; }
  }
}

function deflectOffPlayers(match) {
  // A fast ball that hits a player bounces off instead of passing through:
  // the keeper always parries, an outfield player half the time. This is
  // what makes the keeper a keeper and corner placement worth aiming for.
  const ball = match.ball;
  if (ball.z > 20) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 120) return;
  for (const p of match.players) {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d >= PLAYER_R + BALL_R || d < 0.01) continue;
    if (p.role !== 'GK' && match.rng() >= 0.5) continue;
    const nx = dx / d;
    const ny = dy / d;
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot >= 0) continue; // moving away already
    ball.vx = (ball.vx - 2 * dot * nx) * 0.55;
    ball.vy = (ball.vy - 2 * dot * ny) * 0.55;
    if (p.role === 'GK') {
      // A keeper's parry must go back out into play, never on into the net:
      // the ball is 26 units from the line, so a plain reflection still
      // crosses it. Force the x-velocity away from the keeper's own goal.
      const ownGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
      const outward = ownGoalX > PITCH.x + PITCH.w / 2 ? -1 : 1;
      ball.vx = outward * Math.max(Math.abs(ball.vx), 180);
      ball.vy += (match.rng() - 0.5) * 120;
    }
    ball.vz = Math.max(ball.vz, 60);
    ball.x = p.x + nx * (PLAYER_R + BALL_R + 1);
    ball.y = p.y + ny * (PLAYER_R + BALL_R + 1);
    return;
  }
}

function tryPossess(match) {
  const ball = match.ball;
  if (ball.z > 12) return; // a ball in the air cannot be trapped
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 520) return; // a rocket is not trapped either
  let best = null;
  let bestD = POSSESS_RADIUS + 8;
  for (const p of match.players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    ball.owner = best;
    best.hasBall = true;
    best.actCd = Math.max(best.actCd, 0.35); // a first touch takes a moment
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
  }
}

function separatePlayers(match) {
  const ps = match.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER_R * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

function resolveTackles(match, dt) {
  const ball = match.ball;
  if (!ball.owner) return;
  const owner = ball.owner;
  for (const p of match.players) {
    if (p.team === owner.team || p.role === 'GK') continue;
    if (dist(p.x, p.y, owner.x, owner.y) < TACKLE_RADIUS) {
      p.tackleTimer += dt;
      if (p.tackleTimer >= TACKLE_TIME) {
        p.tackleTimer = 0;
        // The ball pops loose in front of the tackler.
        const dir = TEAMS[p.team].attackDir;
        releaseBall(match, owner, owner.x + dir * 120, owner.y + range(match.rng, -60, 60), 260, 0);
        return;
      }
    } else {
      p.tackleTimer = 0;
    }
  }
}

function checkGoal(match) {
  const ball = match.ball;
  if (ball.owner || ball.z >= CROSSBAR_Z) return;
  const leftGoal = ball.x < PITCH.x - 4;
  const rightGoal = ball.x > PITCH.x + PITCH.w + 4;
  if (!leftGoal && !rightGoal) return;
  if (!ballInGoalMouth(ball.y)) return;
  const scoringTeam = rightGoal ? 'home' : 'away';
  recordGoal(match, scoringTeam);
  spawnConfetti(match, rightGoal ? PITCH.x + PITCH.w : PITCH.x, ball.y);
  setPhase(match, PHASES.GOAL, 'GOAL!');
  resetPositionsSoon(match);
}

function resetPositionsSoon(match) {
  // The celebration freezes play; the kick-off reset happens when the
  // phase timer ends (main.js), so this only clears the ball's owner now.
  match.ball.owner = null;
}

function spawnConfetti(match, x, y) {
  const colors = ['#ffd23e', '#ff5a4e', '#19b8c4', '#ffffff', '#ff9f1c'];
  for (let i = 0; i < 90; i++) {
    match.particles.push({
      kind: 'confetti',
      x: x + range(match.rng, -30, 30),
      y: y + range(match.rng, -40, 40),
      vx: range(match.rng, -90, 90),
      vy: range(match.rng, -160, -40),
      life: range(match.rng, 1.2, 2.4),
      maxLife: 2.4,
      color: colors[i % colors.length],
      size: range(match.rng, 3, 6),
      rot: range(match.rng, 0, Math.PI * 2),
      vr: range(match.rng, -6, 6),
    });
  }
}

export function stepParticles(match, dt) {
  for (const pt of match.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
    pt.rot += pt.vr * dt;
  }
  match.particles = match.particles.filter((pt) => pt.life > 0);
}
