const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = 800;
canvas.height = 500;

let ball, fielders, particles, score, swingCount, lastSwing, time;
let currentSwingType = 0;
let phase = "idle";
let phaseTimer = 0;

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
  resetFielders();
  phase = "blue_throw";
  phaseTimer = 0;

  // Ball starts at Blue for throw to batter
  ball.x = fielders[1].x;
  ball.y = fielders[1].y;
  ball.landed = false;
  ball.active = true;
  ball.throwingTo = "batter";
  ball.bounced = false;  // reset bounce flag
  fielders[1].state = "throwing";

  let dx = 400 - ball.x;
  let dy = 420 - ball.y;
  let dist = Math.sqrt(dx * dx + dy * dy);
  ball.vx = (dx / dist) * 6;
  ball.vy = (dy / dist) * 6;

  if (type === 1) lastSwing = "LINE DRIVE 💨";
  if (type === 2) lastSwing = "GAP SHOT 🎯";
  if (type === 3) lastSwing = "RIGHT SIDE 🔴";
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

// ─── BALL LAND POSITIONS per swing ───────────────────────────────────────────
// Swing 1: ball lands near Yellow (left side)  → 175, 240
// Swing 2: ball lands BETWEEN Yellow & Blue    → 290, 175
// Swing 3: ball lands near Red (right side)    → 625, 240
const LAND = {
  1: { x: 175, y: 240 },
  2: { x: 290, y: 175 },
  3: { x: 625, y: 240 },
};

// Swing 1 bounce point: on the pitch, closer to batter side
const BOUNCE_PT = { x: 320, y: 390 };

