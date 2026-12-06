/**
 * Level configurations for Crucible Autoclave (Survival | Easy).
 * Arena coordinates assume a 960x600 canvas with a 40px outer wall margin.
 */
export const CRUCIBLE_LEVELS = [
  {
    id: 1,
    name: 'Shift 01: Ignition Warm-Up',
    duration: 30,
    heatRate: 5.5,
    ventInterval: 3.2,
    ventRadius: 50,
    slagCount: 2,
    slagSpeed: 120,
    coolantInterval: 9.0,
    playerSpawn: { x: 480, y: 300 },
    pillars: [
      { x: 260, y: 240, width: 64, height: 120 },
      { x: 636, y: 240, width: 64, height: 120 },
    ],
    heatSinks: [
      { x: 425, y: 430, width: 110, height: 64 },
    ],
    valveSpots: [
      { x: 140, y: 130 },
      { x: 820, y: 130 },
      { x: 140, y: 470 },
      { x: 820, y: 470 },
    ],
    maxActiveValves: 1,
  },
  {
    id: 2,
    name: 'Shift 02: Pressurized Purge',
    duration: 40,
    heatRate: 7.4,
    ventInterval: 2.4,
    ventRadius: 54,
    slagCount: 3,
    slagSpeed: 145,
    coolantInterval: 8.5,
    playerSpawn: { x: 480, y: 300 },
    pillars: [
      { x: 220, y: 160, width: 64, height: 80 },
      { x: 676, y: 160, width: 64, height: 80 },
      { x: 220, y: 360, width: 64, height: 80 },
      { x: 676, y: 360, width: 64, height: 80 },
    ],
    heatSinks: [
      { x: 425, y: 115, width: 110, height: 58 },
      { x: 425, y: 427, width: 110, height: 58 },
    ],
    valveSpots: [
      { x: 125, y: 300 },
      { x: 835, y: 300 },
      { x: 480, y: 80 },
      { x: 480, y: 520 },
    ],
    maxActiveValves: 2,
  },
  {
    id: 3,
    name: 'Shift 03: Thermal Overdrive',
    duration: 50,
    heatRate: 9.0,
    ventInterval: 1.9,
    ventRadius: 56,
    slagCount: 4,
    slagSpeed: 165,
    coolantInterval: 8.0,
    playerSpawn: { x: 480, y: 300 },
    pillars: [
      { x: 270, y: 170, width: 70, height: 70 },
      { x: 620, y: 170, width: 70, height: 70 },
      { x: 270, y: 360, width: 70, height: 70 },
      { x: 620, y: 360, width: 70, height: 70 },
    ],
    heatSinks: [
      { x: 110, y: 265, width: 74, height: 70 },
      { x: 776, y: 265, width: 74, height: 70 },
    ],
    valveSpots: [
      { x: 130, y: 110 },
      { x: 830, y: 110 },
      { x: 130, y: 490 },
      { x: 830, y: 490 },
      { x: 480, y: 110 },
      { x: 480, y: 490 },
    ],
    maxActiveValves: 2,
  },
];
