(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Configuration & Palette (Renaissance Fresco / Architectural Draft)
  // ---------------------------------------------------------------------------
  const CONFIG = {
    logicalWidth: 1280,
    logicalHeight: 720,
    worldWidth: 1600,
    worldHeight: 720,
    gravity: 1650,
    maxFallSpeed: 980,
    moveSpeed: 310,
    groundAccel: 2400,
    groundFriction: 2200,
    airAccel: 1700,
    airDrag: 350,
    jumpVelocity: -640,
    coyoteDuration: 0.11,
    jumpBufferDuration: 0.12,
    fixedDeltaClamp: 0.05,
  };

  const PALETTE = {
    skyTop: "#e6d2ad",
    skyMid: "#f0e2c6",
    skyBottom: "#d8bd93",
    sunGlow: "rgba(255, 245, 214, 0.55)",
    shaft: "rgba(255, 241, 200, 0.14)",
    gridLine: "rgba(122, 92, 58, 0.10)",
    domeFar: "#c8b08a",
    domeRib: "#a68c67",
    domeOutline: "#7d6445",
    timber: "#6f4e32",
    timberLight: "#8b6643",
    timberDark: "#4a331f",
    rope: "#9f845e",
    stoneBase: "#cfc0a3",
    stoneTop: "#ebe0ca",
    stoneShadow: "#9d8b6c",
    stoneMortar: "rgba(92, 74, 52, 0.42)",
    stoneAccent: "#a6573b",
    playerCloak: "#8c3b2b",
    playerCloakShade: "#63261a",
    playerTunic: "#e8dcc4",
    playerSkin: "#e2bfa0",
    playerHair: "#3b281e",
    brass: "#c89b4b",
    brassLight: "#ebd08b",
  };

  // ---------------------------------------------------------------------------
  // Game State
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const coordsReadout = document.getElementById("coordsReadout");
  const statusBadge = document.getElementById("statusBadge");
  const levelLabel = document.getElementById("levelLabel");
  const objectiveText = document.getElementById("objectiveText");
  const progressPct = document.getElementById("progressPct");
  const progressBar = document.getElementById("progressBar");
  const progressFill = document.getElementById("progressFill");
  const timerReadout = document.getElementById("timerReadout");
  const pauseBtn = document.getElementById("pauseBtn");
  const restartBtn = document.getElementById("restartBtn");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const loseOverlay = document.getElementById("loseOverlay");
  const loseReason = document.getElementById("loseReason");
  const loseRetryBtn = document.getElementById("loseRetryBtn");
  const completeOverlay = document.getElementById("completeOverlay");
  const finalTime = document.getElementById("finalTime");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const nextLevelNotice = document.getElementById("nextLevelNotice");
  const replayBtn = document.getElementById("replayBtn");

  const input = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpBufferTimer: 0,
  };

  let activeTheodolite = null;
  let nearbyTheodolite = null;
  let currentLevelIndex = 0;
  let isPaused = false;
  let gameOver = false;
  let levelComplete = false;
  let levelTime = 0;
  let welcomeTimer = 6.5;
  let alignmentFlash = 0;
  const sparkParticles = [];
  const plasterHazards = [];

  const SPAWN = { x: 110, y: 495 };

  // Exit doorway (mutated when loading a level)
  const exitDoor = {
    x: 1410,
    y: 472,
    w: 58,
    h: 88,
  };

  // Level definitions: Level 1 unchanged + Level 2: "The Crumbling Path"
  const LEVEL_DEFS = [
    {
      name: "Level 1: The Calm Scaffold",
      subtitle: "Level 1 • The Calm Scaffold",
      worldWidth: 1600,
      spawn: { x: 110, y: 495 },
      exitDoor: { x: 1410, y: 472, w: 58, h: 88 },
      platforms: [
        { x: 0, y: 560, w: 360, h: 160, style: "pier" },
        { x: 420, y: 520, w: 170, h: 30, style: "stone" },
        { x: 645, y: 480, w: 170, h: 30, style: "cornice" },
        { x: 870, y: 560, w: 190, h: 160, style: "pier" },
        { x: 1245, y: 560, w: 355, h: 160, style: "pier" },
      ],
      targetNodes: [
        { id: "node1", x: 1310, y: 395, r: 22 },
      ],
      bridges: [
        { id: "bridge1", nodeId: "node1", x: 1060, y: 552, w: 185, h: 18 },
      ],
      theodolites: [
        { id: "theo1", x: 990, y: 560, pivotOffsetY: -44, angle: -0.95, minAngle: -1.35, maxAngle: 0.2, targetNodeId: "node1", beamLength: 560 },
      ],
    },
    {
      name: "Level 2: The Crumbling Path",
      subtitle: "Level 2 • The Crumbling Path",
      worldWidth: 2150,
      spawn: { x: 90, y: 495 },
      exitDoor: { x: 1965, y: 472, w: 58, h: 88 },
      platforms: [
        // Starting pier
        { x: 0, y: 560, w: 280, h: 160, style: "pier" },
        // First gentle crumbling tile intro
        { x: 345, y: 525, w: 120, h: 24, style: "crumble" },
        { x: 525, y: 495, w: 150, h: 28, style: "stone" },
        // First theodolite overlook pier
        { x: 740, y: 560, w: 190, h: 160, style: "pier" },
        // Larger chasm spanned by bridge2a -> crumbling stepping sequence
        { x: 1150, y: 560, w: 150, h: 160, style: "pier" },
        { x: 1355, y: 510, w: 110, h: 24, style: "crumble" },
        { x: 1515, y: 470, w: 110, h: 24, style: "crumble" },
        // Second theodolite perch
        { x: 1675, y: 560, w: 125, h: 160, style: "pier" },
        // Far eastern exit pier (spanned by bridge2b)
        { x: 1910, y: 560, w: 240, h: 160, style: "pier" },
      ],
      targetNodes: [
        { id: "node2a", x: 1210, y: 380, r: 22 },
        { id: "node2b", x: 1985, y: 375, r: 22 },
      ],
      bridges: [
        { id: "bridge2a", nodeId: "node2a", x: 930, y: 552, w: 220, h: 18 },
        { id: "bridge2b", requiredNodes: ["node2a", "node2b"], x: 1800, y: 552, w: 110, h: 18 },
      ],
      theodolites: [
        { id: "theo2a", x: 860, y: 560, pivotOffsetY: -44, angle: -1.0, minAngle: -1.35, maxAngle: 0.2, targetNodeId: "node2a", beamLength: 560 },
        { id: "theo2b", x: 1735, y: 560, pivotOffsetY: -44, angle: -0.95, minAngle: -1.35, maxAngle: 0.2, targetNodeId: "node2b", beamLength: 480 },
      ],
      plasterHazards: [
        { x: 0, y: 550, w: 0, maxW: 255, h: 12, startDelay: 4.5, spreadRate: 14 },
        { x: 1150, y: 550, w: 0, maxW: 135, h: 12, startDelay: 12.0, spreadRate: 11 },
      ],
    },
    {
      name: "Level 3: The Multi-Node Dome",
      subtitle: "Level 3 • The Multi-Node Dome",
      worldWidth: 2650,
      spawn: { x: 85, y: 495 },
      exitDoor: { x: 2475, y: 472, w: 58, h: 88 },
      platforms: [
        // Starting nave pier
        { x: 0, y: 560, w: 260, h: 160, style: "pier" },
        // Floating scaffold ascent to first theodolite
        { x: 325, y: 510, w: 135, h: 20, style: "timber" },
        { x: 520, y: 470, w: 145, h: 28, style: "cornice" },
        // First theodolite pier
        { x: 730, y: 560, w: 185, h: 160, style: "pier" },
        // Chasm spanned by bridge3a -> central crumbling & floating gallery
        { x: 1120, y: 560, w: 150, h: 160, style: "pier" },
        { x: 1320, y: 505, w: 110, h: 24, style: "crumble" },
        { x: 1480, y: 455, w: 145, h: 20, style: "timber" },
        // Second theodolite pier
        { x: 1685, y: 560, w: 170, h: 160, style: "pier" },
        // Third theodolite floating platform across bridge3b
        { x: 2045, y: 560, w: 155, h: 160, style: "pier" },
        // Grand exit sanctuary across bridge3c (requires all 3 nodes!)
        { x: 2405, y: 560, w: 245, h: 160, style: "pier" },
      ],
      targetNodes: [
        { id: "node3a", x: 1185, y: 375, r: 22 },
        { id: "node3b", x: 2110, y: 365, r: 22 },
        { id: "node3c", x: 2470, y: 370, r: 22 },
      ],
      bridges: [
        { id: "bridge3a", nodeId: "node3a", x: 915, y: 552, w: 205, h: 18 },
        { id: "bridge3b", requiredNodes: ["node3a", "node3b"], x: 1855, y: 552, w: 190, h: 18 },
        { id: "bridge3c", requiredNodes: ["node3a", "node3b", "node3c"], x: 2200, y: 552, w: 205, h: 18 },
      ],
      theodolites: [
        { id: "theo3a", x: 855, y: 560, pivotOffsetY: -44, angle: -0.98, minAngle: -1.35, maxAngle: 0.2, targetNodeId: "node3a", beamLength: 560 },
        { id: "theo3b", x: 1775, y: 560, pivotOffsetY: -44, angle: -0.95, minAngle: -1.35, maxAngle: 0.2, targetNodeId: "node3b", beamLength: 560 },
        { id: "theo3c", x: 2125, y: 560, pivotOffsetY: -44, angle: -0.92, minAngle: -1.35, maxAngle: 0.2, targetNodeId: "node3c", beamLength: 520 },
      ],
      plasterHazards: [
        { x: 0, y: 550, w: 0, maxW: 235, h: 12, startDelay: 5.5, spreadRate: 13 },
      ],
    },
  ];

  const player = {
    x: SPAWN.x,
    y: SPAWN.y,
    w: 34,
    h: 54,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    wasGrounded: false,
    coyoteTimer: 0,
    animTime: 0,
    state: "idle", // "idle" | "run" | "jump" | "fall"
    scaleX: 1,
    scaleY: 1,
    cloakSway: 0,
    dustTimer: 0,
  };

  const dustParticles = [];

  const camera = {
    x: 0,
    y: 0,
  };

  // Level 1: "The Calm Scaffold" — calm, beginner-friendly layout
  const platforms = [
    // Starting stone terrace
    { x: 0, y: 560, w: 360, h: 160, style: "pier" },
    // Gentle stepping stones teaching jumping
    { x: 420, y: 520, w: 170, h: 30, style: "stone" },
    { x: 645, y: 480, w: 170, h: 30, style: "cornice" },

    // Theodolite overlook terrace before the single small chasm
    { x: 870, y: 560, w: 190, h: 160, style: "pier" },

    // Far exit terrace across the small chasm (spanned by bridge1)
    { x: 1245, y: 560, w: 355, h: 160, style: "pier" },
  ];

  // One laser target node across the small chasm
  const targetNodes = [
    { id: "node1", x: 1310, y: 395, r: 22, lit: false, pulse: 0 },
  ];

  // One temporary mosaic bridge spanning the small chasm
  const bridges = [
    {
      id: "bridge1",
      nodeId: "node1",
      x: 1060,
      y: 552,
      w: 185,
      h: 18,
      progress: 0,
      active: false,
    },
  ];

  // One interactive brass theodolite device
  const theodolites = [
    {
      id: "theo1",
      x: 990,
      y: 560,
      pivotOffsetY: -44,
      angle: -0.95,
      minAngle: -1.35,
      maxAngle: 0.2,
      targetNodeId: "node1",
      aligned: false,
      beamLength: 560,
    },
  ];

  // Background dome arches & scaffolding towers (parallax layer)
  const scaffoldingTowers = [
    { x: 240, w: 96, topY: 165 },
    { x: 660, w: 116, topY: 110 },
    { x: 1160, w: 110, topY: 140 },
    { x: 1610, w: 98, topY: 160 },
    { x: 2010, w: 104, topY: 145 },
  ];

  // Decorative classical pillars & arches (midground parallax)
  const classicalPillars = [
    { x: 160, h: 520 },
    { x: 520, h: 520 },
    { x: 880, h: 520 },
    { x: 1240, h: 520 },
    { x: 1600, h: 520 },
    { x: 1960, h: 520 },
  ];

  // Drifting sunlit dust motes for atmospheric depth
  const dustMotes = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 73) % CONFIG.logicalWidth,
    y: (i * 97) % (CONFIG.logicalHeight - 90),
    r: 1.2 + (i % 3) * 0.85,
    vx: 6 + (i % 5) * 3,
    vy: -4 - (i % 3) * 2.5,
    alpha: 0.16 + (i % 4) * 0.08,
  }));

  let lastTimestamp = 0;

  // ---------------------------------------------------------------------------
  // Utility, Audio & Input Functions
  // ---------------------------------------------------------------------------
  let audioCtx = null;

  function playTone(freq, duration, type = "sine", volume = 0.06) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function spawnDust(x, y, count, spreadVx) {
    for (let i = 0; i < count; i += 1) {
      dustParticles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * spreadVx,
        vy: -25 - Math.random() * 55,
        radius: 3 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.2,
      });
    }
  }

  function updateDust(dt) {
    for (let i = dustParticles.length - 1; i >= 0; i -= 1) {
      const p = dustParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        dustParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.vx *= 0.94;
    }
  }

  function spawnAlignmentBurst(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 75 + Math.random() * 145;
      sparkParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2.2 + Math.random() * 2.4,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        color: i % 2 === 0 ? "#8cfaf0" : "#f7e3a2",
      });
    }
  }

  function updateSparks(dt) {
    for (let i = sparkParticles.length - 1; i >= 0; i -= 1) {
      const s = sparkParticles[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        sparkParticles.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
    }
  }

  function getSolidPlatforms() {
    const solids = [];
    for (const p of platforms) {
      if (p.style === "crumble" && p.broken) continue;
      solids.push(p);
    }
    for (const b of bridges) {
      if (b.progress >= 0.55) {
        solids.push(b);
      }
    }
    return solids;
  }

  function loadLevel(index) {
    currentLevelIndex = clamp(index, 0, LEVEL_DEFS.length - 1);
    const def = LEVEL_DEFS[currentLevelIndex];
    CONFIG.worldWidth = def.worldWidth;
    SPAWN.x = def.spawn.x;
    SPAWN.y = def.spawn.y;
    exitDoor.x = def.exitDoor.x;
    exitDoor.y = def.exitDoor.y;
    exitDoor.w = def.exitDoor.w;
    exitDoor.h = def.exitDoor.h;

    platforms.length = 0;
    for (const p of def.platforms) {
      platforms.push({
        ...p,
        crumbling: false,
        crumbleTimer: 0,
        broken: false,
        respawnTimer: 0,
      });
    }

    targetNodes.length = 0;
    for (const n of def.targetNodes) {
      targetNodes.push({ ...n, lit: false, pulse: 0 });
    }

    bridges.length = 0;
    for (const b of def.bridges) {
      bridges.push({ ...b, progress: 0, active: false });
    }

    theodolites.length = 0;
    for (const t of def.theodolites) {
      theodolites.push({ ...t, startAngle: t.angle, aligned: false, proximity: 0 });
    }

    plasterHazards.length = 0;
    if (Array.isArray(def.plasterHazards)) {
      for (const h of def.plasterHazards) {
        plasterHazards.push({ ...h, w: 0, elapsed: 0, active: false });
      }
    }

    if (levelLabel) levelLabel.textContent = def.subtitle;
    resetPlayer();
  }

  function triggerLose(message) {
    if (gameOver || levelComplete) return;
    gameOver = true;
    activeTheodolite = null;
    player.vx = 0;
    if (loseReason) loseReason.textContent = message;
    if (loseOverlay) loseOverlay.classList.remove("hidden");
  }

  function updatePlasterHazards(dt) {
    for (const h of plasterHazards) {
      h.elapsed += dt;
      if (h.elapsed >= h.startDelay) {
        h.active = true;
        h.w = Math.min(h.maxW, h.w + h.spreadRate * dt);
      }
      if (h.active && h.w > 12) {
        const box = { x: h.x, y: h.y, w: h.w, h: h.h };
        if (rectsOverlap(player, box)) {
          triggerLose("Caught in drying lime plaster — stay ahead of the crust!");
        }
      }
    }
  }

  function drawPlasterHazards() {
    for (const h of plasterHazards) {
      const x = Math.round(h.x - camera.x);
      const y = Math.round(h.y);
      if (x + h.maxW < -40 || x > CONFIG.logicalWidth + 40) continue;

      ctx.save();
      if (!h.active) {
        // Subtle pulsing warning indicator before plaster begins spreading
        const warnAlpha = 0.25 + Math.abs(Math.sin(levelTime * 4)) * 0.35;
        ctx.fillStyle = `rgba(235, 224, 198, ${warnAlpha.toFixed(2)})`;
        ctx.fillRect(x, y + 6, 34, 6);
        ctx.restore();
        continue;
      }

      // Spreading lime-chalk crust
      ctx.fillStyle = "#efe8d8";
      ctx.fillRect(x, y, h.w, h.h);
      ctx.fillStyle = "#d96b43";
      ctx.fillRect(x + h.w - 6, y, 6, h.h);
      ctx.strokeStyle = "#9d8b6c";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, h.w, h.h);

      // Small warning icon near leading edge
      ctx.font = "bold 12px sans-serif";
      ctx.fillStyle = "#ffcf70";
      ctx.textAlign = "center";
      ctx.fillText("⚠", x + h.w, y - 6);
      ctx.restore();
    }
  }

  function updateCrumblePlatforms(dt) {
    for (const p of platforms) {
      if (p.style !== "crumble") continue;
      if (p.broken) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.broken = false;
          p.crumbling = false;
          p.crumbleTimer = 0;
          spawnDust(p.x + p.w * 0.5, p.y + p.h * 0.5, 5, 65);
        }
        continue;
      }
      // Trigger crumbling when player stands on the tile
      const standingOn =
        player.grounded &&
        Math.abs(player.y + player.h - p.y) <= 3 &&
        player.x + player.w > p.x + 2 &&
        player.x < p.x + p.w - 2;
      if (standingOn && !p.crumbling) {
        p.crumbling = true;
        p.crumbleTimer = 2.0; // exact 2-second countdown
      }
      if (p.crumbling) {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.broken = true;
          p.crumbling = false;
          p.respawnTimer = 4.0;
          spawnDust(p.x + p.w * 0.5, p.y + p.h * 0.5, 10, 125);
        }
      }
    }
  }

  function findNearbyTheodolite() {
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;
    let closest = null;
    let bestDist = 78;
    for (const t of theodolites) {
      const dist = Math.hypot(px - t.x, py - (t.y - 24));
      if (dist < bestDist) {
        bestDist = dist;
        closest = t;
      }
    }
    return closest;
  }

  function toggleTheodoliteInteraction() {
    if (activeTheodolite) {
      activeTheodolite = null;
      return;
    }
    const nearby = findNearbyTheodolite();
    if (nearby) {
      activeTheodolite = nearby;
      player.vx = 0;
    }
  }

  function formatTimer(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds % 1) * 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function setPaused(paused) {
    if (levelComplete) return;
    isPaused = paused;
    if (pauseBtn) {
      pauseBtn.textContent = isPaused ? "Resume" : "Pause";
      pauseBtn.setAttribute("aria-pressed", String(isPaused));
    }
    if (pauseOverlay) {
      pauseOverlay.classList.toggle("hidden", !isPaused);
    }
  }

  function resetPlayer() {
    activeTheodolite = null;
    isPaused = false;
    gameOver = false;
    levelComplete = false;
    levelTime = 0;
    welcomeTimer = 5.0;
    alignmentFlash = 0;
    sparkParticles.length = 0;
    if (loseOverlay) loseOverlay.classList.add("hidden");
    for (const h of plasterHazards) {
      h.w = 0;
      h.elapsed = 0;
      h.active = false;
    }
    input.left = false;
    input.right = false;
    input.jumpHeld = false;
    input.jumpBufferTimer = 0;
    if (pauseBtn) {
      pauseBtn.textContent = "Pause";
      pauseBtn.setAttribute("aria-pressed", "false");
    }
    if (pauseOverlay) pauseOverlay.classList.add("hidden");
    if (completeOverlay) completeOverlay.classList.add("hidden");
    if (nextLevelNotice) nextLevelNotice.classList.add("hidden");
    player.x = SPAWN.x;
    player.y = SPAWN.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = false;
    player.wasGrounded = false;
    player.coyoteTimer = 0;
    player.state = "idle";
    player.scaleX = 1;
    player.scaleY = 1;
    player.cloakSway = 0;
    input.jumpBufferTimer = 0;
    dustParticles.length = 0;
    for (const p of platforms) {
      if (p.style === "crumble") {
        p.crumbling = false;
        p.crumbleTimer = 0;
        p.broken = false;
        p.respawnTimer = 0;
      }
    }
    for (const t of theodolites) {
      t.angle = t.startAngle ?? -0.95;
      t.aligned = false;
    }
    for (const n of targetNodes) {
      n.lit = false;
    }
    for (const b of bridges) {
      b.progress = 0;
      b.active = false;
    }
  }

  function handleKeyDown(event) {
    const code = event.code;
    if (code === "KeyP" || code === "Escape") {
      setPaused(!isPaused);
      return;
    }
    if (code === "KeyR") {
      resetPlayer();
      return;
    }
    if (isPaused || levelComplete) {
      return;
    }
    if (code === "ArrowLeft" || code === "KeyA") {
      input.left = true;
    } else if (code === "ArrowRight" || code === "KeyD") {
      input.right = true;
    } else if (code === "KeyE") {
      toggleTheodoliteInteraction();
    } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      if (activeTheodolite) {
        activeTheodolite = null;
        event.preventDefault();
        return;
      }
      if (!input.jumpHeld) {
        input.jumpBufferTimer = CONFIG.jumpBufferDuration;
      }
      input.jumpHeld = true;
      event.preventDefault();
    }
  }

  function handleKeyUp(event) {
    const code = event.code;
    if (code === "ArrowLeft" || code === "KeyA") {
      input.left = false;
    } else if (code === "ArrowRight" || code === "KeyD") {
      input.right = false;
    } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      input.jumpHeld = false;
      // Variable jump height for responsive platforming
      if (player.vy < -220) {
        player.vy *= 0.62;
      }
    }
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(CONFIG.logicalWidth * dpr);
    const targetH = Math.floor(CONFIG.logicalHeight * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------------------------------------------------------------------------
  // Physics & Update Loop
  // ---------------------------------------------------------------------------
  function updateTheodolites(dt) {
    // Rotate active theodolite smoothly with A/D or Left/Right
    if (activeTheodolite) {
      const aimDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (aimDir !== 0) {
        const rotateSpeed = 1.05; // rad/s
        activeTheodolite.angle = clamp(
          activeTheodolite.angle + aimDir * rotateSpeed * dt,
          activeTheodolite.minAngle,
          activeTheodolite.maxAngle
        );
      }
    }

    // Reset target node lit states, then evaluate each laser beam
    for (const node of targetNodes) {
      node.lit = false;
      node.pulse += dt * 4.5;
    }

    for (const t of theodolites) {
      const pivotX = t.x;
      const pivotY = t.y + t.pivotOffsetY;
      const dirX = Math.cos(t.angle);
      const dirY = Math.sin(t.angle);
      const wasAligned = t.aligned;

      t.aligned = false;
      t.hitDist = t.beamLength;

      const target = targetNodes.find((n) => n.id === t.targetNodeId);
      if (target) {
        const toX = target.x - pivotX;
        const toY = target.y - pivotY;
        const distToTarget = Math.hypot(toX, toY);
        const targetAngle = Math.atan2(toY, toX);
        const angleDiff = Math.abs(t.angle - targetAngle);
        t.proximity = clamp(1 - angleDiff / 0.35, 0, 1);

        // Generous alignment tolerance so the mechanic feels crisp & rewarding
        if (angleDiff < 0.06 && distToTarget <= t.beamLength + 40) {
          t.aligned = true;
          t.hitDist = distToTarget;
          target.lit = true;
          t.beamEndX = target.x;
          t.beamEndY = target.y;
          if (!wasAligned) {
            alignmentFlash = 1;
            spawnAlignmentBurst(target.x, target.y, 18);
            playTone(587.33, 0.22, "triangle", 0.07); // D5 lock chime
            setTimeout(() => playTone(880, 0.32, "sine", 0.05), 80); // A5 harmonic
          }
          continue;
        }
      }

      t.beamEndX = pivotX + dirX * t.beamLength;
      t.beamEndY = pivotY + dirY * t.beamLength;
    }

    // Animate temporary mosaic bridges based on linked target nodes
    for (const b of bridges) {
      if (Array.isArray(b.requiredNodes) && b.requiredNodes.length > 0) {
        b.active = b.requiredNodes.every((id) =>
          targetNodes.some((n) => n.id === id && n.lit)
        );
      } else {
        const node = targetNodes.find((n) => n.id === b.nodeId);
        b.active = Boolean(node && node.lit);
      }
      const targetProgress = b.active ? 1 : 0;
      const speed = b.active ? 2.4 : 1.6;
      if (b.progress < targetProgress) {
        b.progress = Math.min(1, b.progress + speed * dt);
      } else if (b.progress > targetProgress) {
        b.progress = Math.max(0, b.progress - speed * dt);
      }
    }

    nearbyTheodolite = activeTheodolite ? null : findNearbyTheodolite();
  }

  function updatePlayer(dt) {
    const moveDir = activeTheodolite ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const prevFacing = player.facing;
    player.wasGrounded = player.grounded;
    const solids = getSolidPlatforms();

    if (moveDir !== 0) {
      player.facing = moveDir;
      const accel = player.grounded ? CONFIG.groundAccel : CONFIG.airAccel;
      player.vx += moveDir * accel * dt;
      player.vx = clamp(player.vx, -CONFIG.moveSpeed, CONFIG.moveSpeed);

      // Small dust puff when reversing direction at speed on the ground
      if (player.grounded && prevFacing !== moveDir && Math.abs(player.vx) > 90) {
        spawnDust(player.x + player.w * 0.5, player.y + player.h, 4, 80);
      }
    } else {
      const decel = player.grounded ? CONFIG.groundFriction : CONFIG.airDrag;
      if (Math.abs(player.vx) <= decel * dt) {
        player.vx = 0;
      } else {
        player.vx -= Math.sign(player.vx) * decel * dt;
      }
    }

    // Coyote time & jump buffer timers
    if (player.grounded) {
      player.coyoteTimer = CONFIG.coyoteDuration;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (input.jumpBufferTimer > 0) {
      input.jumpBufferTimer = Math.max(0, input.jumpBufferTimer - dt);
    }

    if (input.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = CONFIG.jumpVelocity;
      player.grounded = false;
      player.coyoteTimer = 0;
      input.jumpBufferTimer = 0;
      // Stretch vertically on jump takeoff
      player.scaleX = 0.82;
      player.scaleY = 1.22;
      spawnDust(player.x + player.w * 0.5, player.y + player.h, 6, 110);
    }

    // Gravity
    player.vy = Math.min(player.vy + CONFIG.gravity * dt, CONFIG.maxFallSpeed);

    // Horizontal move & collision resolution
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    } else if (player.x > CONFIG.worldWidth - player.w) {
      player.x = CONFIG.worldWidth - player.w;
      player.vx = 0;
    }

    for (const plat of solids) {
      if (rectsOverlap(player, plat)) {
        if (player.vx > 0) {
          player.x = plat.x - player.w;
        } else if (player.vx < 0) {
          player.x = plat.x + plat.w;
        }
        player.vx = 0;
      }
    }

    // Vertical move & collision resolution
    const impactVy = player.vy;
    player.grounded = false;
    player.y += player.vy * dt;

    // Prevent leaving top boundary of the world
    if (player.y < 0) {
      player.y = 0;
      if (player.vy < 0) {
        player.vy = 0;
      }
    }

    for (const plat of solids) {
      if (rectsOverlap(player, plat)) {
        if (player.vy > 0) {
          player.y = plat.y - player.h;
          player.vy = 0;
          player.grounded = true;
        } else if (player.vy < 0) {
          player.y = plat.y + plat.h;
          player.vy = 0;
        }
      }
    }

    // Respawn smoothly if fallen into a deep chasm
    if (player.y > CONFIG.worldHeight + 60) {
      resetPlayer();
      spawnDust(player.x + player.w * 0.5, player.y + player.h, 8, 120);
    }

    // Landing squash & dust feedback
    if (!player.wasGrounded && player.grounded && impactVy > 180) {
      const intensity = clamp(impactVy / 700, 0.35, 1);
      player.scaleX = 1 + 0.22 * intensity;
      player.scaleY = 1 - 0.18 * intensity;
      spawnDust(player.x + player.w * 0.5, player.y + player.h, 5 + Math.round(intensity * 4), 130);
    }

    // Determine animation state
    if (!player.grounded) {
      player.state = player.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(player.vx) > 15) {
      player.state = "run";
    } else {
      player.state = "idle";
    }

    // Smoothly recover squash & stretch back to neutral
    const scaleRecover = 1 - Math.exp(-14 * dt);
    player.scaleX += (1 - player.scaleX) * scaleRecover;
    player.scaleY += (1 - player.scaleY) * scaleRecover;

    // Cloak sway follows horizontal speed and vertical velocity
    const targetSway = clamp(-player.vx * 0.025 * player.facing + player.vy * 0.006, -9, 9);
    player.cloakSway += (targetSway - player.cloakSway) * (1 - Math.exp(-12 * dt));

    // Periodic subtle running dust puffs
    if (player.state === "run") {
      player.dustTimer -= dt;
      if (player.dustTimer <= 0) {
        spawnDust(player.x + player.w * 0.5 - player.facing * 8, player.y + player.h, 2, 45);
        player.dustTimer = 0.18;
      }
      player.animTime += dt * (7 + (Math.abs(player.vx) / CONFIG.moveSpeed) * 6);
    } else {
      player.dustTimer = 0;
      player.animTime += dt * 2.4;
    }
  }

  function updateCamera(dt) {
    const targetX = player.x + player.w * 0.5 - CONFIG.logicalWidth * 0.42;
    const maxCamX = CONFIG.worldWidth - CONFIG.logicalWidth;
    const clampedTargetX = clamp(targetX, 0, Math.max(0, maxCamX));
    const smoothing = 1 - Math.exp(-8 * dt);
    camera.x += (clampedTargetX - camera.x) * smoothing;
  }

  function updateHud() {
    if (coordsReadout) {
      coordsReadout.textContent = `X: ${Math.round(player.x)}   Y: ${Math.round(player.y)}`;
    }
    if (timerReadout) {
      timerReadout.textContent = formatTimer(levelTime);
    }

    const aligned = theodolites.some((t) => t.aligned);
    const pct = levelComplete
      ? 100
      : Math.round(clamp((player.x - SPAWN.x) / (exitDoor.x - SPAWN.x), 0, 1) * 100);
    if (progressPct) progressPct.textContent = `${pct}%`;
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (progressBar) progressBar.setAttribute("aria-valuenow", String(pct));

    if (objectiveText) {
      if (levelComplete) {
        objectiveText.textContent = "Complete!";
      } else if (targetNodes.length > 1) {
        const litCount = targetNodes.filter((n) => n.lit).length;
        objectiveText.textContent =
          litCount === targetNodes.length
            ? "All nodes lit • Enter exit!"
            : `Align nodes (${litCount}/${targetNodes.length})`;
      } else if (aligned) {
        objectiveText.textContent = "Cross viaduct & enter exit";
      } else if (activeTheodolite) {
        objectiveText.textContent = "Rotate beam onto target";
      } else if (player.x > 820) {
        objectiveText.textContent = "Press E at theodolite";
      } else {
        objectiveText.textContent = "Reach the theodolite";
      }
    }

    if (statusBadge) {
      if (levelComplete) {
        statusBadge.textContent = "Level 1 Complete!";
      } else if (isPaused) {
        statusBadge.textContent = "Paused";
      } else if (activeTheodolite) {
        statusBadge.textContent = activeTheodolite.aligned
          ? "Sight Locked!"
          : "Sighting Mode";
      } else {
        statusBadge.textContent = aligned
          ? "Bridge Active"
          : "Level 1: The Calm Scaffold";
      }
    }
  }

  function updateDustMotes(dt) {
    for (const m of dustMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > CONFIG.logicalWidth + 10) m.x = -10;
      if (m.y < -10) m.y = CONFIG.logicalHeight - 80;
    }
  }

  function update(dt) {
    if (isPaused) {
      updateHud();
      return;
    }
    if (welcomeTimer > 0) {
      welcomeTimer = Math.max(0, welcomeTimer - dt);
    }
    if (alignmentFlash > 0) {
      alignmentFlash = Math.max(0, alignmentFlash - dt * 1.8);
    }
    updateTheodolites(dt);
    updateCrumblePlatforms(dt);
    updatePlasterHazards(dt);
    updateSparks(dt);
    if (!levelComplete && !gameOver) {
      levelTime += dt;
      updatePlayer(dt);
      if (rectsOverlap(player, exitDoor)) {
        levelComplete = true;
        activeTheodolite = null;
        player.vx = 0;
        spawnAlignmentBurst(exitDoor.x + exitDoor.w * 0.5, exitDoor.y + exitDoor.h * 0.45, 22);
        if (finalTime) finalTime.textContent = formatTimer(levelTime);
        if (completeOverlay) {
          const heading = completeOverlay.querySelector("h2");
          const sub = completeOverlay.querySelector(".modal-subtitle");
          const def = LEVEL_DEFS[currentLevelIndex];
          if (heading) heading.textContent = `Level ${currentLevelIndex + 1} Complete!`;
          if (sub && def) sub.textContent = `${def.name.replace(/^Level \d+:\s*/, "")} • Mastery Achieved`;
          completeOverlay.classList.remove("hidden");
        }
        if (nextLevelNotice) {
          nextLevelNotice.textContent =
            currentLevelIndex < LEVEL_DEFS.length - 1
              ? `Proceed to Level ${currentLevelIndex + 2}!`
              : "All 3 levels complete! Replay any time to beat your best run.";
        }
      }
    }
    updateDust(dt);
    updateDustMotes(dt);
    updateCamera(dt);
    updateHud();
  }

  // ---------------------------------------------------------------------------
  // Rendering Functions
  // ---------------------------------------------------------------------------
  function drawSkyAndGrid() {
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.logicalHeight);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.58, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);

    // Warm oculus sunlight glow
    const sunGrad = ctx.createRadialGradient(930, 120, 20, 930, 120, 420);
    sunGrad.addColorStop(0, PALETTE.sunGlow);
    sunGrad.addColorStop(1, "rgba(255, 245, 214, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);

    // Diagonal light shafts from dome windows
    ctx.save();
    ctx.fillStyle = PALETTE.shaft;
    for (let i = 0; i < 3; i += 1) {
      const baseX = 240 + i * 330 - camera.x * 0.08;
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      ctx.lineTo(baseX + 120, 0);
      ctx.lineTo(baseX + 360, CONFIG.logicalHeight);
      ctx.lineTo(baseX + 170, CONFIG.logicalHeight);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Subtle fresco drafting grid
    ctx.save();
    ctx.strokeStyle = PALETTE.gridLine;
    ctx.lineWidth = 1;
    const gridSize = 64;
    const offsetX = -(camera.x * 0.12) % gridSize;
    for (let x = offsetX; x < CONFIG.logicalWidth; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.logicalHeight);
      ctx.stroke();
    }
    for (let y = 0; y < CONFIG.logicalHeight; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.logicalWidth, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackgroundDome() {
    const parallaxX = camera.x * 0.18;
    const centerX = 920 - parallaxX;
    const baseY = 610;
    const domeRadius = 560;

    ctx.save();

    // Main curved dome shell silhouette
    ctx.fillStyle = "rgba(200, 176, 138, 0.38)";
    ctx.strokeStyle = PALETTE.domeOutline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centerX, baseY, domeRadius, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Coffered inner arch ribs (Brunelleschi-inspired meridians)
    ctx.strokeStyle = PALETTE.domeRib;
    ctx.lineWidth = 2;
    const ribFactors = [-0.72, -0.45, -0.18, 0.18, 0.45, 0.72];
    for (const factor of ribFactors) {
      ctx.beginPath();
      ctx.moveTo(centerX, baseY - domeRadius);
      ctx.quadraticCurveTo(
        centerX + domeRadius * factor * 1.15,
        baseY - domeRadius * 0.65,
        centerX + domeRadius * factor,
        baseY
      );
      ctx.stroke();
    }

    // Horizontal tension rings
    const ringHeights = [140, 265, 385, 490];
    for (const rh of ringHeights) {
      const y = baseY - rh;
      const halfSpan = Math.sqrt(Math.max(0, domeRadius * domeRadius - rh * rh));
      ctx.beginPath();
      ctx.moveTo(centerX - halfSpan, y);
      ctx.lineTo(centerX + halfSpan, y);
      ctx.stroke();
    }

    // Oculus arch at the zenith
    ctx.fillStyle = "rgba(255, 246, 218, 0.65)";
    ctx.beginPath();
    ctx.ellipse(centerX, baseY - domeRadius + 6, 72, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.domeOutline;
    ctx.stroke();

    ctx.restore();
  }

  function drawScaffoldingTower(tower) {
    const x = tower.x - camera.x * 0.55;
    const bottomY = 610;
    const topY = tower.topY;
    const w = tower.w;
    const levelHeight = 76;

    if (x + w < -60 || x > CONFIG.logicalWidth + 60) {
      return;
    }

    ctx.save();

    // Vertical timber uprights
    ctx.fillStyle = PALETTE.timber;
    ctx.fillRect(x, topY, 8, bottomY - topY);
    ctx.fillRect(x + w - 8, topY, 8, bottomY - topY);

    // Cross-bracing & horizontal planks
    for (let y = topY + 24; y < bottomY; y += levelHeight) {
      const nextY = Math.min(y + levelHeight, bottomY);

      // Diagonal X-brace
      ctx.strokeStyle = PALETTE.timberDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + w - 6, nextY);
      ctx.moveTo(x + w - 6, y);
      ctx.lineTo(x + 6, nextY);
      ctx.stroke();

      // Horizontal deck plank
      ctx.fillStyle = PALETTE.timberLight;
      ctx.fillRect(x - 10, y - 6, w + 20, 7);
      ctx.strokeStyle = PALETTE.timberDark;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 10, y - 6, w + 20, 7);
    }

    // Hanging plumb line with brass bob
    const ropeX = x + w * 0.5;
    const ropeEnd = topY + 135;
    ctx.strokeStyle = PALETTE.rope;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ropeX, topY);
    ctx.lineTo(ropeX, ropeEnd);
    ctx.stroke();

    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.moveTo(ropeX - 5, ropeEnd);
    ctx.lineTo(ropeX + 5, ropeEnd);
    ctx.lineTo(ropeX, ropeEnd + 11);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawDistantDomes() {
    const px = camera.x * 0.08;
    ctx.save();
    ctx.fillStyle = "rgba(182, 154, 118, 0.42)";

    // Horizon skyline ridge
    ctx.fillRect(0, 560, CONFIG.logicalWidth, 160);

    // Distant Florence-style domes & campanile towers
    const domes = [
      { x: 180, r: 95, y: 560 },
      { x: 640, r: 120, y: 555 },
      { x: 1120, r: 85, y: 565 },
      { x: 1460, r: 110, y: 560 },
    ];
    for (const d of domes) {
      const dx = d.x - px;
      ctx.beginPath();
      ctx.arc(dx, d.y, d.r, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      // Lantern pinnacle
      ctx.fillRect(dx - 8, d.y - d.r - 24, 16, 26);
      ctx.beginPath();
      ctx.moveTo(dx - 11, d.y - d.r - 24);
      ctx.lineTo(dx + 11, d.y - d.r - 24);
      ctx.lineTo(dx, d.y - d.r - 40);
      ctx.closePath();
      ctx.fill();
    }

    // Distant bell tower (campanile)
    const tx = 420 - px;
    ctx.fillRect(tx, 390, 34, 175);
    ctx.fillStyle = "rgba(148, 120, 88, 0.45)";
    ctx.fillRect(tx - 3, 386, 40, 8);
    ctx.restore();
  }

  function drawClassicalColonnade() {
    const px = camera.x * 0.36;
    ctx.save();

    for (let i = 0; i < classicalPillars.length; i += 1) {
      const pillar = classicalPillars[i];
      const x = pillar.x - px;
      const topY = 175;
      const baseY = 695;
      const pw = 44;

      if (x + 360 < 0 || x - 80 > CONFIG.logicalWidth) {
        continue;
      }

      // Fresco arch wall spanning to the next pillar
      if (i < classicalPillars.length - 1) {
        const nextX = classicalPillars[i + 1].x - px;
        const archMidX = (x + pw + nextX) * 0.5;
        const archSpan = nextX - (x + pw);
        const archRadius = archSpan * 0.5;

        // Warm ochre fresco plaster backdrop
        ctx.fillStyle = "rgba(196, 162, 118, 0.24)";
        ctx.fillRect(x + pw, topY + 26, archSpan, baseY - (topY + 26));

        // Decorative terracotta fresco arch band
        ctx.strokeStyle = "rgba(166, 87, 59, 0.30)";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(archMidX, topY + 145, archRadius - 12, Math.PI, 0, false);
        ctx.stroke();

        // Subtle medallion motif inside the fresco arch
        ctx.fillStyle = "rgba(183, 141, 75, 0.22)";
        ctx.beginPath();
        ctx.arc(archMidX, topY + 115, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fluted classical pillar shaft
      ctx.fillStyle = "rgba(218, 202, 174, 0.52)";
      ctx.fillRect(x, topY, pw, baseY - topY);

      ctx.strokeStyle = "rgba(120, 96, 68, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 11, topY + 18);
      ctx.lineTo(x + 11, baseY);
      ctx.moveTo(x + 22, topY + 18);
      ctx.lineTo(x + 22, baseY);
      ctx.moveTo(x + 33, topY + 18);
      ctx.lineTo(x + 33, baseY);
      ctx.stroke();

      // Pillar capital (top molding)
      ctx.fillStyle = "rgba(232, 220, 198, 0.65)";
      ctx.fillRect(x - 8, topY - 12, pw + 16, 14);
      ctx.fillStyle = "rgba(154, 128, 96, 0.52)";
      ctx.fillRect(x - 4, topY + 2, pw + 8, 6);
    }

    ctx.restore();
  }

  function drawChasmMist() {
    const grad = ctx.createLinearGradient(0, CONFIG.logicalHeight - 150, 0, CONFIG.logicalHeight);
    grad.addColorStop(0, "rgba(222, 198, 160, 0)");
    grad.addColorStop(1, "rgba(48, 34, 24, 0.52)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, CONFIG.logicalHeight - 150, CONFIG.logicalWidth, 150);
  }

  function drawDustMotes() {
    ctx.save();
    for (const m of dustMotes) {
      ctx.fillStyle = `rgba(255, 246, 214, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlatform(plat) {
    const x = Math.round(plat.x - camera.x);
    const y = Math.round(plat.y);

    if (x + plat.w < -20 || x > CONFIG.logicalWidth + 20) {
      return;
    }

    ctx.save();

    // Soft architectural drop shadow
    ctx.fillStyle = "rgba(44, 30, 18, 0.24)";
    ctx.fillRect(x + 4, y + 6, plat.w, plat.h);

    if (plat.style === "crumble") {
      if (plat.broken) {
        ctx.save();
        ctx.strokeStyle = "rgba(183, 141, 75, 0.25)";
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x, y, plat.w, plat.h);
        ctx.restore();
        return;
      }
      const ratio = plat.crumbling ? clamp(plat.crumbleTimer / 2.0, 0, 1) : 1;
      const shakeX = plat.crumbling ? (Math.random() - 0.5) * (1 - ratio) * 7 : 0;
      const sx = x + shakeX;
      ctx.save();
      ctx.fillStyle = plat.crumbling ? "#8f6d52" : "#b89f7d";
      ctx.fillRect(sx, y, plat.w, plat.h);
      ctx.fillStyle = plat.crumbling ? "#d96b43" : "#d9be8b";
      ctx.fillRect(sx, y, plat.w * ratio, 5);
      // Cracks warning
      ctx.strokeStyle = "rgba(44, 28, 18, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx + plat.w * 0.28, y + 4);
      ctx.lineTo(sx + plat.w * 0.36, y + plat.h - 2);
      ctx.moveTo(sx + plat.w * 0.68, y + 3);
      ctx.lineTo(sx + plat.w * 0.62, y + plat.h - 2);
      ctx.stroke();
      ctx.strokeStyle = "#4d3522";
      ctx.lineWidth = 2;
      ctx.strokeRect(sx, y, plat.w, plat.h);
      if (plat.crumbling) {
        const label = `${Math.max(0, plat.crumbleTimer).toFixed(1)}s`;
        ctx.font = "bold 12px Courier New, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#241811";
        ctx.fillRect(sx + plat.w * 0.5 - 22, y - 24, 44, 18);
        ctx.strokeStyle = ratio < 0.35 ? "#ff7b54" : "#f0c27b";
        ctx.lineWidth = 1.25;
        ctx.strokeRect(sx + plat.w * 0.5 - 22, y - 24, 44, 18);
        ctx.fillStyle = ratio < 0.35 ? "#ff9b7a" : "#f7e7bf";
        ctx.fillText(label, sx + plat.w * 0.5, y - 11);
      }
      ctx.restore();
      return;
    }

    if (plat.style === "timber") {
      // Wooden scaffold plank deck
      ctx.fillStyle = PALETTE.timberLight;
      ctx.fillRect(x, y, plat.w, plat.h);
      ctx.fillStyle = PALETTE.timberDark;
      ctx.fillRect(x, y + plat.h - 5, plat.w, 5);

      // Diagonal support brackets beneath the bridge
      ctx.strokeStyle = PALETTE.timberDark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 12, y + plat.h);
      ctx.lineTo(x + 28, y + plat.h + 22);
      ctx.moveTo(x + plat.w - 12, y + plat.h);
      ctx.lineTo(x + plat.w - 28, y + plat.h + 22);
      ctx.stroke();

      // Plank seams & iron rivets
      ctx.strokeStyle = "rgba(58, 38, 22, 0.55)";
      ctx.lineWidth = 1.5;
      for (let bx = x + 36; bx < x + plat.w; bx += 36) {
        ctx.beginPath();
        ctx.moveTo(bx, y);
        ctx.lineTo(bx, y + plat.h);
        ctx.stroke();
      }
      ctx.strokeStyle = "#3f2a18";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, plat.w, plat.h);
      ctx.restore();
      return;
    }

    // Main stone block body
    ctx.fillStyle = PALETTE.stoneBase;
    ctx.fillRect(x, y, plat.w, plat.h);

    // Travertine top cornice highlight
    ctx.fillStyle = PALETTE.stoneTop;
    ctx.fillRect(x, y, plat.w, Math.min(8, plat.h));

    // Terracotta accent band on cornice platforms
    if (plat.style === "cornice") {
      ctx.fillStyle = PALETTE.stoneAccent;
      ctx.fillRect(x, y + 8, plat.w, 4);

      // Decorative stone corbel brackets under cornice ledges
      ctx.fillStyle = PALETTE.stoneShadow;
      for (let cx = x + 18; cx < x + plat.w - 18; cx += 48) {
        ctx.fillRect(cx - 5, y + plat.h, 10, 7);
      }
    }

    // Lower shadow lip
    ctx.fillStyle = PALETTE.stoneShadow;
    ctx.fillRect(x, y + plat.h - 6, plat.w, 6);

    // Masonry joint lines
    ctx.strokeStyle = PALETTE.stoneMortar;
    ctx.lineWidth = 1.25;
    const blockW = plat.style === "pier" ? 72 : 54;
    for (let bx = x + blockW; bx < x + plat.w; bx += blockW) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 8);
      ctx.lineTo(bx, y + plat.h);
      ctx.stroke();
    }

    if (plat.style === "pier") {
      for (let by = y + 36; by < y + plat.h; by += 36) {
        ctx.beginPath();
        ctx.moveTo(x, by);
        ctx.lineTo(x + plat.w, by);
        ctx.stroke();
      }
    }

    // Outer crisp ink border
    ctx.strokeStyle = "#5b4832";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, plat.w, plat.h);

    ctx.restore();
  }

  function drawDust() {
    ctx.save();
    for (const p of dustParticles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.48;
      ctx.fillStyle = `rgba(235, 224, 202, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x - camera.x, p.y, p.radius * (1 - (p.life / p.maxLife) * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer() {
    const px = Math.round(player.x - camera.x);
    const py = Math.round(player.y);
    const cx = px + player.w * 0.5;
    const isMoving = player.state === "run";
    const bob = isMoving
      ? Math.abs(Math.sin(player.animTime)) * -3
      : player.state === "idle"
      ? Math.sin(player.animTime) * 1.1
      : 0;
    const legSwing = isMoving
      ? Math.sin(player.animTime) * 6.5
      : player.state === "jump"
      ? 4
      : player.state === "fall"
      ? -3
      : 0;
    const lean = isMoving ? clamp(player.vx / CONFIG.moveSpeed, -1, 1) * 0.08 * player.facing : 0;

    ctx.save();

    // Ground contact shadow
    if (player.grounded) {
      ctx.fillStyle = "rgba(44, 30, 18, 0.25)";
      ctx.beginPath();
      ctx.ellipse(cx, py + player.h, 16 * player.scaleX, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pivot at player's feet for natural squash & stretch
    ctx.translate(cx, py + player.h + bob);
    ctx.scale(player.facing * player.scaleX, player.scaleY);
    ctx.rotate(lean);
    ctx.translate(0, -player.h);

    // Boots / legs
    ctx.fillStyle = "#3f2e22";
    ctx.fillRect(-9 + legSwing * 0.65, 39, 7, 15);
    ctx.fillRect(2 - legSwing * 0.65, 39, 7, 15);

    // Cream tunic
    ctx.fillStyle = PALETTE.playerTunic;
    ctx.fillRect(-10, 18, 20, 23);

    // Renaissance terracotta cloak with dynamic sway
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(-12, 17);
    ctx.lineTo(10, 17);
    ctx.lineTo(12, 37);
    ctx.lineTo(-14 - player.cloakSway, 41);
    ctx.closePath();
    ctx.fill();

    // Cloak trim & brass clasp
    ctx.fillStyle = PALETTE.playerCloakShade;
    ctx.beginPath();
    ctx.moveTo(-13 - player.cloakSway * 0.85, 36);
    ctx.lineTo(-1, 36);
    ctx.lineTo(-1, 41);
    ctx.lineTo(-14 - player.cloakSway, 41);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.brassLight;
    ctx.beginPath();
    ctx.arc(5, 22, 3, 0, Math.PI * 2);
    ctx.fill();

    // Carried brass theodolite instrument hint
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(6, 25, 11, 5);
    ctx.fillStyle = PALETTE.brassLight;
    ctx.fillRect(14, 24, 4, 7);

    // Head
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(0, 10, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = "#2b1f17";
    ctx.beginPath();
    ctx.arc(4, 9.5, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Artisan beret / cap
    ctx.fillStyle = PALETTE.playerHair;
    ctx.beginPath();
    ctx.ellipse(-1, 3, 11.5, 5.5, -0.1, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-11, 2, 21, 3);

    ctx.restore();
  }

  function drawBridges() {
    for (const b of bridges) {
      const x = Math.round(b.x - camera.x);
      const y = Math.round(b.y);
      if (x + b.w < -40 || x > CONFIG.logicalWidth + 40) continue;

      ctx.save();
      if (b.progress <= 0.02) {
        // Subtle dashed ghost outline showing where the mosaic bridge will appear
        ctx.strokeStyle = "rgba(183, 141, 75, 0.35)";
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, b.w, b.h);
        ctx.restore();
        continue;
      }

      const activeW = b.w * b.progress;
      ctx.globalAlpha = 0.35 + 0.65 * b.progress;

      // Glowing turquoise-gold plaster-mosaic aura
      ctx.fillStyle = "rgba(74, 214, 198, 0.25)";
      ctx.fillRect(x - 4, y - 5, activeW + 8, b.h + 10);

      // Bridge slab
      ctx.fillStyle = "#2f7c78";
      ctx.fillRect(x, y, activeW, b.h);
      ctx.fillStyle = "#8ce8dd";
      ctx.fillRect(x, y, activeW, 5);

      // Mosaic tile inlays
      ctx.strokeStyle = PALETTE.brassLight;
      ctx.lineWidth = 1.5;
      for (let tx = x + 28; tx < x + activeW; tx += 28) {
        ctx.beginPath();
        ctx.moveTo(tx, y + 4);
        ctx.lineTo(tx, y + b.h - 2);
        ctx.stroke();
      }
      ctx.strokeRect(x, y, activeW, b.h);
      ctx.restore();
    }
  }

  function drawNodeConnections() {
    if (targetNodes.length < 2) return;
    ctx.save();
    for (let i = 0; i < targetNodes.length - 1; i += 1) {
      const a = targetNodes[i];
      const b = targetNodes[i + 1];
      if (!a.lit || !b.lit) continue;
      const ax = a.x - camera.x;
      const bx = b.x - camera.x;
      ctx.strokeStyle = "rgba(123, 232, 220, 0.36)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ax, a.y);
      ctx.quadraticCurveTo((ax + bx) * 0.5, Math.min(a.y, b.y) - 55, bx, b.y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(247, 231, 191, 0.85)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTargetNodes() {
    for (const n of targetNodes) {
      const x = Math.round(n.x - camera.x);
      const y = Math.round(n.y);
      if (x < -60 || x > CONFIG.logicalWidth + 60) continue;

      ctx.save();
      // Pulsing halo when lit
      if (n.lit) {
        const glowR = n.r + 12 + Math.sin(n.pulse) * 5;
        const grad = ctx.createRadialGradient(x, y, 4, x, y, glowR);
        grad.addColorStop(0, "rgba(140, 248, 235, 0.85)");
        grad.addColorStop(1, "rgba(74, 214, 198, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer ornate brass mosaic ring
      ctx.fillStyle = n.lit ? "#2b6e6a" : "#5a4632";
      ctx.beginPath();
      ctx.arc(x, y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = n.lit ? "#f7e3a2" : PALETTE.brass;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner diamond gem core
      ctx.fillStyle = n.lit ? "#9ffaf0" : "#b89668";
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x, y + 10);
      ctx.lineTo(x - 10, y);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawTheodolites() {
    for (const t of theodolites) {
      const x = Math.round(t.x - camera.x);
      const baseY = Math.round(t.y);
      const pivotY = baseY + t.pivotOffsetY;
      if (x < -120 || x > CONFIG.logicalWidth + 120) continue;

      ctx.save();

      // Laser beam
      const endX = (t.beamEndX ?? x) - camera.x;
      const endY = t.beamEndY ?? pivotY;
      ctx.lineCap = "round";
      ctx.strokeStyle = t.aligned
        ? "rgba(116, 247, 232, 0.42)"
        : "rgba(255, 215, 110, 0.28)";
      ctx.lineWidth = t.aligned ? 12 : 8;
      ctx.beginPath();
      ctx.moveTo(x, pivotY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.strokeStyle = t.aligned ? "#d8fffb" : "#fff1b8";
      ctx.lineWidth = t.aligned ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(x, pivotY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      // Brass tripod legs
      ctx.strokeStyle = "#4d351c";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 18, baseY);
      ctx.lineTo(x, pivotY + 6);
      ctx.lineTo(x + 18, baseY);
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, pivotY + 6);
      ctx.stroke();

      // Mosaic degree arc behind pivot
      ctx.strokeStyle =
        activeTheodolite === t
          ? "rgba(245, 218, 128, 0.8)"
          : "rgba(183, 141, 75, 0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, pivotY, 26, t.minAngle, t.maxAngle);
      ctx.stroke();

      // Rotating brass telescope sight
      ctx.translate(x, pivotY);
      ctx.rotate(t.angle);
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-10, -5, 28, 10);
      ctx.fillStyle = PALETTE.brassLight;
      ctx.fillRect(14, -7, 8, 14);
      ctx.fillStyle = t.aligned ? "#8cfaf0" : "#ffd97a";
      ctx.beginPath();
      ctx.arc(22, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Floating interaction prompt
      if (nearbyTheodolite === t || activeTheodolite === t) {
        ctx.save();
        const label =
          activeTheodolite === t ? "A/D Aim • E Exit" : "[E] Sight";
        ctx.font = "bold 12px Georgia, serif";
        const tw = ctx.measureText(label).width + 16;
        const bx = x - tw * 0.5;
        const by = pivotY - 46;
        ctx.fillStyle = "rgba(40, 29, 22, 0.88)";
        ctx.fillRect(bx, by, tw, 22);
        ctx.strokeStyle = t.aligned ? "#8ce8dd" : PALETTE.brass;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, tw, 22);
        ctx.fillStyle = "#f3e6cc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x, by + 11);
        ctx.restore();
      }
    }
  }

  function drawExitDoor() {
    const x = Math.round(exitDoor.x - camera.x);
    const y = Math.round(exitDoor.y);
    const w = exitDoor.w;
    const h = exitDoor.h;
    if (x + w < -40 || x > CONFIG.logicalWidth + 40) return;

    ctx.save();
    // Warm sanctuary glow behind the archway
    const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 8, x + w * 0.5, y + h * 0.45, 68);
    glow.addColorStop(0, "rgba(255, 232, 160, 0.55)");
    glow.addColorStop(1, "rgba(255, 232, 160, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.45, 68, 0, Math.PI * 2);
    ctx.fill();

    // Stone archway frame
    ctx.fillStyle = "#5b4832";
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 28, w * 0.5 + 8, Math.PI, 0, false);
    ctx.lineTo(x + w + 8, y + h);
    ctx.lineTo(x - 8, y + h);
    ctx.closePath();
    ctx.fill();

    // Golden portal interior
    ctx.fillStyle = "#e8c477";
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 28, w * 0.5 - 2, Math.PI, 0, false);
    ctx.lineTo(x + w - 2, y + h);
    ctx.lineTo(x + 2, y + h);
    ctx.closePath();
    ctx.fill();

    // Inner recessed dark wood trim
    ctx.strokeStyle = "#8a6232";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Exit label above arch
    ctx.font = "bold 12px Georgia, serif";
    ctx.fillStyle = "#f3e6cc";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", x + w * 0.5, y - 16);
    ctx.restore();
  }

  function drawSparks() {
    ctx.save();
    for (const s of sparkParticles) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x - camera.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTutorialOverlay() {
    ctx.save();

    // Soft celebratory flash when the laser locks onto the target
    if (alignmentFlash > 0) {
      ctx.fillStyle = `rgba(140, 248, 235, ${(alignmentFlash * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, CONFIG.logicalWidth, CONFIG.logicalHeight);
    }

    // Compact puzzle checklist in top-left corner
    const aligned = theodolites.some((t) => t.aligned);
    const crossed = player.x >= 1220;
    const steps = [
      { done: player.x > 820, text: "Reach the theodolite" },
      { done: aligned, text: "Press E & align laser to target" },
      { done: crossed, text: "Cross the laser viaduct" },
      { done: levelComplete, text: "Enter the sunlit exit" },
    ];
    ctx.fillStyle = "rgba(38, 27, 20, 0.78)";
    ctx.fillRect(16, 16, 232, 94);
    ctx.strokeStyle = "rgba(183, 141, 75, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, 232, 94);
    ctx.font = "12px Georgia, serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let i = 0; i < steps.length; i += 1) {
      const st = steps[i];
      ctx.fillStyle = st.done ? "#8ce8dd" : "#d9be8b";
      ctx.fillText(`${st.done ? "✓" : "○"}  ${st.text}`, 28, 34 + i * 20);
    }

    // Diegetic in-world signposts along Level 1
    const hints = [
      { x: 185, y: 455, text: "A / D to Walk" },
      { x: 505, y: 445, text: "Space to Jump" },
      { x: 965, y: 455, text: "Press E • Align with Node" },
      { x: 1330, y: 445, text: "Cross & Enter Exit" },
    ];
    ctx.font = "bold 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const h of hints) {
      const sx = h.x - camera.x;
      if (sx < -120 || sx > CONFIG.logicalWidth + 120) continue;
      const tw = ctx.measureText(h.text).width + 18;
      ctx.fillStyle = "rgba(40, 29, 22, 0.72)";
      ctx.fillRect(sx - tw * 0.5, h.y - 13, tw, 26);
      ctx.strokeStyle = "rgba(183, 141, 75, 0.65)";
      ctx.lineWidth = 1.25;
      ctx.strokeRect(sx - tw * 0.5, h.y - 13, tw, 26);
      ctx.fillStyle = "#f3e6cc";
      ctx.fillText(h.text, sx, h.y);
    }

    // Welcome banner fading smoothly after a few seconds
    if (welcomeTimer > 0 && !levelComplete) {
      const alpha = Math.min(1, welcomeTimer / 1.2);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(38, 27, 20, 0.84)";
      ctx.fillRect(CONFIG.logicalWidth * 0.5 - 240, 26, 480, 68);
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 2;
      ctx.strokeRect(CONFIG.logicalWidth * 0.5 - 240, 26, 480, 68);
      ctx.fillStyle = "#f3e6cc";
      ctx.font = "bold 20px Georgia, serif";
      ctx.fillText("Level 1: The Calm Scaffold", CONFIG.logicalWidth * 0.5, 50);
      ctx.fillStyle = "#d9be8b";
      ctx.font = "13px Georgia, serif";
      ctx.fillText("Move, jump, and align the theodolite to cross to the sunlit door.", CONFIG.logicalWidth * 0.5, 74);
    }

    // Level Complete state is presented via the HTML Renaissance modal overlay
    ctx.restore();
  }

  function render() {
    drawSkyAndGrid();
    drawDistantDomes();
    drawBackgroundDome();
    drawClassicalColonnade();

    for (const tower of scaffoldingTowers) {
      drawScaffoldingTower(tower);
    }

    drawChasmMist();
    drawBridges();

    for (const plat of platforms) {
      drawPlatform(plat);
    }

    drawPlasterHazards();
    drawExitDoor();
    drawNodeConnections();
    drawTargetNodes();
    drawTheodolites();
    drawDustMotes();
    drawDust();
    drawSparks();
    drawPlayer();
    drawTutorialOverlay();
  }

  // ---------------------------------------------------------------------------
  // Main Loop & Initialization
  // ---------------------------------------------------------------------------
  function gameLoop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const rawDelta = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(rawDelta, CONFIG.fixedDeltaClamp);

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  function init() {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    if (pauseBtn) pauseBtn.addEventListener("click", () => setPaused(!isPaused));
    if (resumeBtn) resumeBtn.addEventListener("click", () => setPaused(false));
    if (restartBtn) restartBtn.addEventListener("click", resetPlayer);
    if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", resetPlayer);
    if (replayBtn) replayBtn.addEventListener("click", resetPlayer);
    if (loseRetryBtn) loseRetryBtn.addEventListener("click", resetPlayer);
    if (nextLevelBtn) {
      nextLevelBtn.addEventListener("click", () => {
        if (currentLevelIndex < LEVEL_DEFS.length - 1) {
          loadLevel(currentLevelIndex + 1);
        } else if (nextLevelNotice) {
          nextLevelNotice.classList.remove("hidden");
        }
      });
    }
    loadLevel(0);
    requestAnimationFrame(gameLoop);
  }

  init();
})();
