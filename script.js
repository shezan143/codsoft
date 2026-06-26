const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = 800;
canvas.height = 500;

let ball, fielders, particles, score, swingCount, lastSwing, time;
let currentSwingType = 0;
let phase = "idle";
let phaseTimer = 0;
let activeStates = []; // tracks which flowchart states are currently active

// ── State machine node IDs for highlighting ───────────────────────────────
// Maps phase+swing → array of flow-box element IDs to highlight
const STATE_MAP = {
  "1_blue_throw":     ["sm1-idle"],
  "1_batter_hit":     ["sm1-chase"],
  "1_chasing":        ["sm1-chase"],
  "1_throw_back":     ["sm1-catch"],
  "1_returning_blue": ["sm1-throw"],
  "1_idle":           ["sm1-throw"],
  "2_blue_throw":     ["sm2-idle"],
  "2_batter_hit":     ["sm2-chase"],
  "2_chasing":        ["sm2-catch"],
  "2_throw_back":     ["sm2-catch"],
  "2_celebrate":      ["sm2-celebrate"],
  "2_idle":           ["sm2-celebrate"],
  "3_blue_throw":     ["sm3-idle"],
  "3_batter_hit":     ["sm3-chase"],
  "3_chasing":        ["sm3-catch"],
  "3_celebrate":      ["sm3-celebrate"],
  "3_idle":           ["sm3-celebrate"],
};

function highlightStates() {
  // Clear all highlights
  document.querySelectorAll(".flow-box").forEach(el => el.classList.remove("active-state"));
  if (currentSwingType === 0) return;
  const key = `${currentSwingType}_${phase}`;
  const ids = STATE_MAP[key] || [];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add("active-state");
  });
}

function showShotStateMachine(shot) {
  // Show only the selected shot's state machine column, hide others + full view
  document.getElementById("sm-full").style.display    = shot === 0 ? "block" : "none";
  document.getElementById("sm-shot1").style.display   = shot === 1 ? "block" : "none";
  document.getElementById("sm-shot2").style.display   = shot === 2 ? "block" : "none";
  document.getElementById("sm-shot3").style.display   = shot === 3 ? "block" : "none";
}

function init() {
  ball = { x: 400, y: 420, vx: 0, vy: 0, active: false, landed: false, throwingTo: null, bounced: false };
  particles = [];
  score = 0;
  swingCount = 0;
  lastSwing = "";
  time = 0;
  phase = "idle";
  phaseTimer = 0;
  currentSwingType = 0;
  showShotStateMachine(0);
  highlightStates();

  fielders = [
    { x: 150, y: 220, startX: 150, startY: 220, targetX: 150, targetY: 220,
      state: "idle", color: "#FFD700", name: "YELLOW", celebrating: false },
    { x: 400, y: 130, startX: 400, startY: 130, targetX: 400, targetY: 130,
      state: "idle", color: "#00FFFF", name: "BLUE", celebrating: false },
    { x: 650, y: 220, startX: 650, startY: 220, targetX: 650, targetY: 220,
      state: "idle", color: "#FF4444", name: "RED", celebrating: false },
  ];
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 1.0,
      color
    });
  }
}

function resetFielders() {
  fielders.forEach(f => {
    f.x = f.startX; f.y = f.startY;
    f.targetX = f.startX; f.targetY = f.startY;
    f.state = "idle"; f.celebrating = false;
  });
}

function moveTo(obj, tx, ty, speed) {
  let dx = tx - obj.x;
  let dy = ty - obj.y;
  let dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > speed) {
    obj.x += (dx / dist) * speed;
    obj.y += (dy / dist) * speed;
    return false;
  } else {
    obj.x = tx; obj.y = ty;
    return true;
  }
}

function swing(type) {
  currentSwingType = type;
  swingCount++;
  particles = [];
  // FIX #7/#8: Animate reset before starting next shot
  phase = "resetting";
  phaseTimer = 0;
  showShotStateMachine(type);

  if (type === 1) lastSwing = "LINE DRIVE 💨";
  if (type === 2) lastSwing = "GAP SHOT 🎯";
  if (type === 3) lastSwing = "DEFENSIVE BUNT 🏏";
}

