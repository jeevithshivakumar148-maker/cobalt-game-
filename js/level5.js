// Level 5 · Phase 1 — The Deepest Mining Chamber

function createLevel5Phase1() {
  const g = WORLD.GROUND_Y;
  const w = 2400;

  return {
    id: "lvl5-p1",
    levelNumber: 5,
    theme: "chamber",
    name: "Level 5 · Phase 1 — The Deepest Chamber",
    targetCobalt: 15,
    width: w,
    height: WORLD.HEIGHT,

    solids: [
      // Left entry deck
      { x: 0, y: g, w: 620, h: 260, surface: "steel", kind: "ground" },
      // Central advanced machinery island across Gap 1 (620..820)
      { x: 820, y: g, w: 620, h: 260, surface: "steel", kind: "ground" },
      // Raised central cobalt core dais
      { x: 1030, y: g - 52, w: 200, h: 52, surface: "steel", kind: "ledge" },
      // Low overhead rock beam obstacle before the core dais
      { x: 880, y: g - 118, w: 120, h: 72, surface: "stone", kind: "beam" },
      // Right extraction vault across Gap 2 (1440..1690)
      { x: 1690, y: g, w: 710, h: 260, surface: "steel", kind: "ground" },
      // Crate barricades
      { x: 460, y: g - 46, w: 48, h: 46, surface: "wood", kind: "crate" },
      { x: 1920, y: g - 46, w: 48, h: 46, surface: "wood", kind: "crate" },
      { x: 1974, y: g - 72, w: 50, h: 72, surface: "wood", kind: "crate" },
      // Chamber walls & ceiling
      { x: -80, y: 0, w: 120, h: g + 40, surface: "steel", kind: "wall" },
      { x: w - 60, y: 0, w: 140, h: g + 40, surface: "steel", kind: "wall" },
      { x: 0, y: 0, w, h: 112, surface: "steel", kind: "ceiling" },
    ],

    oneWayPlatforms: [
      { x: 300, y: g - 108, w: 160, h: 16, surface: "steel" },
      { x: 645, y: g - 92, w: 145, h: 16, surface: "steel" },
      { x: 1040, y: g - 156, w: 180, h: 16, surface: "steel" },
      { x: 1740, y: g - 118, w: 160, h: 16, surface: "steel" },
      { x: 2040, y: g - 148, w: 160, h: 16, surface: "steel" },
    ],

    movingPlatforms: [
      {
        id: "l5-lift-1",
        x: 1465,
        y: g - 42,
        w: 110,
        h: 18,
        startX: 1465,
        endX: 1580,
        startY: g - 42,
        endY: g - 132,
        speed: 1.05,
        phase: 0,
        dx: 0,
        dy: 0,
        surface: "steel",
        axis: "y",
      },
    ],

    gaps: [
      { x1: 620, x2: 820, label: "ABYSS A" },
      { x1: 1440, x2: 1690, label: "ABYSS B" },
    ],

    hazards: [
      { x: 340, y: g - 26, w: 96, h: 26, damage: 25, kind: "fault_crystals" },
      { x: 1260, y: g - 26, w: 112, h: 26, damage: 25, kind: "fault_crystals" },
      { x: 1800, y: g - 26, w: 104, h: 26, damage: 25, kind: "fault_crystals" },
    ],

    checkpoints: [
      {
        id: "CP-5-01",
        label: "Core Chamber",
        x: 180,
        y: g,
        active: true,
        isStarting: true,
        pulse: 0,
        activationFlash: 1,
      },
      {
        id: "CP-5-02",
        label: "Abyss Rig",
        x: 1730,
        y: g,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
    ],

    // Advanced mining machinery
    equipment: [
      {
        id: "l5-drill",
        type: "drill",
        label: "DEEP CORE DRILL",
        prompt: "[E] DRILL DEPOSIT",
        x: 1130,
        y: g - 52,
        w: 76,
        h: 118,
        active: false,
        timer: 0,
        cooldown: 0,
        uses: 0,
        maxUses: 4,
        linkedTubes: ["BT-5-01"],
        oreReward: 2,
      },
      {
        id: "l5-crusher",
        type: "crusher",
        label: "CORE CRUSHER",
        prompt: "[E] CRUSH DEPOSIT",
        x: 2110,
        y: g,
        w: 84,
        h: 112,
        active: false,
        timer: 0,
        cooldown: 0,
        pistonOffset: 0,
        uses: 0,
        maxUses: 3,
        linkedTubes: ["BT-5-02"],
        oreReward: 2,
      },
    ],

    barometricTubes: [
      {
        id: "BT-5-01",
        label: "CORE-1",
        x: 1060,
        topY: 112,
        bottomY: g - 52,
        width: 48,
        pressure: 0.66,
        targetPressure: 0.66,
        minTarget: 0.55,
        maxTarget: 0.78,
        basePhase: 0.5,
        ventTimer: 0,
        activated: false,
      },
      {
        id: "BT-5-02",
        label: "CORE-2",
        x: 2040,
        topY: 112,
        bottomY: g,
        width: 48,
        pressure: 0.72,
        targetPressure: 0.72,
        minTarget: 0.55,
        maxTarget: 0.78,
        basePhase: 2.1,
        ventTimer: 0,
        activated: false,
      },
    ],

    // Hypsometer arrays in the deepest chamber
    hypsometerArrays: [
      { id: "CORE-HA-1", label: "HA-CORE-1", x: 960, y: g, elevation: -185, activated: false },
      { id: "CORE-HA-2", label: "HA-CORE-2", x: 1860, y: g, elevation: -210, activated: false },
    ],

    // Dual output systems to reconnect with cobalt
    outputChutes: [
      {
        id: "l5-chute-a",
        label: "CORE REFINERY",
        short: "REFINERY",
        x: 320,
        y: g,
        color: "#3fa2ff",
        glow: "#8be0ff",
        deposited: 0,
        capacity: 5,
      },
      {
        id: "l5-chute-b",
        label: "CORE SMELTER",
        short: "SMELTER",
        x: 2220,
        y: g,
        color: "#f7b24b",
        glow: "#ffe09a",
        deposited: 0,
        capacity: 5,
      },
    ],

    // Rich Cobalt Deposits
    cobaltOres: [
      { id: "l5-ore-1", x: 380, y: g - 146, baseY: g - 146, value: 2, collected: false, phase: 0.4 },
      { id: "l5-ore-2", x: 718, y: g - 130, baseY: g - 130, value: 3, collected: false, phase: 1.2 },
      { id: "l5-ore-3", x: 1130, y: g - 196, baseY: g - 196, value: 3, collected: false, phase: 2.0 },
      { id: "l5-ore-4", x: 1820, y: g - 156, baseY: g - 156, value: 2, collected: false, phase: 2.8 },
      { id: "l5-ore-5", x: 2120, y: g - 186, baseY: g - 186, value: 3, collected: false, phase: 3.6 },
    ],

    pickups: [
      { id: "l5-heal-1", x: 940, y: g - 44, baseY: g - 44, heal: 40, collected: false, phase: 0.8 },
      { id: "l5-heal-2", x: 1998, y: g - 112, baseY: g - 112, heal: 50, collected: false, phase: 2.2 },
    ],

    timberFrames: [
      { x: 130, w: 24, isSteel: true },
      { x: 560, w: 24, isSteel: true },
      { x: 860, w: 24, isSteel: true },
      { x: 1390, w: 24, isSteel: true },
      { x: 1710, w: 24, isSteel: true },
      { x: 2210, w: 24, isSteel: true },
    ],

    lanterns: [
      { x: 260, y: 112, cordLen: 58, phase: 0.3, radius: 210 },
      { x: 720, y: 112, cordLen: 64, phase: 1.4, radius: 210 },
      { x: 1130, y: 112, cordLen: 54, phase: 2.3, radius: 230 },
      { x: 1560, y: 112, cordLen: 68, phase: 3.2, radius: 215 },
      { x: 2040, y: 112, cordLen: 58, phase: 4.1, radius: 220 },
    ],

    cobaltClusters: [
      { x: 240, y: g, scale: 1.15, angle: -0.1, onCeiling: false },
      { x: 1180, y: g - 52, scale: 1.35, angle: 0.12, onCeiling: false },
      { x: 1890, y: g, scale: 1.25, angle: -0.14, onCeiling: false },
    ],

    stalactites: [],
    railSegments: [
      { x1: 60, x2: 610, y: g },
      { x1: 830, x2: 1430, y: g },
      { x1: 1700, x2: 2320, y: g },
    ],
    minecarts: [
      { x: 520, y: g, loaded: true, angle: 0 },
      { x: 2230, y: g, loaded: true, angle: 0 },
    ],

    signs: [
      { x: 140, y: g, title: "SECTOR 05", sub: "DEEPEST CORE" },
      { x: 1380, y: g, title: "ABYSS B", sub: "LIFT CROSSING" },
    ],

    phaseArches: [
      {
        x: 68,
        y: g - 178,
        w: 62,
        h: 178,
        label: "LVL 5 · P1",
        sub: "CORE CHAMBER",
      },
    ],

    exitGate: {
      x: w - 122,
      y: g - 168,
      w: 58,
      h: 168,
      label: "CORE EXIT",
      sub: "EXTRACTION",
    },

    spawn: {
      x: 180 - 15,
      y: g - 56,
    },
  };
}
