// Lantern Cup Soccer — the game loop.
// One file, one job: own the frame. It wires input, AI, physics and render,
// runs the phases (title, countdown, play, goal, full time) on a fixed
// timestep, and stages frozen scenes for screenshots (?scene=kickoff|attack|
// goal|fulltime) or an AI-vs-AI demo (?demo=1).

import { CANVAS_H, CANVAS_W, GOAL_CELEBRATION, STEP } from './config.js';
import { computeIntents } from './ai.js';
import { createAudio } from './audio.js';
import { createInput, humanIntent, nearestHomeOutfield } from './input.js';
import { stepMatch, stepParticles } from './physics.js';
import { createRenderer } from './render.js';
import { SCENES, stageScene } from './scenes.js';
import { createMatch, resetPositions, setPhase, PHASES } from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261208);
const demo = params.get('demo') === '1';
const scene = params.get('scene');

const canvas = document.getElementById('pitch');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const renderer = createRenderer(canvas);
const input = createInput(canvas);
input.attach();
const audio = createAudio();

let match = createMatch(seed);
let controlled = match.players[4]; // home forward at kick-off
let prevOwner = match.ball.owner;
let prevPhase = match.phase;

// A staged scene freezes the simulation: the frame shows one moment.
if (scene && SCENES.includes(scene)) {
  stageScene(match, scene);
  match.frozen = true;
  const scorer = match.players.find((p) => p.team === 'home' && p.role === 'FW');
  controlled = scorer || match.players[4];
} else if (demo) {
  setPhase(match, PHASES.COUNTDOWN, '');
  match.phaseT = 2.9; // skip the wait: play starts almost at once
}

// Exposed for the playtest harness and the screenshot script.
window.__match = match;

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!match.frozen) {
    acc += dt;
    while (acc >= STEP) {
      tick(STEP);
      acc -= STEP;
    }
  }
  renderer.draw(match, { controlled });
  requestAnimationFrame(frame);
}

function tick(dt) {
  // Title: any key or click kicks off. Full time: R or click restarts.
  if (match.phase === PHASES.TITLE) {
    if (input.anyKeyPressed || input.mouse.down) {
      audio.unlock();
      setPhase(match, PHASES.COUNTDOWN, '');
      input.anyKeyPressed = false;
    }
    input.mouse.down = false;
    stepParticles(match, dt);
    return;
  }
  if (match.phase === PHASES.FULLTIME) {
    stepParticles(match, dt);
    match.phaseT += dt;
    if (input.keys.has('r') || input.mouse.down) {
      match = createMatch(seed + 1);
      window.__match = match;
      controlled = match.players[4];
      prevOwner = match.ball.owner;
      setPhase(match, PHASES.COUNTDOWN, '');
    }
    input.mouse.down = false;
    input.anyKeyPressed = false;
    return;
  }
  if (match.phase === PHASES.COUNTDOWN) {
    match.phaseT += dt;
    if (match.phaseT >= 3) setPhase(match, PHASES.PLAY, '');
    stepParticles(match, dt);
    return;
  }
  if (match.phase === PHASES.GOAL) {
    match.phaseT += dt;
    match.crowdExcite = Math.max(0, match.crowdExcite - dt * 0.1);
    stepParticles(match, dt);
    if (match.phaseT >= GOAL_CELEBRATION) {
      resetPositions(match, match.kickoffTeam);
      setPhase(match, PHASES.COUNTDOWN, '');
    }
    return;
  }

  // PLAY: the human drives one home player; the AI drives the other nine.
  // In demo mode the AI drives all ten.
  const human = demo ? null : controlled;
  let intents;
  if (human) {
    const intent = humanIntent(match, input, human);
    intents = computeIntents(match, { player: human, intent });
    if (intent.action === 'shoot' || intent.action === 'pass') audio.kick();
  } else {
    intents = computeIntents(match, null);
  }
  stepMatch(match, dt, intents);
  stepParticles(match, dt);

  // Control follows the ball when the home team has it.
  if (match.ball.owner && match.ball.owner.team === 'home' && match.ball.owner.role !== 'GK') {
    controlled = match.ball.owner;
  } else if (!match.ball.owner) {
    const near = nearestHomeOutfield(match);
    if (near) controlled = near;
  }
  if (input.keys.has('r')) {
    match = createMatch(seed + 1);
    window.__match = match;
    controlled = match.players[4];
    setPhase(match, PHASES.COUNTDOWN, '');
  }
  input.anyKeyPressed = false;

  // Phase-change sounds: the whistle and the crowd.
  if (match.phase !== prevPhase) {
    if (match.phase === PHASES.GOAL) {
      audio.cheer();
      audio.whistle(1);
    }
    if (match.phase === PHASES.FULLTIME) audio.whistle(3);
    prevPhase = match.phase;
  }
  if (prevOwner && !match.ball.owner) audio.kick();
  prevOwner = match.ball.owner;
}

requestAnimationFrame(frame);