// Called after reset animation completes — actually starts the shot
function startShot(type) {
  resetFielders();
  phase = "blue_throw";
  phaseTimer = 0;

  ball.x = fielders[1].x;
  ball.y = fielders[1].y;
  ball.landed = false;
  ball.active = true;
  ball.throwingTo = "batter";
  ball.bounced = false;
  fielders[1].state = "throwing";

  let dx = 400 - ball.x;
  let dy = 420 - ball.y;
  let dist = Math.sqrt(dx * dx + dy * dy);
  ball.vx = (dx / dist) * 6;
  ball.vy = (dy / dist) * 6;

  highlightStates();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "1") swing(1);
  if (e.key === "2") swing(2);
  if (e.key === "3") swing(3);
});

document.getElementById("resetBtn").onclick = () => init();

function distanceBetween(ax, ay, bx, by) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

const LAND = {
  1: { x: 175, y: 240 },
  2: { x: 290, y: 175 },
  3: { x: 500, y: 310 }, // FIX #5: Bunt lands close, low arc — fielder intercepts
};

const BOUNCE_PT = { x: 320, y: 390 };

// ── Celebration helper (same as Shot 3 style) ─────────────────────────────
function triggerCelebration(catcher, catcherIdx) {
  catcher.state = "CAUGHT! ✅";
  catcher.x = catcher.targetX; catcher.y = catcher.targetY;
  ball.x = catcher.x; ball.y = catcher.y;
  score += 10;
  spawnParticles(catcher.x, catcher.y, catcher.color, 25);
  catcher.celebrating = true;
  phase = "celebrate";
  phaseTimer = 0;

  // All other fielders run to catcher to celebrate
  fielders.forEach((f, i) => {
    if (i !== catcherIdx) {
      f.celebrating = true;
      f.state = "chasing";
      // Spread them slightly around the catcher
      let offset = (i === 0) ? -50 : 50;
      f.targetX = catcher.x + offset;
      f.targetY = catcher.y + 10;
      spawnParticles(f.x, f.y, f.color, 15);
    }
  });
  highlightStates();
}