function update() {
  time += 0.05;
  phaseTimer += 0.05;

  // ── Phase: Blue throws to batter ──────────────────────────────────────────
  if (phase === "blue_throw") {
    let arrived = moveTo(ball, 400, 420, 6);
    if (arrived) {
      fielders[1].state = "idle";
      phase = "batter_hit";
      phaseTimer = 0;

      let land = LAND[currentSwingType];

      if (currentSwingType === 1) {
        // ── SWING 1: Arc to bounce point first ──────────────────────────────
        // Fly from batter (400,420) to bounce point (287,370)
        let frames = 28;
        let gravity = 0.18;
        let dx = BOUNCE_PT.x - 400;
        let dy = BOUNCE_PT.y - 420;
        let vy0 = (dy - 0.5 * gravity * frames * frames) / frames;
        let vx0 = dx / frames;
        ball.vx = vx0;
        ball.vy = vy0;
        ball.bounced = false;
        ball.landed = false;

        // Yellow starts chasing toward final land position right away
        fielders[0].state = "chasing";
        fielders[0].targetX = land.x;
        fielders[0].targetY = land.y;

      } else if (currentSwingType === 2) {
        // ── SWING 2: Normal arc, fielders chase IMMEDIATELY while ball is in air ──
        let frames = 55;
        let gravity = 0.18;
        let dx = land.x - 400;
        let dy = land.y - 420;
        let vy0 = (dy - 0.5 * gravity * frames * frames) / frames;
        let vx0 = dx / frames;
        ball.vx = vx0;
        ball.vy = vy0;
        ball.landed = false;

        // Both Yellow & Blue start chasing immediately (ball still in air)
        fielders[0].state = "chasing";
        fielders[0].targetX = land.x;
        fielders[0].targetY = land.y;
        fielders[1].state = "chasing";
        fielders[1].targetX = land.x + 20;
        fielders[1].targetY = land.y + 10;

      } else {
        // ── SWING 3: Normal arc ──────────────────────────────────────────────
        let frames = 55;
        let gravity = 0.18;
        let dx = land.x - 400;
        let dy = land.y - 420;
        let vy0 = (dy - 0.5 * gravity * frames * frames) / frames;
        let vx0 = dx / frames;
        ball.vx = vx0;
        ball.vy = vy0;
        ball.landed = false;

        fielders[2].state = "chasing";
        fielders[2].targetX = land.x;
        fielders[2].targetY = land.y;
      }
    }
  }

  // ── Phase: Ball flying after hit ──────────────────────────────────────────
  if (phase === "batter_hit") {
    ball.vy += 0.18;
    ball.x += ball.vx;
    ball.y += ball.vy;

    let land = LAND[currentSwingType];

    // ── SWING 1: Handle bounce ───────────────────────────────────────────────
    if (currentSwingType === 1 && !ball.bounced) {
      let nearBounce = distanceBetween(ball.x, ball.y, BOUNCE_PT.x, BOUNCE_PT.y) < 14;
      let descending = ball.vy > 0;
      if (nearBounce && descending) {
        ball.x = BOUNCE_PT.x;
        ball.y = BOUNCE_PT.y;
        ball.bounced = true;
        spawnParticles(ball.x, ball.y, "#ffffff", 10);
        // Recalculate velocity: fresh arc from bounce point to Yellow catch spot
        let frames = 35;
        let gravity = 0.18;
        let bdx = land.x - ball.x;
        let bdy = land.y - ball.y;
        ball.vx = bdx / frames;
        ball.vy = (bdy - 0.5 * gravity * frames * frames) / frames;
      }
    }

    // After bounce (swing 1), check if ball reached Yellow's catch spot
    if (currentSwingType === 1 && ball.bounced) {
      let nearLand = distanceBetween(ball.x, ball.y, land.x, land.y) < 14;
      let pastPeak  = ball.vy > 0 && ball.y >= land.y - 5;
      if (nearLand || pastPeak) {
        ball.x = land.x;
        ball.y = land.y;
        ball.vy = 0; ball.vx = 0;
        ball.landed = true;
        phase = "chasing";
      }
    }

    // ── SWING 2 & 3: Normal landing check ────────────────────────────────────
    if (currentSwingType !== 1) {
      let nearLand = distanceBetween(ball.x, ball.y, land.x, land.y) < 14;
      let pastPeak  = ball.vy > 0 && ball.y >= land.y - 5;

      if (nearLand || pastPeak) {
        ball.x = land.x;
        ball.y = land.y;
        ball.vy = 0; ball.vx = 0;
        ball.landed = true;
        phase = "chasing";
      }
    }

    // Canvas edge guards
    if (ball.x < 20)  { ball.x = 20;  ball.vx = 0; }
    if (ball.x > 780) { ball.x = 780; ball.vx = 0; }
    if (ball.y < 10)  { ball.y = 10;  ball.vy = 0; }
  }

  // ── Phase: Fielders chase ─────────────────────────────────────────────────
  if (phase === "chasing") {
    fielders.forEach(f => {
      if (f.state === "chasing")      moveTo(f, f.targetX, f.targetY, 2.5);
      if (f.state === "backing off") {
        let done = moveTo(f, f.targetX, f.targetY, 1.5);
        if (done) f.state = "idle";
      }
    });

    // SHOT 1: Yellow catches → throws to Blue
    if (currentSwingType === 1) {
      let yellow = fielders[0];
      let d   = distanceBetween(yellow.x, yellow.y, ball.x, ball.y);
      let td  = distanceBetween(yellow.x, yellow.y, yellow.targetX, yellow.targetY);
      if ((d < 35 || td < 8) && yellow.state === "chasing") {
        yellow.state = "CAUGHT! ✅";
        yellow.x = yellow.targetX; yellow.y = yellow.targetY;
        ball.x = yellow.x; ball.y = yellow.y;
        score += 10;
        spawnParticles(yellow.x, yellow.y, "#FFD700", 20);
        phase = "throw_back";
        setTimeout(() => {
          if (phase === "throw_back") {
            yellow.state = "idle";
            phase = "returning_blue";
          }
        }, 900);
      }
    }

    // SHOT 2: Yellow reaches ball first → catches → Blue backs off → ball returns to Blue
    if (currentSwingType === 2) {
      let yellow = fielders[0];
      let blue   = fielders[1];
      let yd  = distanceBetween(yellow.x, yellow.y, ball.x, ball.y);
      let ytd = distanceBetween(yellow.x, yellow.y, yellow.targetX, yellow.targetY);
      if ((yd < 35 || ytd < 8) && yellow.state === "chasing") {
        yellow.state = "CAUGHT! ✅";
        yellow.x = yellow.targetX; yellow.y = yellow.targetY;
        ball.x = yellow.x; ball.y = yellow.y;
        score += 10;
        spawnParticles(yellow.x, yellow.y, "#FFD700", 20);
        // Blue backs off — he was heading toward the ball too
        blue.state = "backing off";
        blue.targetX = blue.startX; blue.targetY = blue.startY;
        phase = "throw_back";
        setTimeout(() => {
          if (phase === "throw_back") {
            yellow.state = "idle";
            phase = "returning_blue";
          }
        }, 900);
      }
    }

    // SHOT 3: Red catches → all celebrate
    if (currentSwingType === 3) {
      let red = fielders[2];
      let d   = distanceBetween(red.x, red.y, ball.x, ball.y);
      let td  = distanceBetween(red.x, red.y, red.targetX, red.targetY);
      if ((d < 35 || td < 8) && red.state === "chasing") {
        red.state = "CAUGHT! ✅";
        red.x = red.targetX; red.y = red.targetY;
        ball.x = red.x; ball.y = red.y;
        score += 10;
        spawnParticles(red.x, red.y, "#FF4444", 25);
        red.celebrating = true;
        phase = "celebrate";
        phaseTimer = 0;
        fielders[0].celebrating = true;
        fielders[0].state = "chasing";
        fielders[0].targetX = red.x - 45;
        fielders[0].targetY = red.y;
        fielders[1].celebrating = true;
        fielders[1].state = "chasing";
        fielders[1].targetX = red.x + 45;
        fielders[1].targetY = red.y;
        spawnParticles(fielders[0].x, fielders[0].y, "#FFD700", 15);
        spawnParticles(fielders[1].x, fielders[1].y, "#00FFFF", 15);
      }
    }
  }

  // ── Phase: Fielders chase while ball still in air (Swing 2 early chase) ───
  // NOTE: For swing 2, chasing starts in batter_hit phase already.
  // We also need fielders to keep moving during batter_hit for swing 2.
  if (phase === "batter_hit" && currentSwingType === 2) {
    fielders.forEach(f => {
      if (f.state === "chasing") moveTo(f, f.targetX, f.targetY, 2.5);
    });
  }

  // ── Phase: Ball returning to Blue ─────────────────────────────────────────
  if (phase === "returning_blue") {
    let blue = fielders[1];
    let arrived = moveTo(ball, blue.x, blue.y, 5);
    if (arrived) {
      ball.active = false;
      blue.state = "ball ✅";
      spawnParticles(blue.x, blue.y, "#00FFFF", 12);
      phase = "idle";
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
      spawnParticles(
        fielders[2].x + (Math.random() - 0.5) * 80,
        fielders[2].y + (Math.random() - 0.5) * 40,
        ["#FFD700", "#00FFFF", "#FF4444", "#ffffff"][Math.floor(Math.random() * 4)],
        3
      );
    }
  }

  particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.022; });
  particles = particles.filter(p => p.life > 0);
}

