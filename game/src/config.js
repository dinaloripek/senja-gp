// Senja GP tuning: every number the game balances on lives here.
export const VIEW_W = 960;
export const VIEW_H = 640;

export const LAPS = 3;
export const TRACK_HALF_WIDTH = 74;      // px from centreline to kerb
export const KERB_WIDTH = 10;

export const CAR = {
  accel: 240,          // px/s^2 at full throttle
  brake: 340,          // px/s^2 braking / reversing
  maxSpeed: 430,       // px/s on tarmac
  maxReverse: 90,
  drag: 0.55,          // 1/s velocity damping on tarmac
  offroadDrag: 2.6,    // 1/s in sand
  offroadMax: 150,     // px/s cap in sand
  steerRate: 2.9,      // rad/s at full lock, scaled by speed
  grip: 7.5,           // lateral velocity kill rate (1/s)
  driftGrip: 1.6,      // lateral kill rate while handbrake is held
  driftBoost: 1.35,    // steering multiplier while drifting
};

export const GHOST = {
  // The house ghost laps at a steady, beatable pace: a full lap in about
  // 41 seconds of clean driving. Its line is the track centreline with a
  // gentle racing-line offset, so it looks driven, not railed.
  lapSeconds: 41,
  lineOffset: 26,
};

export const COUNTDOWN_SECONDS = 3.2;
export const WRONG_WAY_SECONDS = 1.2;

export const COLOURS = {
  sea: '#2e6f8e',
  seaDeep: '#245a76',
  sand: '#e8cf9e',
  grass: '#7fa653',
  grassDark: '#6d9245',
  tarmac: '#4a4d55',
  tarmacEdge: '#f2ead8',
  kerbRed: '#c8433c',
  kerbWhite: '#f4efe2',
  sunset: '#f6b26b',
  ink: '#20242e',
};