function update() {
  time += 0.05;
  phaseTimer += 0.05;

  // ── Phase: Reset animation before starting a new shot ─────────────────
  if (phase === "resetting") {
    // Move all fielders back to start positions smoothly
    let allHome = true;
    fielders.forEach(f => {
      let done = moveTo(f, f.startX, f.startY, 3.5);
      if (!done) allHome = false;
      f.celebrating = false;
      f.state = "idle";
    });
    ball.active = false;
    if (allHome || phaseTimer > 1.2) {
      startShot(currentSwingType);
    }
    return;
  }

  // ── Phase: Blue throws to batter ──────────────────────────────────────────
  if (phase === "blue_throw") {
    let arrived = moveTo(ball, 400, 420, 6);
    if (arrived) {
      fielders[1].state = "idle";
      phase = "batter_hit";
      phaseTimer = 0;
      highlightStates();

      let land = LAND[currentSwingType];

      if (currentSwingType === 1) {
        let frames = 28;
        let gravity = 0.18;
        let dx = BOUNCE_PT.x - 400;
        let dy = BOUNCE_PT.y - 420;
        let vy0 = (dy - 0.5 * gravity * frames * frames) / frames;
        ball.vx = dx / frames;
        ball.vy = vy0;
        ball.bounced = false;
        ball.landed = false;
        fielders[0].state = "chasing";
        fielders[0].targetX = land.x;
        fielders[0].targetY = land.y;

      } else if (currentSwingType === 2) {
        // FIX #3: Blue stops early (back from ball), not running all the way to catch spot
        let frames = 55;
        let gravity = 0.18;
        let dx = land.x - 400;
        let dy = land.y - 420;
        let vy0 = (dy - 0.5 * gravity * frames * frames) / frames;
        ball.vx = dx / frames;
        ball.vy = vy0;
        ball.landed = false;

        // Yellow chases to ball; Blue moves only partway (backup position)
        fielders[0].state = "chasing";
        fielders[0].targetX = land.x;
        fielders[0].targetY = land.y;
        // Blue: backup position — stays roughly halfway between start and ball
        fielders[1].state = "backing off";
        fielders[1].targetX = (fielders[1].startX + land.x) / 2 + 20;
        fielders[1].targetY = (fielders[1].startY + land.y) / 2 + 10;

      } else {
        // FIX #5: Shot 3 — low bunt arc, short distance
        let frames = 30;
        let gravity = 0.18;
        let dx = land.x - 400;
        let dy = land.y - 420;
        let vy0 = (dy - 0.5 * gravity * frames * frames) / frames;
        ball.vx = dx / frames;
        ball.vy = vy0;
        ball.landed = false;

        // Yellow intercepts the bunt — runs toward it; Blue stays put
        fielders[0].state = "chasing";
        fielders[0].targetX = land.x;
        fielders[0].targetY = land.y;
        // Blue doesn't need to move (stays near start)
        fielders[1].state = "idle";
        // Red also stays put (it's a bunt toward infield)
        fielders[2].state = "idle";
      }
    }
  }

  // ── Phase: Ball flying after hit ──────────────────────────────────────────
  if (phase === "batter_hit") {
    ball.vy += 0.18;
    ball.x += ball.vx;
    ball.y += ball.vy;

    let land = LAND[currentSwingType];

    if (currentSwingType === 1 && !ball.bounced) {
      let nearBounce = distanceBetween(ball.x, ball.y, BOUNCE_PT.x, BOUNCE_PT.y) < 14;
      let descending = ball.vy > 0;
      if (nearBounce && descending) {
        ball.x = BOUNCE_PT.x; ball.y = BOUNCE_PT.y;
        ball.bounced = true;
        spawnParticles(ball.x, ball.y, "#ffffff", 10);
        let frames = 35;
        let gravity = 0.18;
        let bdx = land.x - ball.x;
        let bdy = land.y - ball.y;
        ball.vx = bdx / frames;
        ball.vy = (bdy - 0.5 * gravity * frames * frames) / frames;
      }
    }

    if (currentSwingType === 1 && ball.bounced) {
      let nearLand = distanceBetween(ball.x, ball.y, land.x, land.y) < 14;
      let pastPeak  = ball.vy > 0 && ball.y >= land.y - 5;
      if (nearLand || pastPeak) {
        ball.x = land.x; ball.y = land.y;
        ball.vy = 0; ball.vx = 0;
        ball.landed = true;
        phase = "chasing";
        highlightStates();
      }
    }

    if (currentSwingType !== 1) {
      let nearLand = distanceBetween(ball.x, ball.y, land.x, land.y) < 14;
      let pastPeak  = ball.vy > 0 && ball.y >= land.y - 5;
      if (nearLand || pastPeak) {
        ball.x = land.x; ball.y = land.y;
        ball.vy = 0; ball.vx = 0;
        ball.landed = true;
        phase = "chasing";
        highlightStates();
      }
    }

    // Move fielders during ball flight
    if (currentSwingType === 2 || currentSwingType === 3) {
      fielders.forEach(f => {
        if (f.state === "chasing") moveTo(f, f.targetX, f.targetY, 2.5);
        if (f.state === "backing off") moveTo(f, f.targetX, f.targetY, 1.5);
      });
    }

    if (ball.x < 20)  { ball.x = 20;  ball.vx = 0; }
    if (ball.x > 780) { ball.x = 780; ball.vx = 0; }
    if (ball.y < 10)  { ball.y = 10;  ball.vy = 0; }
  }

  // ── Phase: Fielders chase ─────────────────────────────────────────────────
  if (phase === "chasing") {
    fielders.forEach(f => {
      if (f.state === "chasing") moveTo(f, f.targetX, f.targetY, 2.5);
      if (f.state === "backing off") {
        let done = moveTo(f, f.targetX, f.targetY, 1.5);
        if (done) f.state = "idle";
      }
    });

    // SHOT 1: Yellow catches → throws to Blue
    if (currentSwingType === 1) {
      let yellow = fielders[0];
      let d  = distanceBetween(yellow.x, yellow.y, ball.x, ball.y);
      let td = distanceBetween(yellow.x, yellow.y, yellow.targetX, yellow.targetY);
      if ((d < 35 || td < 8) && yellow.state === "chasing") {
        yellow.state = "CAUGHT! ✅";
        yellow.x = yellow.targetX; yellow.y = yellow.targetY;
        ball.x = yellow.x; ball.y = yellow.y;
        score += 10;
        spawnParticles(yellow.x, yellow.y, "#FFD700", 20);
        phase = "throw_back";
        highlightStates();
        setTimeout(() => {
          if (phase === "throw_back") {
            yellow.state = "idle";
            phase = "returning_blue";
            highlightStates();
          }
        }, 900);
      }
    }

    // SHOT 2: Yellow catches → FIX #4/#5: ALL celebrate near Yellow
    if (currentSwingType === 2) {
      let yellow = fielders[0];
      let blue   = fielders[1];
      let yd  = distanceBetween(yellow.x, yellow.y, ball.x, ball.y);
      let ytd = distanceBetween(yellow.x, yellow.y, yellow.targetX, yellow.targetY);
      if ((yd < 35 || ytd < 8) && yellow.state === "chasing") {
        // FIX #3: Blue stops moving when yellow is in position — already handled above
        // FIX #4/#6: Trigger celebration like Shot 3 (everyone runs to catcher)
        triggerCelebration(yellow, 0);
      }
    }

    // SHOT 3: Yellow (infield) intercepts bunt → all celebrate
    if (currentSwingType === 3) {
      let yellow = fielders[0];
      let d  = distanceBetween(yellow.x, yellow.y, ball.x, ball.y);
      let td = distanceBetween(yellow.x, yellow.y, yellow.targetX, yellow.targetY);
      if ((d < 35 || td < 8) && yellow.state === "chasing") {
        triggerCelebration(yellow, 0);
      }
    }
  }

  // ── Phase: Ball returning to Blue (Shot 1 only) ───────────────────────────
  if (phase === "returning_blue") {
    let blue = fielders[1];
    let arrived = moveTo(ball, blue.x, blue.y, 5);
    if (arrived) {
      ball.active = false;
      blue.state = "ball ✅";
      spawnParticles(blue.x, blue.y, "#00FFFF", 12);
      phase = "idle";
      highlightStates();
    }
  }

  // ── Phase: Celebrate ──────────────────────────────────────────────────────
  if (phase === "celebrate") {
    fielders.forEach(f => {
      if (f.celebrating && f.state === "chasing") {
        let done = moveTo(f, f.targetX, f.targetY, 2.5);
        if (done) f.state = "YAY 🎉";
      }
    });
    if (phaseTimer > 1) {
      // Spawn confetti around the catching fielder
      let catcher = currentSwingType === 2 ? fielders[0] : fielders[0];
      spawnParticles(
        catcher.x + (Math.random() - 0.5) * 80,
        catcher.y + (Math.random() - 0.5) * 40,
        ["#FFD700", "#00FFFF", "#FF4444", "#ffffff"][Math.floor(Math.random() * 4)],
        3
      );
    }
  }

  particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.022; });
  particles = particles.filter(p => p.life > 0);
}

