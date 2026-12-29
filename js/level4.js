// Level 4 · Phase 1 — Final Mining Chamber (Two Competing Output Chutes)

function createLevel4Phase1() {
  const g = WORLD.GROUND_Y;
  const w = 1920;

  return {
    id: "lvl4-p1",
    levelNumber: 4,
    theme: "chamber",
    name: "Level 4 · Phase 1 — Final Mining Chamber",
    targetCobalt: 10,
    width: w,
    height: WORLD.HEIGHT,

    solids: [
      { x: 0, y: g, w, h: 260, surface: "steel", kind: "ground" },
      { x: -80, y: 0, w: 120, h: g + 40, surface: "steel", kind: "wall" },
      { x: w - 60, y: 0, w: 140, h: g + 40, surface: "steel", kind: "wall" },
      { x: 0, y: 0, w, h: 112, surface: "steel", kind: "ceiling" },
      // Central divider dais for ore supply
      { x: 860, y: g - 48, w: 200, h: 48, surface: "steel", kind: "ledge" },
    ],

    oneWayPlatforms: [
      { x: 340, y: g - 110, w: 165, h: 16, surface: "steel" },
      { x: 740, y: g - 128, w: 180, h: 16, surface: "steel" },
      { x: 1000, y: g - 128, w: 180, h: 16, surface: "steel" },
      { x: 1415, y: g - 110, w: 165, h: 16, surface: "steel" },
    ],

    movingPlatforms: [],
    gaps: [],
    hazards: [],

    checkpoints: [
      {
        id: "CP-4-01",
        label: "Final Chamber",
        x: 200,
        y: g,
        active: true,
        isStarting: true,
        pulse: 0,
        activationFlash: 1,
      },
    ],

    // Two competing industrial output chutes
    outputChutes: [
      {
        id: "chute-a",
        label: "CHUTE A · REFINERY",
        short: "REFINERY",
        x: 560,
        y: g,
        color: "#3fa2ff",
        glow: "#8be0ff",
        deposited: 0,
        capacity: 10,
      },
      {
        id: "chute-b",
        label: "CHUTE B · SMELTER",
        short: "SMELTER",
        x: 1360,
        y: g,
        color: "#f7b24b",
        glow: "#ffe09a",
        deposited: 0,
        capacity: 10,
      },
    ],

    // Interactive feeder equipment in the center to mine extra cobalt
    equipment: [
      {
        id: "l4-drill",
        type: "drill",
        label: "MAIN EXTRACTOR",
        prompt: "[E] EXTRACT ORE",
        x: 960,
        y: g - 48,
        w: 76,
        h: 118,
        active: false,
        timer: 0,
        cooldown: 0,
        uses: 0,
        maxUses: 6,
        linkedTubes: [],
        oreReward: 2,
      },
    ],

    cobaltOres: [
      { id: "l4-ore-1", x: 422, y: g - 148, baseY: g - 148, value: 1, collected: false, phase: 0.4 },
      { id: "l4-ore-2", x: 830, y: g - 166, baseY: g - 166, value: 2, collected: false, phase: 1.2 },
      { id: "l4-ore-3", x: 1090, y: g - 166, baseY: g - 166, value: 2, collected: false, phase: 2.1 },
      { id: "l4-ore-4", x: 1498, y: g - 148, baseY: g - 148, value: 1, collected: false, phase: 2.9 },
      { id: "l4-ore-5", x: 700, y: g - 34, baseY: g - 34, value: 1, collected: false, phase: 0.9 },
      { id: "l4-ore-6", x: 1220, y: g - 34, baseY: g - 34, value: 1, collected: false, phase: 1.8 },
    ],

    pickups: [
      { id: "l4-heal-1", x: 960, y: g - 196, baseY: g - 196, heal: 40, collected: false, phase: 0.6 },
    ],

    timberFrames: [
      { x: 140, w: 24, isSteel: true },
      { x: 720, w: 24, isSteel: true },
      { x: 1176, w: 24, isSteel: true },
      { x: 1740, w: 24, isSteel: true },
    ],

    lanterns: [
      { x: 300, y: 112, cordLen: 60, phase: 0.3, radius: 200 },
      { x: 560, y: 112, cordLen: 54, phase: 1.1, radius: 220 },
      { x: 960, y: 112, cordLen: 50, phase: 2.2, radius: 230 },
      { x: 1360, y: 112, cordLen: 54, phase: 3.1, radius: 220 },
      { x: 1640, y: 112, cordLen: 60, phase: 4.0, radius: 200 },
    ],

    cobaltClusters: [
      { x: 260, y: g, scale: 1.0, angle: -0.1, onCeiling: false },
      { x: 1680, y: g, scale: 1.0, angle: 0.12, onCeiling: false },
    ],

    stalactites: [],
    railSegments: [{ x1: 60, x2: w - 80, y: g }],
    minecarts: [
      { x: 420, y: g, loaded: true, angle: 0 },
      { x: 1510, y: g, loaded: true, angle: 0 },
    ],

    signs: [
      { x: 130, y: g, title: "SECTOR 04", sub: "FINAL CHAMBER" },
      { x: 960, y: g - 48, title: "SPLIT OUTPUT", sub: "CHUTE A vs B" },
    ],

    phaseArches: [
      {
        x: 68,
        y: g - 178,
        w: 62,
        h: 178,
        label: "LVL 4 · P1",
        sub: "FINAL CHAMBER",
      },
    ],

    exitGate: {
      x: w - 122,
      y: g - 168,
      w: 58,
      h: 168,
      label: "FINAL EXIT",
      sub: "EXTRACTION",
    },

    spawn: {
      x: 200 - 15,
      y: g - 56,
    },
  };
}
