// Level 3 · Phase 1 — Deep Vertical Mining Shaft

function createLevel3Phase1() {
  const shaftW = 1280;
  const shaftH = 2200;

  return {
    id: "lvl3-p1",
    levelNumber: 3,
    theme: "shaft",
    name: "Level 3 · Phase 1 — Deep Vertical Shaft",
    targetCobalt: 12,
    width: shaftW,
    height: shaftH,
    killY: shaftH + 120,

    // Solid shaft walls, top deck, intermediate rock ledges, crates, beams & abyss floor
    solids: [
      // Left & right massive vertical rock shaft walls
      { x: -60, y: 0, w: 140, h: shaftH + 100, surface: "stone", kind: "wall" },
      { x: shaftW - 80, y: 0, w: 140, h: shaftH + 100, surface: "stone", kind: "wall" },

      // Top shaft rim landing (Spawn / CP-3-01)
      { x: 80, y: 240, w: 460, h: 46, surface: "stone", kind: "ground" },
      // Right rim shelf
      { x: 760, y: 240, w: 440, h: 46, surface: "stone", kind: "ledge" },

      // Elevation Tier 2 (y = 540)
      { x: 80, y: 540, w: 310, h: 42, surface: "stone", kind: "ledge" },
      { x: 560, y: 610, w: 280, h: 42, surface: "stone", kind: "floating" },
      { x: 930, y: 560, w: 270, h: 42, surface: "stone", kind: "ledge" },
      // Crate obstacle on Tier 2
      { x: 240, y: 540 - 44, w: 48, h: 44, surface: "wood", kind: "crate" },

      // Elevation Tier 3 (y = 920 — CP-3-02 Mid-Shaft Landing)
      { x: 80, y: 920, w: 490, h: 48, surface: "stone", kind: "ground" },
      // Overhead low beam obstacle on Tier 3 (crouch or jump over)
      { x: 300, y: 920 - 116, w: 120, h: 70, surface: "stone", kind: "beam" },
      { x: 840, y: 960, w: 360, h: 44, surface: "stone", kind: "ledge" },

      // Elevation Tier 4 (y = 1320)
      { x: 220, y: 1280, w: 240, h: 38, surface: "stone", kind: "floating" },
      { x: 640, y: 1360, w: 290, h: 38, surface: "stone", kind: "floating" },
      { x: 980, y: 1480, w: 220, h: 42, surface: "stone", kind: "ledge" },

      // Elevation Tier 5 (y = 1690)
      { x: 80, y: 1680, w: 340, h: 44, surface: "stone", kind: "ledge" },
      { x: 540, y: 1740, w: 240, h: 40, surface: "stone", kind: "floating" },
      { x: 180, y: 1680 - 46, w: 50, h: 46, surface: "wood", kind: "crate" },

      // Staggered vertical climbing pillars for ascending/descending between elevations
      { x: 960, y: 740, w: 130, h: 28, surface: "stone", kind: "floating" },
      { x: 160, y: 1120, w: 140, h: 28, surface: "stone", kind: "floating" },
      { x: 980, y: 1780, w: 140, h: 28, surface: "stone", kind: "floating" },

      // Bottom Deep Abyss Floor (y = 2040 — CP-3-03)
      { x: 80, y: 2040, w: 1120, h: 200, surface: "stone", kind: "ground" },
    ],

    // One-way wooden scaffolding platforms arranged vertically in a zig-zag climb
    oneWayPlatforms: [
      { x: 545, y: 240, w: 210, h: 18, surface: "wood" },
      { x: 400, y: 390, w: 190, h: 18, surface: "wood" },
      { x: 740, y: 420, w: 170, h: 18, surface: "wood" },
      { x: 180, y: 465, w: 140, h: 16, surface: "wood" },
      { x: 350, y: 760, w: 190, h: 18, surface: "wood" },
      { x: 610, y: 920, w: 200, h: 18, surface: "wood" },
      { x: 460, y: 1120, w: 220, h: 18, surface: "wood" },
      { x: 820, y: 1180, w: 190, h: 18, surface: "wood" },
      { x: 410, y: 1520, w: 210, h: 18, surface: "wood" },
      { x: 760, y: 1580, w: 200, h: 18, surface: "wood" },
      { x: 380, y: 1890, w: 220, h: 18, surface: "wood" },
      { x: 780, y: 1890, w: 220, h: 18, surface: "wood" },
      { x: 130, y: 1860, w: 135, h: 16, surface: "wood" },
    ],

    // Vertical shaft mining lift elevator
    movingPlatforms: [
      {
        id: "l3-lift-1",
        x: 910,
        y: 1200,
        w: 110,
        h: 20,
        startX: 910,
        endX: 910,
        startY: 1020,
        endY: 1420,
        speed: 0.9,
        phase: 0,
        dx: 0,
        dy: 0,
        surface: "wood",
        axis: "y",
      },
      {
        id: "l3-lift-2",
        x: 560,
        y: 1890,
        w: 116,
        h: 20,
        startX: 560,
        endX: 560,
        startY: 1740,
        endY: 2010,
        speed: 1.05,
        phase: 1.2,
        dx: 0,
        dy: 0,
        surface: "wood",
        axis: "y",
      },
    ],

    gaps: [],

    // Three elevation checkpoints down the shaft
    checkpoints: [
      {
        id: "CP-3-01",
        label: "Shaft Rim",
        x: 210,
        y: 240,
        active: true,
        isStarting: true,
        pulse: 0,
        activationFlash: 1,
      },
      {
        id: "CP-3-02",
        label: "Mid-Shaft Landing",
        x: 190,
        y: 920,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
      {
        id: "CP-3-03",
        label: "Deep Abyss Base",
        x: 210,
        y: 2040,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
    ],

    // Cobalt-alloy hypsometer arrays that display elevation readings when activated with [E]
    hypsometerArrays: [
      { id: "HA-01", label: "HA-01", x: 380, y: 240, elevation: -12, activated: false },
      { id: "HA-02", label: "HA-02", x: 1050, y: 560, elevation: -48, activated: false },
      { id: "HA-03", label: "HA-03", x: 460, y: 920, elevation: -96, activated: false },
      { id: "HA-04", label: "HA-04", x: 690, y: 2040, elevation: -140, activated: false },
    ],

    // Underground crimson fault-crystal obstacles
    hazards: [
      { x: 640, y: 610 - 24, w: 92, h: 24, damage: 25, kind: "fault_crystals" },
      { x: 960, y: 960 - 24, w: 100, h: 24, damage: 25, kind: "fault_crystals" },
      { x: 710, y: 1360 - 24, w: 96, h: 24, damage: 25, kind: "fault_crystals" },
      { x: 580, y: 1740 - 24, w: 108, h: 24, damage: 25, kind: "fault_crystals" },
      { x: 540, y: 2040 - 26, w: 112, h: 26, damage: 25, kind: "fault_crystals" },
    ],

    // Collectible Cobalt Ores across the vertical elevation tiers
    cobaltOres: [
      { id: "l3-ore-1", x: 950, y: 200, baseY: 200, value: 1, collected: false, phase: 0.3 },
      { id: "l3-ore-2", x: 495, y: 350, baseY: 350, value: 1, collected: false, phase: 1.1 },
      { id: "l3-ore-3", x: 1050, y: 518, baseY: 518, value: 3, collected: false, phase: 1.9 },
      { id: "l3-ore-4", x: 445, y: 720, baseY: 720, value: 1, collected: false, phase: 2.5 },
      { id: "l3-ore-5", x: 570, y: 1080, baseY: 1080, value: 1, collected: false, phase: 0.8 },
      { id: "l3-ore-6", x: 340, y: 1240, baseY: 1240, value: 3, collected: false, phase: 1.6 },
      { id: "l3-ore-7", x: 860, y: 1540, baseY: 1540, value: 1, collected: false, phase: 2.2 },
      { id: "l3-ore-8", x: 310, y: 1640, baseY: 1640, value: 1, collected: false, phase: 3.0 },
      { id: "l3-ore-9", x: 890, y: 1850, baseY: 1850, value: 3, collected: false, phase: 3.8 },
    ],

    pickups: [
      { id: "l3-heal-1", x: 1040, y: 916, baseY: 916, heal: 35, collected: false, phase: 0.7 },
      { id: "l3-heal-2", x: 1090, y: 1436, baseY: 1436, heal: 35, collected: false, phase: 2.1 },
      { id: "l3-heal-3", x: 460, y: 1996, baseY: 1996, heal: 50, collected: false, phase: 1.4 },
    ],

    timberFrames: [
      { x: 120, w: 22 },
      { x: 1138, w: 22 },
    ],

    lanterns: [
      { x: 320, y: 40, cordLen: 80, phase: 0.2, radius: 220 },
      { x: 960, y: 40, cordLen: 80, phase: 1.4, radius: 220 },
      { x: 240, y: 582, cordLen: 70, phase: 2.2, radius: 210 },
      { x: 1020, y: 602, cordLen: 70, phase: 3.1, radius: 210 },
      { x: 280, y: 968, cordLen: 76, phase: 0.9, radius: 220 },
      { x: 980, y: 1004, cordLen: 76, phase: 1.7, radius: 220 },
      { x: 360, y: 1318, cordLen: 72, phase: 2.8, radius: 215 },
      { x: 880, y: 1720, cordLen: 72, phase: 3.9, radius: 220 },
      { x: 640, y: 1920, cordLen: 50, phase: 0.5, radius: 250 },
    ],

    cobaltClusters: [
      { x: 180, y: 240, scale: 0.9, angle: -0.1, onCeiling: false },
      { x: 1060, y: 240, scale: 1.0, angle: 0.14, onCeiling: false },
      { x: 460, y: 920, scale: 1.1, angle: -0.12, onCeiling: false },
      { x: 1080, y: 1480, scale: 1.15, angle: 0.15, onCeiling: false },
      { x: 840, y: 2040, scale: 1.35, angle: -0.1, onCeiling: false },
      { x: 1020, y: 2040, scale: 1.25, angle: 0.12, onCeiling: false },
    ],

    stalactites: [],

    railSegments: [
      { x1: 80, x2: 530, y: 240 },
      { x1: 80, x2: 560, y: 920 },
      { x1: 80, x2: 1190, y: 2040 },
    ],

    minecarts: [
      { x: 390, y: 240, loaded: true, angle: 0 },
      { x: 440, y: 920, loaded: false, angle: 0 },
      { x: 930, y: 2040, loaded: true, angle: 0 },
    ],

    signs: [
      { x: 290, y: 240, title: "LEVEL 3", sub: "DEEP SHAFT" },
      { x: 250, y: 920, title: "MID-SHAFT", sub: "CHECKPOINT 2" },
      { x: 310, y: 2040, title: "ABYSS BASE", sub: "CHECKPOINT 3" },
    ],

    phaseArches: [
      {
        x: 110,
        y: 240 - 178,
        w: 58,
        h: 178,
        label: "LVL 3 · P1",
        sub: "SHAFT DROP",
      },
    ],

    exitGate: {
      x: 1090,
      y: 2040 - 168,
      w: 58,
      h: 168,
      label: "LVL 3 · P2",
      sub: "SEALED",
    },

    spawn: {
      x: 210 - 15,
      y: 240 - 56,
    },
  };
}
