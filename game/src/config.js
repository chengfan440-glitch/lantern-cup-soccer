// Lantern Cup Soccer — tuning constants.
// One file, one job: every number the sim and the renderer share lives here
// so a balance change never has to hunt through the code.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch sits inside the stands; the crowd and boards frame it.
export const PITCH = { x: 96, y: 96, w: 1088, h: 528 };
export const GOAL_MOUTH = 150; // goal opening, in world units
export const GOAL_DEPTH = 30;

export const MATCH_SECONDS = 120; // a full match lasts 2:00
export const STEP = 1 / 60; // fixed simulation step

export const BALL_R = 7;
export const PLAYER_R = 13;

export const WALK_SPEED = 175;
export const SPRINT_SPEED = 268;
export const GK_SPEED = 248;

export const BALL_FRICTION = 0.985; // per step, on grass
export const BALL_MAX_SPEED = 900;
export const PASS_SPEED = 430;
export const SHOT_SPEED = 640;
export const DRIBBLE_OFFSET = 20; // ball sits this far ahead of its carrier

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 26; // per second while sprinting
export const STAMINA_REGEN = 15; // per second while not sprinting
export const STAMINA_SHOOT_MIN = 25; // below this, shots lose power

export const TACKLE_RADIUS = 15;
export const TACKLE_TIME = 0.35; // seconds pressed before the ball pops loose
export const POSSESS_RADIUS = 17;

export const GOAL_CELEBRATION = 3.0; // seconds the GOAL banner stays up
export const KICKOFF_COUNTDOWN = 3; // 3-2-1 before play resumes

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Coral Kings',
    short: 'COR',
    kit: '#ff5a4e', // coral red shirts
    trim: '#ffffff',
    shorts: '#7a1f1a',
    attackDir: 1, // attacks the right-hand goal
  },
  away: {
    key: 'away',
    name: 'Storm Gulls',
    short: 'STO',
    kit: '#19b8c4', // storm teal shirts
    trim: '#062a2e',
    shorts: '#0b3b40',
    attackDir: -1, // attacks the left-hand goal
  },
};

// Shirt numbers and home/away formations (fractions of the pitch).
// Roles: GK, DF, DF, MF, FW. Home attacks right, away attacks left.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'MF', x: 0.48, y: 0.5 },
  { role: 'FW', x: 0.66, y: 0.5 },
];
export const SHIRT_NUMBERS = [1, 4, 5, 8, 9];