function getSubtitle() {
  if (lastSwing === "") return "Press 1, 2 or 3 to play a shot!";
  if (currentSwingType === 1) {
    if (phase === "resetting")      return "⏳ Fielders resetting...";
    if (phase === "blue_throw")     return "🔵 Blue throws ball to batsman...";
    if (phase === "batter_hit" && !ball.bounced) return "🏏 Batsman hits! Ball flying LEFT... watch for the bounce!";
    if (phase === "batter_hit" && ball.bounced)  return "⬆️ Ball bounced! Rolling toward Yellow...";
    if (phase === "chasing" || phase === "throw_back") return "🟡 Yellow chasing... catches the ball!";
    if (phase === "returning_blue") return "🟡 Yellow throws ball back to 🔵 Blue!";
    if (phase === "idle")           return "🔵 Blue has the ball. Ready!";
  }
  if (currentSwingType === 2) {
    if (phase === "resetting")      return "⏳ Fielders resetting...";
    if (phase === "blue_throw")     return "🔵 Blue throws ball to batsman...";
    if (phase === "batter_hit")     return "🏏 Gap shot! Yellow chases — Blue holds backup position!";
    if (phase === "chasing")        return "🟡 Yellow gets there first! CAUGHT! Everyone celebrates!";
    if (phase === "celebrate")      return "🎉 Yellow catches it! 🔵 🔴 Everyone runs in to celebrate!";
    if (phase === "idle")           return "🎉 Great catch! Team celebrating!";
  }
  if (currentSwingType === 3) {
    if (phase === "resetting")      return "⏳ Fielders resetting...";
    if (phase === "blue_throw")     return "🔵 Blue throws ball to batsman...";
    if (phase === "batter_hit")     return "🏏 Defensive bunt! Low and short — Yellow intercepts!";
    if (phase === "chasing")        return "🟡 Yellow charges in on the bunt...";
    if (phase === "celebrate")      return "🟡 Yellow intercepts! 🔵 🔴 Everyone celebrates! 🎉";
    if (phase === "idle")           return "🎉 Perfect field! Team celebrates!";
  }
  return "";
}

