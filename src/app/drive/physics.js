// Metres, seconds and radians. The GLB faces +X, with left along -Z.
export const radius = 3.6;
const gauge = 0.17; // estimated track spacing used in the DeskBot simulator
const clearance = 0.135;
export const rocks = [
  [-0.83, 1.24, 0.20], [1.05, 0.44, 0.26], [-1.22, -0.55, 0.25],
  [0.16, -2.42, 0.24], [1.9, -1.6, 0.16], [-2.2, 1.2, 0.14],
  [2.65, 1.5, 0.2], [-2.5, -1.52, 0.18],
];
export const ramps = [
  { x: 0, z: 0.55, across: false },
  { x: -1.85, z: -0.9, across: false },
  { x: 1.52, z: -0.86, across: true },
];

export function hills(x, z) {
  return 0.08 * Math.sin(2 * x + z) + 0.065 * Math.cos(2.4 * z - x)
    + 0.034 * Math.sin(3.7 * x - 1.6 * z);
}

// A flat crest with sloped shoulders so the robot can cross from any direction.
export function rampHeight(x, z) {
  for (const ramp of ramps) {
    const dx = Math.abs(x - ramp.x), dz = Math.abs(z - ramp.z);
    const along = ramp.across ? dx : dz;
    const side = ramp.across ? dz : dx;
    if (along < 0.72 && side < 0.6) {
      return Math.min(0.145, (0.72 - along) * 0.25, (0.6 - side) * 0.5);
    }
  }
  return 0;
}

export const ground = (x, z) => hills(x, z) + rampHeight(x, z);

export function startPose() {
  return { x: 0, z: 2.28, yaw: Math.PI / 2, left: 0, right: 0 };
}

function constrain(bot) {
  const distance = Math.hypot(bot.x, bot.z);
  const limit = radius - clearance;
  if (distance > limit) {
    bot.x *= limit / distance;
    bot.z *= limit / distance;
  }
  for (const [x, z, size] of rocks) {
    const dx = bot.x - x, dz = bot.z - z;
    const d = Math.hypot(dx, dz);
    if (d < size + clearance) {
      // Resolve only the normal component, keeping tangential travel.
      bot.x = x + dx * (size + clearance) / d;
      bot.z = z + dz * (size + clearance) / d;
    }
  }
}

export function step(bot, throttle, turn, dt) {
  const slope = (ground(bot.x + 0.05 * Math.cos(bot.yaw), bot.z - 0.05 * Math.sin(bot.yaw))
    - ground(bot.x, bot.z)) / 0.05;
  const speed = 0.32 * (1 - Math.max(0, throttle * slope) * 0.65);
  const response = 1 - Math.exp(-dt * (throttle || turn ? 6 : 10));
  const scale = speed / (1 + Math.abs(turn) * 0.6 * Math.abs(throttle));
  bot.left += ((throttle - 0.6 * turn) * scale - bot.left) * response;
  bot.right += ((throttle + 0.6 * turn) * scale - bot.right) * response;
  const angle = (bot.right - bot.left) * dt / gauge;
  const distance = (bot.left + bot.right) * 0.5 * dt / Math.hypot(1, slope);
  bot.x += Math.cos(bot.yaw + angle / 2) * distance;
  bot.z -= Math.sin(bot.yaw + angle / 2) * distance;
  bot.yaw += angle;
  constrain(bot);
}
