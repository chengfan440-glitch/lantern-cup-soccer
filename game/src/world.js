// Lantern Cup Soccer — match state.
// One file, one job: what a match IS (teams, players, ball, clock, phase)
// and how a match is set up. No drawing, no input, no physics here.

import {
  FORMATION, GOAL_MOUTH, MATCH_SECONDS, PITCH,
  SHIRT_NUMBERS, STAMINA_MAX, TEAMS,
} from './config.js';
import { clamp, mulberry32, range } from './random.js';

export const PHASES = {
  TITLE: 'title', // attract screen; any key or click starts
  COUNTDOWN: 'countdown', // 3-2-1 before kick-off
  PLAY: 'play',
  GOAL: 'goal', // celebration freeze after a goal
  FULLTIME: 'fulltime',
};

export function makePlayer(team, slot, index) {
  const spot = FORMATION[slot];
  return {
    team: team.key,
    slot,
    role: spot.role,
    number: SHIRT_NUMBERS[slot],
    // formation x is measured from the team's own goal; flip for away.
    homeX: team.attackDir === 1 ? spot.x : 1 - spot.x,
    homeY: spot.y,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: team.attackDir, // -1 left, +1 right
    stamina: STAMINA_MAX,
    sprinting: false,
    tackleTimer: 0,
    actCd: 0, // seconds before this player may pass or shoot again
    hasBall: false,
    celebrate: 0, // >0 while this player jumps after a goal
    walkPhase: 0, // leg-swing animation clock
  };
}

export function createMatch(seed) {
  const rng = mulberry32(seed);
  const match = {
    seed,
    rng,
    phase: PHASES.TITLE,
    phaseT: 0, // seconds spent in this phase
    clock: 0, // match seconds played
    score: { home: 0, away: 0 },
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, trail: [] },
    lastScorer: null,
    goalMessage: '',
    kickoffTeam: 'home',
    controlledIndex: 4, // the human drives the home forward at kick-off
    shotCount: { home: 0, away: 0 },
    passCount: { home: 0, away: 0 },
    events: [], // goal log: {clock, team, scorer}
    crowdExcite: 0, // 0..1, crowd noise level (rises near goals)
    particles: [], // confetti + grass kicks, drawn by render
    message: '', // centre-screen banner text, '' = none
    messageT: 0,
  };
  for (const teamKey of ['home', 'away']) {
    const team = TEAMS[teamKey];
    for (let slot = 0; slot < 5; slot++) {
      match.players.push(makePlayer(team, slot, match.players.length));
    }
  }
  resetPositions(match, match.kickoffTeam);
  return match;
}

export function placeOnPitch(match, player) {
  const px = PITCH.x + player.homeX * PITCH.w;
  const py = PITCH.y + player.homeY * PITCH.h;
  player.x = px;
  player.y = py;
  player.vx = 0;
  player.vy = 0;
  player.facing = TEAMS[player.team].attackDir;
  player.hasBall = false;
  player.tackleTimer = 0;
}

export function resetPositions(match, kickoffTeam) {
  for (const p of match.players) placeOnPitch(match, p);
  // The kick-off forward stands on the ball; everyone else holds formation.
  const fw = match.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  match.ball.x = PITCH.x + PITCH.w / 2;
  match.ball.y = PITCH.y + PITCH.h / 2;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.z = 0;
  match.ball.vz = 0;
  match.ball.owner = fw;
  match.ball.trail = [];
  if (fw) {
    fw.x = match.ball.x - TEAMS[kickoffTeam].attackDir * 24;
    fw.y = match.ball.y;
    fw.hasBall = true;
  }
  match.kickoffTeam = kickoffTeam;
}

export function setPhase(match, phase, message = '') {
  match.phase = phase;
  match.phaseT = 0;
  match.message = message;
  match.messageT = 0;
}

export function recordGoal(match, teamKey) {
  const scorer = match.ball.owner;
  match.score[teamKey] += 1;
  match.lastScorer = scorer
    ? { team: scorer.team, number: scorer.number, role: scorer.role }
    : null;
  match.events.push({
    clock: match.clock,
    team: teamKey,
    scorer: match.lastScorer ? `#${match.lastScorer.number}` : '',
  });
  match.goalMessage = `${TEAMS[teamKey].name} score!`;
  match.crowdExcite = 1;
  if (scorer) scorer.celebrate = 2.5;
  // The other team kicks off next.
  match.kickoffTeam = teamKey === 'home' ? 'away' : 'home';
}

export function ballInGoalMouth(y) {
  const cy = PITCH.y + PITCH.h / 2;
  return Math.abs(y - cy) < GOAL_MOUTH / 2;
}

export function goalLineX(teamKey) {
  return teamKey === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

export function clampToPitch(v, min, max) {
  return clamp(v, min, max);
}

export function randomKickoffJitter(match) {
  // Tiny deterministic variation so no two kick-offs look identical.
  for (const p of match.players) {
    if (p.role === 'MF' || p.role === 'FW') {
      p.y += range(match.rng, -14, 14);
    }
  }
}
