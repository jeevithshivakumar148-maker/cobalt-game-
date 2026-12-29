// Shared constants for Level 1 · Phase 1 (Cobalt Mine Entrance)

const WORLD = {
  WIDTH: 5260,
  HEIGHT: 720,
  GROUND_Y: 560,
  KILL_Y: 790,
  GRAVITY: 1540,
  MAX_FALL_SPEED: 880,
};

const PLAYER = {
  WIDTH: 30,
  HEIGHT: 56,
  CROUCH_HEIGHT: 36,
  WALK_SPEED: 255,
  SPRINT_SPEED: 375,
  GROUND_ACCEL: 2400,
  GROUND_DECEL: 2200,
  AIR_ACCEL: 1550,
  AIR_DECEL: 720,
  JUMP_VELOCITY: -640,
  JUMP_CUT_MULTIPLIER: 0.48,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.12,
  MAX_HP: 100,
  INVULN_DURATION: 0.95,
  KNOCKBACK_X: 255,
  KNOCKBACK_Y: -320,
  RESPAWN_DELAY: 1.15,
};

const CAMERA = {
  LOOK_AHEAD_X: 95,
  SMOOTH_X: 6.5,
  SMOOTH_Y: 5.5,
  VERTICAL_OFFSET: 18,
};

const PALETTE = {
  skyTop: "#131f33",
  skyMid: "#24344d",
  skyHorizon: "#4b4b63",
  rockDark: "#0b111b",
  rockMid: "#151f2e",
  rockLight: "#213047",
  rockRim: "#2f4668",
  timberDark: "#2b1c12",
  timberMid: "#4d3221",
  timberLight: "#6f492e",
  iron: "#2a333f",
  ironLight: "#536275",
  cobaltDeep: "#1457a8",
  cobalt: "#3fa2ff",
  cobaltBright: "#8be0ff",
  lanternWarm: "#ffb65c",
  lanternCore: "#fff0c4",
  hazardRed: "#ff4860",
  hazardCore: "#ff9dab",
  healGreen: "#3ee2a8",
  healCore: "#c6ffe8",
};