function draw() {
  ctx.clearRect(0, 0, 800, 500);

  // Field
  ctx.fillStyle = "#2d8a1f";
  ctx.fillRect(0, 0, 800, 500);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.03)";
    ctx.fillRect(i * 100, 0, 100, 500);
  }

  // Boundary
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.arc(400, 500, 400, Math.PI, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);

  // Base lines
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(400, 440); ctx.lineTo(100, 160); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(400, 440); ctx.lineTo(700, 160); ctx.stroke();

  // HUD
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(0, 0, 800, 44);
  ctx.fillStyle = "#f5c518";
  ctx.font = "bold 20px Arial";
  ctx.textAlign = "left";
  ctx.fillText("⭐ " + score, 15, 29);
  ctx.fillStyle = "#00FFFF";
  ctx.textAlign = "center";
  ctx.fillText("SWINGS: " + swingCount, 400, 29);
  ctx.fillStyle = "#FF6B6B";
  ctx.textAlign = "right";
  ctx.fillText(lastSwing, 785, 29);
  ctx.textAlign = "left";

  // Particles
  particles.forEach(p => {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // Batter
  let bb = Math.sin(time * 2) * 1.5;
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(400, 413 + bb, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(390, 423 + bb, 20, 18);
  ctx.strokeStyle = "#f5c518";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(400, 420 + bb);
  ctx.lineTo(426, 410 + bb);
  ctx.stroke();

  // Ball
  if (ball.active) {
    ctx.shadowColor = "#ffdd00";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff0000";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 6, 0.3, 2.8);
    ctx.stroke();
  }

  // Fielders
  fielders.forEach(f => {
    let bob = f.celebrating ? Math.sin(time * 10) * 8 : Math.sin(time * 2) * 2;

    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 22, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.state === "chasing")  { ctx.shadowColor = f.color; ctx.shadowBlur = 22; }
    if (f.celebrating)          { ctx.shadowColor = "#ffffff"; ctx.shadowBlur = 30; }

    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y + bob, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = f.color;
    ctx.fillRect(f.x - 10, f.y + bob + 17, 8, 13);
    ctx.fillRect(f.x + 2,  f.y + bob + 17, 8, 13);

    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(f.x - 26, f.y + bob - 42, 52, 18);
    ctx.fillStyle = "white";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(f.name, f.x, f.y + bob - 28);

    let isSuccess = f.state.includes("✅") || f.state.includes("YAY") || f.state === "ball ✅";
    let bc = f.state === "idle"        ? "#444"    :
             f.state === "chasing"     ? "#ff6600" :
             f.state === "backing off" ? "#888888" :
             f.state === "throwing"    ? "#0055ff" :
             isSuccess                 ? "#00bb33" :
             f.celebrating             ? "#cc00ff" : "#00bb33";

    ctx.fillStyle = bc;
    ctx.fillRect(f.x - 30, f.y + bob + 32, 60, 17);
    ctx.fillStyle = "white";
    ctx.font = "bold 10px Arial";
    let label = f.celebrating && (f.state === "chasing" || f.state === "YAY 🎉") ? "YAY 🎉" : f.state;
    ctx.fillText(label, f.x, f.y + bob + 44);
  });

  // Subtitle bar
  let subtitle = getSubtitle();
  if (subtitle !== "") {
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 455, 800, 45);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.fillText(subtitle, 400, 480);
  }

  ctx.textAlign = "left";
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

init();
loop();