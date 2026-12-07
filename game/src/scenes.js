// Lantern Cup Soccer — staged scenes for screenshots.
// One file, one job: freeze a dramatic moment so a screenshot shows the
// game at its best. Each scene is deterministic (fixed seed, fixed clock,
// fixed score) and the simulation does not advance while one is staged.
// The game itself never depends on these; they only exist for the shots.

import { PITCH } from './config.js';
import { PHASES, setPhase } from './world.js';

export const SCENES = ['kickoff', 'attack', 'goal', 'fulltime'];

export function stageScene(match, name) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  match.crowdExcite = 0;
  match.particles = [];
  match.events = [];
  if (name === 'kickoff') {
    match.clock = 0;
    match.score = { home: 0, away: 0 };
    setPhase(match, PHASES.COUNTDOWN, '');
    match.phaseT = 2.1; // the "1" of the 3-2-1 is showing
    match.message = '';
    return;
  }
  if (name === 'attack') {
    match.clock = 67;
    match.score = { home: 1, away: 1 };
    match.events = [{ clock: 41, team: 'away', scorer: '#9' }, { clock: 58, team: 'home', scorer: '#8' }];
    setPhase(match, PHASES.PLAY, '');
    // The home forward has just struck it: the ball flies at the far goal.
    const fw = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    const gk = match.players.find((p) => p.team === 'away' && p.role === 'GK');
    const df = match.players.find((p) => p.team === 'away' && p.role === 'DF');
    fw.x = PITCH.x + PITCH.w - 330;
    fw.y = cy + 26;
    fw.hasBall = false;
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.w - 240;
    match.ball.y = cy - 8;
    match.ball.z = 14;
    match.ball.vx = 640;
    match.ball.vy = -30;
    match.ball.vz = 60;
    match.ball.trail = [];
    for (let i = 0; i < 12; i++) {
      match.ball.trail.push({ x: match.ball.x - i * 11, y: match.ball.y + i * 0.6 });
    }
    // The keeper dives across; a defender sprints back.
    gk.x = PITCH.x + PITCH.w - 52;
    gk.y = cy - 42;
    gk.vx = -140;
    gk.vy = 60;
    df.x = PITCH.x + PITCH.w - 190;
    df.y = cy + 60;
    df.sprinting = true;
    match.crowdExcite = 0.55;
    match.shotCount.home = 4;
    return;
  }
  if (name === 'goal') {
    match.clock = 83;
    match.score = { home: 2, away: 1 };
    match.events = [
      { clock: 41, team: 'away', scorer: '#9' },
      { clock: 58, team: 'home', scorer: '#8' },
      { clock: 83, team: 'home', scorer: '#9' },
    ];
    setPhase(match, PHASES.GOAL, 'GOAL!');
    match.goalMessage = 'Coral Kings score!';
    match.phaseT = 0.8;
    match.crowdExcite = 1;
    const scorer = match.players.find((p) => p.team === 'home' && p.role === 'FW');
    scorer.x = PITCH.x + PITCH.w - 120;
    scorer.y = cy - 30;
    scorer.celebrate = 2.2;
    match.ball.x = PITCH.x + PITCH.w + 12;
    match.ball.y = cy + 10;
    match.ball.owner = null;
    // Confetti over the goal mouth, mid-burst.
    for (let i = 0; i < 90; i++) {
      match.particles.push({
        kind: 'confetti',
        x: PITCH.x + PITCH.w - 40 + ((i * 37) % 160) - 80,
        y: cy - 60 + ((i * 53) % 180) - 90,
        vx: ((i * 29) % 120) - 60,
        vy: -40 - ((i * 17) % 80),
        life: 1.6,
        maxLife: 2.4,
        color: ['#ffd23e', '#ff5a4e', '#19b8c4', '#ffffff', '#ff9f1c'][i % 5],
        size: 3 + (i % 4),
        rot: (i % 7) * 0.9,
        vr: 2,
      });
    }
    return;
  }
  if (name === 'fulltime') {
    match.clock = 120;
    match.score = { home: 3, away: 2 };
    match.events = [
      { clock: 41, team: 'away', scorer: '#9' },
      { clock: 58, team: 'home', scorer: '#8' },
      { clock: 83, team: 'home', scorer: '#9' },
      { clock: 97, team: 'away', scorer: '#8' },
      { clock: 114, team: 'home', scorer: '#9' },
    ];
    setPhase(match, PHASES.FULLTIME, 'FULL TIME');
    match.crowdExcite = 0.7;
    match.ball.x = cx;
    match.ball.y = cy;
    match.ball.owner = null;
    return;
  }
}
