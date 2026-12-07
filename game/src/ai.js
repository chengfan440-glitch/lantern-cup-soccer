// Lantern Cup Soccer — team AI.
// One file, one job: decide what every non-human player does each step.
// Roles shape the choice: the keeper guards the line, the carrier shapes a
// move (dribble, pass under pressure, shoot in range), the rest press, mark
// or offer a passing lane. All choices read the seeded rng, so a match with
// the same seed always plays the same way.

import { GOAL_MOUTH, PITCH, TEAMS } from './config.js';
import { clamp, dist, range } from './random.js';

const SHOOT_RANGE = 260;
const PRESS_RADIUS = 260;

export function computeIntents(match, humanIntent) {
  const intents = new Map();
  const ball = match.ball;
  const carrier = ball.owner;
  for (const p of match.players) {
    if (humanIntent && p === humanIntent.player) {
      intents.set(p, humanIntent.intent);
      continue;
    }
    intents.set(p, decide(match, p, carrier));
  }
  return intents;
}

function decide(match, p, carrier) {
  const ball = match.ball;
  const team = TEAMS[p.team];
  const myGoalX = team.attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  const theirGoalX = team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;

  if (p.role === 'GK') return keeperIntent(match, p, myGoalX, goalY);
  if (carrier === p) return carrierIntent(match, p, theirGoalX, goalY);

  if (!carrier) {
    // Loose ball: the closest outfield player of each team chases it.
    const chaser = closestTo(match, ball.x, ball.y, p.team, (q) => q.role !== 'GK');
    if (chaser === p) return chaseIntent(p, ball.x, ball.y, true);
    return holdIntent(match, p);
  }

  if (carrier.team === p.team) return supportIntent(match, p, carrier);
  return defendIntent(match, p, carrier);
}

function keeperIntent(match, p, myGoalX, goalY) {
  const ball = match.ball;
  const intent = { mx: 0, my: 0, sprint: false, action: null };
  // Stand on the line between the ball and the middle of the goal. Against
  // a fast ball the keeper reads where the ball was a moment ago (the
  // trail's older point): a real keeper reacts late, so a well-placed shot
  // to the corner beats the dive — but the keeper still reads the line in
  // full, not shrunk toward the middle, once the shot is away.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const fast = ballSpeed > 350;
  const lagIndex = fast ? 10 : 6;
  const trackY = ball.trail.length > lagIndex ? ball.trail[lagIndex].y : ball.y;
  const spread = fast ? 1 : 0.75;
  const guardX = myGoalX + (myGoalX < PITCH.x + PITCH.w / 2 ? 26 : -26);
  const guardY = goalY + clamp(trackY - goalY, -GOAL_MOUTH / 2 + 12, GOAL_MOUTH / 2 - 12) * spread;
  const dx = guardX - p.x;
  const dy = guardY - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 6) {
    intent.mx = dx / d;
    intent.my = dy / d;
    intent.sprint = Math.abs(ball.vx) > 300 && dist(p.x, p.y, ball.x, ball.y) < 220;
  }
  if (p.hasBall) {
    // A keeper never holds the ball: clear it upfield to a defender.
    const mate = bestPassTarget(match, p);
    if (mate && p.actCd <= 0) { intent.action = 'pass'; intent.target = mate; }
  }
  return intent;
}

