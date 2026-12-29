// Level 1 · Phase 1 & Phase 2 — The Cobalt Mine Entrance & Deep Gallery

function createLevel1Phase1() {
  const g = WORLD.GROUND_Y;

  return {
    id: "lvl1-p1-p4",
    name: "Level 1 · Phases 1–4 — Cobalt Mine",
    phase2StartX: 2400,
    phase3StartX: 4430,
    targetCobalt: 15,
    width: WORLD.WIDTH,
    height: WORLD.HEIGHT,

    // Solid terrain blocks (floor slabs, elevated rock ledges, floating stone slabs, crates, beams, ceiling & walls)
    solids: [
      // --- PHASE 1: MINE ENTRANCE ---
      // Main exterior + mine entrance floor up to the shallow maintenance pit
      { x: 0, y: g, w: 1210, h: 260, surface: "stone", kind: "ground" },
      // Floor across after the maintenance pit up to Phase 2 Gap A
      { x: 1365, y: g, w: 1305, h: 260, surface: "stone", kind: "ground" },

      // Left boundary cliff wall (above the portal entrance apron)
      { x: -80, y: 0, w: 110, h: g, surface: "stone", kind: "wall" },
      // Low rocky step just inside the tunnel for jump feel testing
      { x: 850, y: g - 48, w: 150, h: 48, surface: "stone", kind: "ledge" },
      // Timber supply crate stack on far side of Phase 1 pit
      { x: 1620, y: g - 56, w: 68, h: 56, surface: "wood", kind: "crate" },
      { x: 1692, y: g - 38, w: 48, h: 38, surface: "wood", kind: "crate" },

      // --- PHASE 2: DEEP GALLERY (PLATFORMS, GAPS & OBSTACLES) ---
      // Obstacle barricade crate right after CP-02 before Gap A
      { x: 2580, y: g - 42, w: 44, h: 42, surface: "wood", kind: "crate" },

      // Island platform between Gap A (2670..2820) and Gap B (3105..3530)
      { x: 2820, y: g, w: 285, h: 260, surface: "stone", kind: "ground" },
      // Low overhead rock beam (crouch under with S/Down OR jump over via wooden step)
      { x: 2900, y: g - 118, w: 130, h: 72, surface: "stone", kind: "beam" },

      // Floating stone platforms across Gap B (Twin Chasm: 3105..3530)
      { x: 3180, y: g - 52, w: 110, h: 32, surface: "stone", kind: "floating" },
      { x: 3355, y: g - 104, w: 115, h: 32, surface: "stone", kind: "floating" },

      // Mid-gallery deck between Gap B (3105..3530) and Gap C (3845..4235)
      { x: 3530, y: g, w: 315, h: 260, surface: "stone", kind: "ground" },
      // Stepped timber crate obstacle trio with fault crystals between crates 1 & 2
      { x: 3600, y: g - 38, w: 46, h: 38, surface: "wood", kind: "crate" },
      { x: 3688, y: g - 68, w: 50, h: 68, surface: "wood", kind: "crate" },
      { x: 3778, y: g - 38, w: 46, h: 38, surface: "wood", kind: "crate" },

      // Finish deck of Phase 2 extending into Phase 3 Cobalt Vein Vault
      { x: 4235, y: g, w: 1030, h: 260, surface: "stone", kind: "ground" },
      // Raised obsidian ore dais inside Phase 3 Cobalt Vault
      { x: 4800, y: g - 52, w: 220, h: 52, surface: "stone", kind: "ledge" },
      // Right boundary rock & end-of-level bulkhead frame
      { x: 5180, y: 0, w: 160, h: g + 40, surface: "stone", kind: "wall" },

      // Continuous rock ceiling once inside the mine (portal mouth is open on the left x < 340)
      { x: 350, y: 0, w: 4920, h: 124, surface: "stone", kind: "ceiling" },
      // Sloped-look stepped stone arch right over the entrance mouth
      { x: 290, y: 0, w: 90, h: 166, surface: "stone", kind: "ceiling" },
      { x: 240, y: 0, w: 72, h: 118, surface: "stone", kind: "ceiling" },
      { x: 195, y: 0, w: 58, h: 80, surface: "stone", kind: "ceiling" },
    ],

    // One-way wooden catwalks & scaffolding (jump up from below, press S/Down + Space to drop through)
    oneWayPlatforms: [
      // Phase 1 catwalks
      { x: 640, y: g - 102, w: 175, h: 18, surface: "wood" },
      { x: 960, y: g - 132, w: 205, h: 18, surface: "wood" },
      { x: 1215, y: g - 84, w: 145, h: 18, surface: "wood" }, // Timber bridge option over Phase 1 pit
      { x: 1460, y: g - 104, w: 175, h: 18, surface: "wood" },
      { x: 1875, y: g - 102, w: 210, h: 18, surface: "wood" },
      { x: 2140, y: g - 172, w: 145, h: 18, surface: "wood" },

      // Phase 2 scaffolding & alternate high paths
      { x: 2838, y: g - 76, w: 54, h: 16, surface: "wood" }, // Step up onto the overhead rock beam
      { x: 3855, y: g - 122, w: 96, h: 18, surface: "wood" }, // High route entry across Gap C
      { x: 4118, y: g - 122, w: 104, h: 18, surface: "wood" }, // High route exit across Gap C
    ],

    // Moving mining lift platforms (carry the player smoothly!)
    movingPlatforms: [
      // Horizontal lower shuttle across Gap C
      {
        id: "lift-h1",
        x: 3875,
        y: g - 28,
        w: 112,
        h: 20,
        startX: 3875,
        endX: 4075,
        startY: g - 28,
        endY: g - 28,
        speed: 0.95,
        phase: 0,
        dx: 0,
        dy: 0,
        surface: "wood",
        axis: "x",
      },
      // Vertical upper elevator in middle of Gap C
      {
        id: "lift-v1",
        x: 3985,
        y: g - 122,
        w: 96,
        h: 18,
        startX: 3985,
        endX: 3985,
        startY: g - 165,
        endY: g - 58,
        speed: 1.15,
        phase: 1.4,
        dx: 0,
        dy: 0,
        surface: "wood",
        axis: "y",
      },
    ],

    // Chasm gaps (used to render deep abyss gradient & warning edge markers)
    gaps: [
      { x1: 1210, x2: 1365, label: "PIT" },
      { x1: 2670, x2: 2820, label: "GAP A" },
      { x1: 3105, x2: 3530, label: "GAP B" },
      { x1: 3845, x2: 4235, label: "GAP C" },
    ],

    // Checkpoints (CP-01 active at start; CP-02 activates when entering Phase 2)
    checkpoints: [
      {
        id: "CP-01",
        label: "Mine Entrance",
        x: 420,
        y: g,
        active: true,
        isStarting: true,
        pulse: 0,
        activationFlash: 1,
      },
      {
        id: "CP-02",
        label: "Deep Gallery",
        x: 2495,
        y: g,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
      {
        id: "CP-03",
        label: "Cobalt Vault",
        x: 4520,
        y: g,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
    ],

    // Collectible Cobalt Ores scattered across Phases 1, 2 & 3 (18 nodes = 30 total cobalt)
    cobaltOres: [
      // Phase 1 — Mine Entrance (8 nodes, 12 cobalt)
      { id: "ore-1", x: 560, y: g - 34, baseY: g - 34, value: 1, collected: false, phase: 0.2 },
      { id: "ore-2", x: 728, y: g - 140, baseY: g - 140, value: 1, collected: false, phase: 1.0 },
      { id: "ore-3", x: 925, y: g - 84, baseY: g - 84, value: 1, collected: false, phase: 1.7 },
      { id: "ore-4", x: 1125, y: g - 172, baseY: g - 172, value: 3, collected: false, phase: 2.3 },
      { id: "ore-5", x: 1288, y: g - 122, baseY: g - 122, value: 1, collected: false, phase: 0.8 },
      { id: "ore-6", x: 1548, y: g - 142, baseY: g - 142, value: 1, collected: false, phase: 2.9 },
      { id: "ore-7", x: 1654, y: g - 94, baseY: g - 94, value: 1, collected: false, phase: 3.4 },
      { id: "ore-8", x: 1980, y: g - 140, baseY: g - 140, value: 3, collected: false, phase: 1.5 },

      // Phase 2 — Deep Gallery Platforms, Gaps & Obstacles (8 nodes, 12 cobalt)
      { id: "ore-9", x: 2602, y: g - 80, baseY: g - 80, value: 1, collected: false, phase: 0.5 },
      { id: "ore-10", x: 2745, y: g - 108, baseY: g - 108, value: 1, collected: false, phase: 1.9 },
      { id: "ore-11", x: 2965, y: g - 158, baseY: g - 158, value: 3, collected: false, phase: 2.6 },
      { id: "ore-12", x: 3235, y: g - 90, baseY: g - 90, value: 1, collected: false, phase: 3.8 },
      { id: "ore-13", x: 3713, y: g - 106, baseY: g - 106, value: 1, collected: false, phase: 0.9 },
      { id: "ore-14", x: 3975, y: g - 68, baseY: g - 68, value: 1, collected: false, phase: 1.4 },
      { id: "ore-15", x: 4033, y: g - 208, baseY: g - 208, value: 3, collected: false, phase: 2.1 },
      { id: "ore-16", x: 4330, y: g - 104, baseY: g - 104, value: 1, collected: false, phase: 3.0 },

      // Phase 3 — Cobalt Vein Vault (2 rich nodes, 6 cobalt)
      { id: "ore-17", x: 4700, y: g - 44, baseY: g - 44, value: 3, collected: false, phase: 0.6 },
      { id: "ore-18", x: 4910, y: g - 98, baseY: g - 98, value: 3, collected: false, phase: 1.8 },
    ],

    // In-world hazards
    hazards: [
      { x: 1035, y: g - 28, w: 96, h: 28, damage: 25, kind: "fault_crystals" },
      { x: 1965, y: g - 28, w: 112, h: 28, damage: 25, kind: "fault_crystals" },
      // Phase 2 obstacle hazard tucked between Crate 1 and Crate 2 on mid-gallery deck
      { x: 3646, y: g - 24, w: 42, h: 24, damage: 25, kind: "fault_crystals" },
    ],

    // Vitality / bio-crystal heal pickups
    pickups: [
      {
        id: "heal-1",
        x: 1062,
        y: g - 172,
        baseY: g - 172,
        heal: 35,
        collected: false,
        phase: 0.4,
      },
      {
        id: "heal-2",
        x: 2212,
        y: g - 212,
        baseY: g - 212,
        heal: 50,
        collected: false,
        phase: 2.1,
      },
      {
        id: "heal-3",
        x: 3412,
        y: g - 144,
        baseY: g - 144,
        heal: 35,
        collected: false,
        phase: 1.2,
      },
      {
        id: "heal-4",
        x: 4330,
        y: g - 44,
        baseY: g - 44,
        heal: 50,
        collected: false,
        phase: 3.1,
      },
    ],

    // Structural timber support beams spanning tunnel depth
    timberFrames: [
      { x: 318, w: 28, isPortal: true },
      { x: 585, w: 22 },
      { x: 865, w: 22 },
      { x: 1185, w: 22 },
      { x: 1410, w: 22 },
      { x: 1755, w: 22 },
      { x: 2095, w: 22 },
      { x: 2375, w: 22 },
      { x: 2635, w: 22 },
      { x: 3060, w: 22 },
      { x: 3555, w: 22 },
      { x: 3825, w: 22 },
      { x: 4255, w: 22 },
      { x: 4415, w: 22 },
      { x: 4715, w: 22 },
      { x: 5055, w: 22 },
    ],

    // Hanging oil lanterns with gentle pendulum sway
    lanterns: [
      { x: 332, y: 205, cordLen: 52, phase: 0.2, radius: 195 },
      { x: 596, y: 124, cordLen: 90, phase: 1.5, radius: 185 },
      { x: 876, y: 124, cordLen: 104, phase: 2.8, radius: 180 },
      { x: 1196, y: 124, cordLen: 92, phase: 0.9, radius: 190 },
      { x: 1421, y: 124, cordLen: 108, phase: 3.4, radius: 185 },
      { x: 1766, y: 124, cordLen: 96, phase: 2.1, radius: 180 },
      { x: 2106, y: 124, cordLen: 104, phase: 4.0, radius: 190 },
      { x: 2386, y: 124, cordLen: 82, phase: 1.1, radius: 190 },
      { x: 2646, y: 124, cordLen: 94, phase: 2.3, radius: 185 },
      { x: 3071, y: 124, cordLen: 100, phase: 0.7, radius: 195 },
      { x: 3330, y: 124, cordLen: 88, phase: 3.1, radius: 205 },
      { x: 3566, y: 124, cordLen: 96, phase: 1.9, radius: 185 },
      { x: 3836, y: 124, cordLen: 92, phase: 4.2, radius: 195 },
      { x: 4035, y: 124, cordLen: 74, phase: 2.6, radius: 210 },
      { x: 4266, y: 124, cordLen: 92, phase: 0.5, radius: 190 },
      { x: 4726, y: 124, cordLen: 84, phase: 1.6, radius: 215 },
      { x: 5066, y: 124, cordLen: 88, phase: 3.2, radius: 205 },
    ],

    // Decorative glowing cobalt ore crystal veins embedded in walls/ceiling/floor
    cobaltClusters: [
      { x: 505, y: g, scale: 0.95, angle: -0.18, onCeiling: false },
      { x: 742, y: 124, scale: 0.85, angle: 0.22, onCeiling: true },
      { x: 930, y: g - 48, scale: 0.72, angle: 0.14, onCeiling: false },
      { x: 1265, y: 124, scale: 1.05, angle: -0.1, onCeiling: true },
      { x: 1545, y: g, scale: 1.1, angle: -0.12, onCeiling: false },
      { x: 1845, y: 124, scale: 0.9, angle: 0.16, onCeiling: true },
      { x: 2195, y: g, scale: 1.25, angle: 0.08, onCeiling: false },
      { x: 2335, y: 124, scale: 1.0, angle: -0.22, onCeiling: true },
      { x: 2740, y: 124, scale: 1.0, angle: 0.15, onCeiling: true },
      { x: 2965, y: g - 118, scale: 0.85, angle: -0.12, onCeiling: false },
      { x: 3260, y: 124, scale: 1.2, angle: -0.16, onCeiling: true },
      { x: 3440, y: 124, scale: 0.9, angle: 0.22, onCeiling: true },
      { x: 3740, y: 124, scale: 1.05, angle: -0.08, onCeiling: true },
      { x: 4035, y: 124, scale: 1.15, angle: 0.1, onCeiling: true },
      { x: 4385, y: g, scale: 1.2, angle: -0.14, onCeiling: false },
      { x: 4820, y: g - 52, scale: 1.35, angle: -0.16, onCeiling: false },
      { x: 4995, y: g - 52, scale: 1.4, angle: 0.14, onCeiling: false },
      { x: 4910, y: 124, scale: 1.35, angle: 0.05, onCeiling: true },
    ],

    // Hanging stalactites along ceiling
    stalactites: [
      { x: 465, w: 30, h: 64 },
      { x: 530, w: 18, h: 38 },
      { x: 690, w: 36, h: 72 },
      { x: 795, w: 22, h: 48 },
      { x: 1015, w: 34, h: 68 },
      { x: 1085, w: 20, h: 40 },
      { x: 1310, w: 42, h: 82 },
      { x: 1500, w: 26, h: 52 },
      { x: 1640, w: 38, h: 76 },
      { x: 1895, w: 30, h: 62 },
      { x: 2010, w: 24, h: 46 },
      { x: 2250, w: 44, h: 86 },
      { x: 2560, w: 30, h: 58 },
      { x: 2780, w: 38, h: 74 },
      { x: 3175, w: 34, h: 66 },
      { x: 3390, w: 44, h: 88 },
      { x: 3655, w: 28, h: 56 },
      { x: 3930, w: 36, h: 72 },
      { x: 4165, w: 40, h: 78 },
      { x: 4350, w: 26, h: 52 },
    ],

    // Rail tracks & minecarts
    railSegments: [
      { x1: 110, x2: 1205, y: g },
      { x1: 1372, x2: 2664, y: g },
      { x1: 2824, x2: 3100, y: g },
      { x1: 3534, x2: 3840, y: g },
      { x1: 4240, x2: 4780, y: g },
      { x1: 5030, x2: 5165, y: g },
    ],
    minecarts: [
      { x: 710, y: g, loaded: true, angle: 0 },
      { x: 1790, y: g, loaded: true, angle: 0 },
      { x: 2875, y: g, loaded: false, angle: 0 },
      { x: 4620, y: g, loaded: true, angle: 0 },
    ],

    // Signage & environmental storytelling props
    signs: [
      { x: 215, y: g, title: "SECTOR 01", sub: "COBALT SHAFT" },
      { x: 1152, y: g, title: "CAUTION", sub: "FAULT SHAFT AHEAD" },
      { x: 2628, y: g, title: "GAP A", sub: "JUMP OR FALL" },
      { x: 2862, y: g, title: "LOW BEAM", sub: "CROUCH [S] / JUMP" },
      { x: 3560, y: g, title: "CAUTION", sub: "OBSTACLE RUN" },
      { x: 3826, y: g, title: "MOVING LIFT", sub: "GAP C CROSSING" },
      { x: 4680, y: g, title: "COBALT VAULT", sub: "COLLECT ALL ORE" },
    ],

    // Open transition archways between phases
    phaseArches: [
      {
        x: 2395,
        y: g - 178,
        w: 58,
        h: 178,
        label: "PHASE 2",
        sub: "DEEP GALLERY",
      },
      {
        x: 4430,
        y: g - 178,
        w: 58,
        h: 178,
        label: "PHASE 3",
        sub: "COBALT VAULT",
      },
    ],

    // Extraction exit gate & checkpoint at far right (unlocks when cobalt >= targetCobalt)
    exitGate: {
      x: 5120,
      y: g - 168,
      w: 58,
      h: 168,
      label: "EXIT GATE",
      sub: "EXTRACTION",
    },

    // Player spawn directly beside the starting checkpoint inside the mine mouth
    spawn: {
      x: 420 - 15,
      y: g - 56,
    },
  };
}
