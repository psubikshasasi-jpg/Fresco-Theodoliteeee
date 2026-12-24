(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Configuration & Palette (Renaissance Fresco / Architectural Draft)
  // ---------------------------------------------------------------------------
  const CONFIG = {
    logicalWidth: 1280,
    logicalHeight: 720,
    worldWidth: 2200,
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
  const resetBtn = document.getElementById("resetBtn");

  const input = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpBufferTimer: 0,
  };

  const SPAWN = { x: 140, y: 470 };

  const player = {
    x: SPAWN.x,
    y: SPAWN.y,
    w: 34,
    h: 54,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyoteTimer: 0,
    animTime: 0,
  };

  const camera = {
    x: 0,
    y: 0,
  };

  // Single foundation test chamber with stone terraces & cornice ledges
  const platforms = [
    // Main courtyard floor
    { x: 0, y: 610, w: 2200, h: 110, style: "floor" },

    // Left starting portico steps
    { x: 90, y: 548, w: 180, h: 28, style: "cornice" },
    { x: 340, y: 490, w: 190, h: 30, style: "stone" },
    { x: 590, y: 420, w: 210, h: 32, style: "cornice" },

    // Central nave balcony
    { x: 860, y: 350, w: 260, h: 36, style: "stone" },
    { x: 760, y: 515, w: 150, h: 26, style: "cornice" },

    // Right dome gallery ascent
    { x: 1200, y: 440, w: 190, h: 30, style: "stone" },
    { x: 1450, y: 370, w: 220, h: 32, style: "cornice" },
    { x: 1740, y: 480, w: 200, h: 30, style: "stone" },
    { x: 1960, y: 548, w: 180, h: 28, style: "cornice" },
  ];

  // Background dome arches & scaffolding towers (parallax layer)
  const scaffoldingTowers = [
    { x: 260, w: 96, topY: 160 },
    { x: 690, w: 112, topY: 120 },
    { x: 1180, w: 108, topY: 145 },
    { x: 1640, w: 96, topY: 175 },
  ];

  let lastTimestamp = 0;

  // ---------------------------------------------------------------------------
  // Utility & Input Functions
  // ---------------------------------------------------------------------------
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

  function resetPlayer() {
    player.x = SPAWN.x;
    player.y = SPAWN.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = false;
    player.coyoteTimer = 0;
    input.jumpBufferTimer = 0;
  }

  function handleKeyDown(event) {
    const code = event.code;
    if (code === "ArrowLeft" || code === "KeyA") {
      input.left = true;
    } else if (code === "ArrowRight" || code === "KeyD") {
      input.right = true;
    } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      if (!input.jumpHeld) {
        input.jumpBufferTimer = CONFIG.jumpBufferDuration;
      }
      input.jumpHeld = true;
      event.preventDefault();
    } else if (code === "KeyR") {
      resetPlayer();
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
  function updatePlayer(dt) {
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    if (moveDir !== 0) {
      player.facing = moveDir;
      const accel = player.grounded ? CONFIG.groundAccel : CONFIG.airAccel;
      player.vx += moveDir * accel * dt;
      player.vx = clamp(player.vx, -CONFIG.moveSpeed, CONFIG.moveSpeed);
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
    }

    // Gravity
    player.vy = Math.min(player.vy + CONFIG.gravity * dt, CONFIG.maxFallSpeed);

    // Horizontal move & collision resolution
    player.x += player.vx * dt;
    player.x = clamp(player.x, 0, CONFIG.worldWidth - player.w);

    for (const plat of platforms) {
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
    player.grounded = false;
    player.y += player.vy * dt;

    for (const plat of platforms) {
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

    // Safety reset if fallen below world
    if (player.y > CONFIG.worldHeight + 120) {
      resetPlayer();
    }

    // Advance subtle walk/idle animation clock
    if (Math.abs(player.vx) > 12 && player.grounded) {
      player.animTime += dt * 11;
    } else {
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
  }

  function update(dt) {
    updatePlayer(dt);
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

  function drawPlatform(plat) {
    const x = Math.round(plat.x - camera.x);
    const y = Math.round(plat.y);

    if (x + plat.w < -20 || x > CONFIG.logicalWidth + 20) {
      return;
    }

    ctx.save();

    // Soft architectural drop shadow
    ctx.fillStyle = "rgba(44, 30, 18, 0.22)";
    ctx.fillRect(x + 4, y + 6, plat.w, plat.h);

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
    }

    // Lower shadow lip
    ctx.fillStyle = PALETTE.stoneShadow;
    ctx.fillRect(x, y + plat.h - 6, plat.w, 6);

    // Masonry joint lines
    ctx.strokeStyle = PALETTE.stoneMortar;
    ctx.lineWidth = 1.25;
    const blockW = plat.style === "floor" ? 88 : 56;
    for (let bx = x + blockW; bx < x + plat.w; bx += blockW) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 8);
      ctx.lineTo(bx, y + plat.h);
      ctx.stroke();
    }

    if (plat.style === "floor") {
      ctx.beginPath();
      ctx.moveTo(x, y + 40);
      ctx.lineTo(x + plat.w, y + 40);
      ctx.moveTo(x, y + 74);
      ctx.lineTo(x + plat.w, y + 74);
      ctx.stroke();
    }

    // Outer crisp ink border
    ctx.strokeStyle = "#5b4832";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, plat.w, plat.h);

    ctx.restore();
  }

  function drawPlayer() {
    const px = Math.round(player.x - camera.x);
    const py = Math.round(player.y);
    const cx = px + player.w * 0.5;
    const isMoving = Math.abs(player.vx) > 12 && player.grounded;
    const bob = isMoving ? Math.sin(player.animTime) * 2.5 : Math.sin(player.animTime) * 0.8;
    const legSwing = isMoving ? Math.sin(player.animTime) * 6 : 0;

    ctx.save();

    // Ground contact shadow
    if (player.grounded) {
      ctx.fillStyle = "rgba(44, 30, 18, 0.25)";
      ctx.beginPath();
      ctx.ellipse(cx, py + player.h, 16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(cx, py + bob);
    ctx.scale(player.facing, 1);

    // Boots / legs
    ctx.fillStyle = "#3f2e22";
    ctx.fillRect(-9 + legSwing * 0.6, 39, 7, 15);
    ctx.fillRect(2 - legSwing * 0.6, 39, 7, 15);

    // Cream tunic
    ctx.fillStyle = PALETTE.playerTunic;
    ctx.fillRect(-10, 18, 20, 23);

    // Renaissance terracotta cloak
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(-12, 17);
    ctx.lineTo(10, 17);
    ctx.lineTo(12, 37);
    ctx.lineTo(-14, 41);
    ctx.closePath();
    ctx.fill();

    // Cloak trim & brass clasp
    ctx.fillStyle = PALETTE.playerCloakShade;
    ctx.fillRect(-14, 36, 12, 5);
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

  function render() {
    drawSkyAndGrid();
    drawBackgroundDome();

    for (const tower of scaffoldingTowers) {
      drawScaffoldingTower(tower);
    }

    for (const plat of platforms) {
      drawPlatform(plat);
    }

    drawPlayer();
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
    if (resetBtn) {
      resetBtn.addEventListener("click", resetPlayer);
    }
    requestAnimationFrame(gameLoop);
  }

  init();
})();
