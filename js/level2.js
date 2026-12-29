// Level 2 · Phase 1 — The Barometric Chamber (Barometric Tubes & Interactive Mining Equipment)

function createLevel2Phase1() {
  const g = WORLD.GROUND_Y;
  const chamberW = 2400;

  return {
    id: "lvl2-p1",
    levelNumber: 2,
    theme: "chamber",
    name: "Level 2 · Barometric Chamber",
    targetCobalt: 10,
    calibrationChallenge: {
      timeLimit: 120,
      mistakesAllowed: 5,
    },
    width: chamberW,
    height: WORLD.HEIGHT,

    // Solid enclosed underground chamber floor, walls, ceiling & machine plinths
    solids: [
      { x: 0, y: g, w: chamberW, h: 260, surface: "steel", kind: "ground" },
      // Left airlock entry wall
      { x: -80, y: 0, w: 120, h: g + 40, surface: "steel", kind: "wall" },
      // Right bulkhead wall behind Phase 2 airlock
      { x: 2335, y: 0, w: 140, h: g + 40, surface: "steel", kind: "wall" },
      // Vaulted steel-reinforced ceiling
      { x: 0, y: 0, w: chamberW, h: 112, surface: "steel", kind: "ceiling" },
      // Stepped side equipment riser decks
      { x: 1140, y: g - 38, w: 120, h: 38, surface: "steel", kind: "ledge" },
    ],

    // Upper steel grating catwalks to inspect barometric tubes & reach elevated ores
    oneWayPlatforms: [
      { x: 420, y: g - 102, w: 185, h: 16, surface: "steel" },
      { x: 760, y: g - 102, w: 195, h: 16, surface: "steel" },
      { x: 1090, y: g - 148, w: 215, h: 16, surface: "steel" },
      { x: 1465, y: g - 102, w: 185, h: 16, surface: "steel" },
      { x: 1795, y: g - 102, w: 195, h: 16, surface: "steel" },
      { x: 2045, y: g - 156, w: 155, h: 16, surface: "steel" },
    ],

    movingPlatforms: [],
    gaps: [],
    hazards: [],

    // Starting checkpoint inside the pressurized airlock
    checkpoints: [
      {
        id: "CP-2-01",
        label: "Barometric Chamber",
        x: 245,
        y: g,
        active: true,
        isStarting: true,
        pulse: 0,
        activationFlash: 1,
      },
    ],

    // Multiple tall pressurized barometric fluid tubes connected to overhead manifolds
    barometricTubes: [
      {
        id: "BT-01",
        label: "BT-01",
        x: 525,
        topY: 112,
        bottomY: g,
        width: 46,
        pressure: 0.44,
        targetPressure: 0.44,
        minTarget: 0.45,
        maxTarget: 0.85,
        basePhase: 0.3,
        ventTimer: 0,
        activated: false,
      },
      {
        id: "BT-02",
        label: "BT-02",
        x: 895,
        topY: 112,
        bottomY: g,
        width: 52,
        pressure: 0.86,
        targetPressure: 0.86,
        minTarget: 0.45,
        maxTarget: 0.85,
        basePhase: 1.5,
        ventTimer: 0,
        activated: false,
      },
      {
        id: "BT-03",
        label: "BT-03",
        x: 1200,
        topY: 112,
        bottomY: g - 38,
        width: 58,
        pressure: 0.68,
        targetPressure: 0.68,
        minTarget: 0.45,
        maxTarget: 0.85,
        basePhase: 2.4,
        ventTimer: 0,
        activated: false,
      },
      {
        id: "BT-04",
        label: "BT-04",
        x: 1565,
        topY: 112,
        bottomY: g,
        width: 52,
        pressure: 0.91,
        targetPressure: 0.91,
        minTarget: 0.45,
        maxTarget: 0.85,
        basePhase: 3.7,
        ventTimer: 0,
        activated: false,
      },
      {
        id: "BT-05",
        label: "BT-05",
        x: 1925,
        topY: 112,
        bottomY: g,
        width: 46,
        pressure: 0.56,
        targetPressure: 0.56,
        minTarget: 0.45,
        maxTarget: 0.85,
        basePhase: 4.8,
        ventTimer: 0,
        activated: false,
      },
    ],

    // Interactive mining equipment operated with [E]
    equipment: [
      {
        id: "drill-1",
        type: "drill",
        label: "CORE DRILL RIG",
        prompt: "[E] RUN DRILL",
        x: 695,
        y: g,
        w: 76,
        h: 118,
        active: false,
        timer: 0,
        cooldown: 0,
        uses: 0,
        maxUses: 3,
        linkedTubes: ["BT-01", "BT-02"],
        oreReward: 1,
      },
      {
        id: "valve-1",
        type: "valve",
        label: "PRESSURE VALVE A",
        prompt: "[E] VENT STEAM",
        x: 1035,
        y: g,
        w: 58,
        h: 82,
        active: false,
        timer: 0,
        cooldown: 0,
        wheelAngle: 0,
        venting: false,
        linkedTubes: ["BT-02", "BT-03"],
      },
      {
        id: "crusher-1",
        type: "crusher",
        label: "ORE CRUSHER",
        prompt: "[E] CRUSH ORE",
        x: 1385,
        y: g,
        w: 84,
        h: 112,
        active: false,
        timer: 0,
        cooldown: 0,
        pistonOffset: 0,
        uses: 0,
        maxUses: 3,
        linkedTubes: ["BT-03", "BT-04"],
        oreReward: 1,
      },
      {
        id: "console-1",
        type: "console",
        label: "PRESSURE CONSOLE",
        prompt: "[E] EQUALIZE TUBES",
        x: 1715,
        y: g,
        w: 74,
        h: 78,
        active: false,
        timer: 0,
        cooldown: 0,
        equalized: false,
        linkedTubes: ["BT-01", "BT-02", "BT-03", "BT-04", "BT-05"],
        oreReward: 2,
      },
      {
        id: "valve-2",
        type: "valve",
        label: "PRESSURE VALVE B",
        prompt: "[E] TOGGLE VENT",
        x: 2070,
        y: g,
        w: 58,
        h: 82,
        active: false,
        timer: 0,
        cooldown: 0,
        wheelAngle: 0,
        venting: false,
        linkedTubes: ["BT-04", "BT-05"],
      },
    ],

    // Collectible Cobalt Ores around chamber catwalks (plus bonus ore generated by Drill, Crusher & Console!)
    cobaltOres: [
      { id: "l2-ore-1", x: 512, y: g - 140, baseY: g - 140, value: 1, collected: false, phase: 0.4 },
      { id: "l2-ore-2", x: 855, y: g - 140, baseY: g - 140, value: 1, collected: false, phase: 1.3 },
      { id: "l2-ore-3", x: 1198, y: g - 190, baseY: g - 190, value: 3, collected: false, phase: 2.2 },
      { id: "l2-ore-4", x: 1555, y: g - 140, baseY: g - 140, value: 1, collected: false, phase: 3.1 },
      { id: "l2-ore-5", x: 1892, y: g - 140, baseY: g - 140, value: 1, collected: false, phase: 0.9 },
      { id: "l2-ore-6", x: 2122, y: g - 196, baseY: g - 196, value: 3, collected: false, phase: 2.7 },
    ],

    pickups: [
      { id: "l2-heal-1", x: 1200, y: g - 78, baseY: g - 78, heal: 35, collected: false, phase: 1.1 },
    ],

    // Steel structural chamber ribs (reused in renderer)
    timberFrames: [
      { x: 145, w: 26, isSteel: true },
      { x: 405, w: 24, isSteel: true },
      { x: 750, w: 24, isSteel: true },
      { x: 1095, w: 24, isSteel: true },
      { x: 1440, w: 24, isSteel: true },
      { x: 1785, w: 24, isSteel: true },
      { x: 2130, w: 24, isSteel: true },
    ],

    lanterns: [
      { x: 245, y: 112, cordLen: 58, phase: 0.3, radius: 190 },
      { x: 615, y: 112, cordLen: 64, phase: 1.2, radius: 205 },
      { x: 1015, y: 112, cordLen: 62, phase: 2.5, radius: 210 },
      { x: 1385, y: 112, cordLen: 66, phase: 3.4, radius: 210 },
      { x: 1735, y: 112, cordLen: 60, phase: 4.1, radius: 205 },
      { x: 2085, y: 112, cordLen: 64, phase: 1.9, radius: 195 },
    ],

    cobaltClusters: [
      { x: 345, y: g, scale: 0.95, angle: -0.1, onCeiling: false },
      { x: 1645, y: 112, scale: 0.95, angle: 0.14, onCeiling: true },
      { x: 2225, y: g, scale: 1.15, angle: -0.15, onCeiling: false },
    ],

    stalactites: [],

    railSegments: [
      { x1: 60, x2: 2285, y: g },
    ],

    minecarts: [
      { x: 365, y: g, loaded: true, angle: 0 },
    ],

    signs: [
      { x: 120, y: g, title: "SECTOR 02", sub: "BAROMETRIC LAB" },
      { x: 1298, y: g, title: "PRESSURE ZONE", sub: "USE [E] ON RIGS" },
    ],

    phaseArches: [
      {
        x: 68,
        y: g - 178,
        w: 62,
        h: 178,
        label: "LVL 2 · P1",
        sub: "CHAMBER ENTRY",
      },
    ],

    // Sealed airlock for future Level 2 Phase 2
    exitGate: {
      x: 2278,
      y: g - 168,
      w: 58,
      h: 168,
      label: "LVL 2 · P2",
      sub: "SEALED",
    },

    spawn: {
      x: 245 - 15,
      y: g - 56,
    },
  };
}