function getSubtitle() {
  if (lastSwing === "") return "";
  if (currentSwingType === 1) {
    if (phase === "blue_throw")     return "🔵 Blue throws ball to batsman...";
    if (phase === "batter_hit" && !ball.bounced) return "🏏 Batsman hits! Ball flying LEFT... watch for the bounce!";
    if (phase === "batter_hit" && ball.bounced)  return "⬆️ Ball bounced! Rolling toward Yellow...";
    if (phase === "chasing" || phase === "throw_back") return "🟡 Yellow chasing... catches the ball!";
    if (phase === "returning_blue") return "🟡 Yellow throws ball back to 🔵 Blue!";
    if (phase === "idle")           return "🔵 Blue has the ball. Ready!";
  }
  if (currentSwingType === 2) {
    if (phase === "blue_throw")     return "🔵 Blue throws ball to batsman...";
    if (phase === "batter_hit")     return "🏏 Batsman hits into the GAP! Yellow & Blue already chasing!";
    if (phase === "chasing" || phase === "throw_back") return "🟡 Yellow gets there first! Blue backs off!";
    if (phase === "returning_blue") return "🟡 Yellow catches it! Throws back to 🔵 Blue!";
    if (phase === "idle")           return "🔵 Blue has the ball. Ready!";
  }
  if (currentSwingType === 3) {
    if (phase === "blue_throw")  return "🔵 Blue throws ball to batsman...";
    if (phase === "batter_hit")  return "🏏 Batsman hits RIGHT toward Red...";
    if (phase === "chasing")     return "🔴 Red chasing the ball... almost there!";
    if (phase === "celebrate")   return "🔴 Red CATCHES it! 🟡 🔵 Everyone celebrates! 🎉";
    if (phase === "idle")        return "🎉 Great catch! Team celebrates!";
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

  // Draw land target (debug dots) — comment out if not needed
  if (phase === "batter_hit" || phase === "chasing") {
    let land = LAND[currentSwingType];
    if (land) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(land.x, land.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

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