function carrierIntent(match, p, theirGoalX, goalY) {
  const intent = { mx: 0, my: 0, sprint: false, action: null };
  const goalDist = dist(p.x, p.y, theirGoalX, goalY);
  const nearestFoe = closestTo(match, p.x, p.y, otherTeam(p.team), () => true);
  const pressure = nearestFoe ? dist(p.x, p.y, nearestFoe.x, nearestFoe.y) : 999;

  // Shoot when close enough and the lane is open; closer = more likely.
  // A defender glued to the carrier still allows a contested shot, just
  // a worse one — otherwise nobody ever shoots.
  if (p.actCd <= 0 && goalDist < SHOOT_RANGE) {
    const base = clamp(1 - goalDist / SHOOT_RANGE, 0.15, 0.85);
    const contested = pressure < 55 ? 0.45 : 1;
    if (match.rng() < base * 0.38 * contested) {
      intent.action = 'shoot';
      const spread = pressure < 55 ? GOAL_MOUTH / 2 - 30 : GOAL_MOUTH / 2 - 18;
      intent.aimY = goalY + range(match.rng, -spread, spread);
      return intent;
    }
  }
  // Pass when really pressed, or when a teammate is clearly better placed.
  if (p.actCd <= 0 && pressure < 45) {
    const mate = bestPassTarget(match, p);
    if (mate && match.rng() < 0.7) {
      intent.action = 'pass';
      intent.target = mate;
      return intent;
    }
  }
  // Otherwise dribble at the goal, bending around the nearest defender.
  const dx = theirGoalX - p.x;
  const dy = goalY - p.y + (p.homeY < 0.5 ? -30 : 30);
  const d = Math.hypot(dx, dy) || 1;
  intent.mx = dx / d;
  intent.my = dy / d;
  intent.sprint = goalDist > 160 && p.stamina > 30;
  return intent;
}

function supportIntent(match, p, carrier) {
  // Offer a lane: push upfield and wide of the carrier, staying onside-ish.
  const team = TEAMS[p.team];
  const dir = team.attackDir;
  const tx = clamp(carrier.x + dir * 150, PITCH.x + 60, PITCH.x + PITCH.w - 60);
  const ty = clamp(PITCH.y + p.homeY * PITCH.h + (p.slot % 2 === 0 ? -70 : 70), PITCH.y + 40, PITCH.y + PITCH.h - 40);
  return moveToward(p, tx, ty, false);
}

function defendIntent(match, p, carrier) {
  const d = dist(p.x, p.y, carrier.x, carrier.y);
  const pressers = match.players
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
  if (d < PRESS_RADIUS && pressers[0] === p) {
    return chaseIntent(p, carrier.x, carrier.y, true);
  }
  if (d < PRESS_RADIUS && pressers[1] === p) {
    // Second presser cuts the passing lane: stand between carrier and goal.
    const team = TEAMS[p.team];
    const gx = team.attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
    return moveToward(p, (carrier.x + gx) / 2, (carrier.y + PITCH.y + PITCH.h / 2) / 2, false);
  }
  return holdIntent(match, p);
}

function holdIntent(match, p) {
  // Drift back to the formation spot, keeping the shape.
  const tx = PITCH.x + p.homeX * PITCH.w;
  const ty = PITCH.y + p.homeY * PITCH.h;
  return moveToward(p, tx, ty, false);
}

function chaseIntent(p, x, y, sprint) {
  return moveToward(p, x, y, sprint && p.stamina > 20);
}

function moveToward(p, tx, ty, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 8) return { mx: 0, my: 0, sprint: false, action: null };
  return { mx: dx / d, my: dy / d, sprint, action: null };
}

export function bestPassTarget(match, passer) {
  const team = TEAMS[passer.team];
  let best = null;
  let bestScore = -Infinity;
  for (const q of match.players) {
    if (q.team !== passer.team || q === passer) continue;
    const d = dist(passer.x, passer.y, q.x, q.y);
    if (d < 40 || d > 520) continue;
    const nearestFoe = closestTo(match, q.x, q.y, otherTeam(q.team), () => true);
    const openness = nearestFoe ? dist(q.x, q.y, nearestFoe.x, nearestFoe.y) : 300;
    const forward = (q.x - passer.x) * team.attackDir;
    const score = openness * 1.2 + forward * 0.8 - d * 0.25;
    if (score > bestScore) { bestScore = score; best = q; }
  }
  return best;
}

function closestTo(match, x, y, teamKey, filter) {
  let best = null;
  let bestD = Infinity;
  for (const q of match.players) {
    if (q.team !== teamKey || !filter(q)) continue;
    const d = dist(q.x, q.y, x, y);
    if (d < bestD) { bestD = d; best = q; }
  }
  return best;
}

function otherTeam(teamKey) {
  return teamKey === 'home' ? 'away' : 'home';
}
