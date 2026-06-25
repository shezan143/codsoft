const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
canvas.width = 800;
canvas.height = 500;

let ball, fielders, particles, score, swingCount, lastSwing, time;

function init() {
  ball = {
    x: 400, y: 420,
    vx: 0, vy: 0,
    active: false,
    landed: false,
    returning: false,
  };
  particles = [];
  score = 0;
  swingCount = 0;
  lastSwing = "";
  time = 0;
  fielders = [
    { x: 150, y: 220, startX: 150, startY: 220,
      targetX: 150, targetY: 220,
      state: "idle", color: "#FFD700", name: "LEFT", celebrating: false },
    { x: 400, y: 130, startX: 400, startY: 130,
      targetX: 400, targetY: 130,
      state: "idle", color: "#00FFFF", name: "CENTER", celebrating: false },
    { x: 650, y: 220, startX: 650, startY: 220,
      targetX: 650, targetY: 220,
      state: "idle", color: "#FF4444", name: "RIGHT", celebrating: false },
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

let currentSwingType = 0;

function swing(type) {
  currentSwingType = type;
  swingCount++;
  particles = [];

  fielders.forEach(f => {
    f.x = f.startX;
    f.y = f.startY;
    f.state = "idle";
    f.celebrating = false;
  });

  ball.x = 400;
  ball.y = 420;
  ball.landed = false;
  ball.returning = false;
  ball.active = true;

  if (type === 1) {
    ball.vx = -1.8;
    ball.vy = -4.5;
    fielders[0].state = "chasing";
    fielders[0].targetX = 210;
    fielders[0].targetY = 310;
    lastSwing = "LINE DRIVE 💨";
  }
  if (type === 2) {
    // Ball goes to MIDDLE of yellow and blue
    ball.vx = 0.15;
    ball.vy = -9;
    // Target is between yellow (150) and blue (400) = middle = 275
    fielders[0].state = "chasing";
    fielders[0].targetX = 260;
    fielders[0].targetY = 190;
    fielders[1].state = "chasing";
    fielders[1].targetX = 310;
    fielders[1].targetY = 175;
    lastSwing = "POP-UP ⬆️";
  }

  

  if (type === 3) {
    ball.vx = 2.2;
    ball.vy = -3.5;
    fielders[2].state = "chasing";
    fielders[2].targetX = 590;
    fielders[2].targetY = 270;
    lastSwing = "BUNT 🏏";
  }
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

function update() {
  time += 0.05;

  // Move ball
  if (ball.active && !ball.landed && !ball.returning) {
    ball.x += ball.vx;
    ball.vy += 0.18;
    ball.y += ball.vy;

    if (ball.y >= 420) {
      ball.y = 420;
      ball.vy = 0;
      ball.vx = 0;
      ball.landed = true;
    }

    if (ball.x < 20) { ball.x = 20; ball.vx = 0; }
    if (ball.x > 780) { ball.x = 780; ball.vx = 0; }
  }

  // Ball returning to batter after throw
  if (ball.returning) {
    let dx = 400 - ball.x;
    let dy = 420 - ball.y;
    let dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 15) {
      ball.returning = false;
      ball.active = false;
    } else {
      ball.x += (dx / dist) * 5;
      ball.y += (dy / dist) * 5;
    }
  }

  // Check if ball is close to fielder (catching)
  fielders.forEach((f, index) => {
    if (f.state === "chasing") {
      // Move fielder toward target
      let dx = f.targetX - f.x;
      let dy = f.targetY - f.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 2) {
        f.x += (dx / dist) * 2.5;
        f.y += (dy / dist) * 2.5;
      }

      // Check distance between fielder and ball
      let ballDist = distanceBetween(f.x, f.y, ball.x, ball.y);

      // Catch when fielder is close to ball OR reached target
      if (ballDist < 40 || dist < 15) {
        f.x = f.targetX;
        f.y = f.targetY;

        // SWING 1 - Yellow catches and throws back
        if (currentSwingType === 1 && index === 0 && f.state === "chasing") {
          f.state = "catching! 🤜";
          setTimeout(() => { f.state = "CAUGHT! ✅"; }, 800);
          score += 10;
          ball.x = f.x;
          ball.y = f.y;
          ball.landed = false;
          spawnParticles(f.x, f.y, "#FFD700", 20);

          // Throw ball back after 1 second
          setTimeout(() => {
            f.state = "idle";
            ball.returning = true;
            spawnParticles(f.x, f.y, "#ffffff", 10);
          }, 1000);
        }

        // SWING 2 - Blue catches, yellow backs off
        if (currentSwingType === 2 && index === 1 && f.state === "chasing") {
  f.state = "catching...";
  score += 10;
  ball.x = f.x;
  ball.y = f.y;
  spawnParticles(f.x, f.y, "#00FFFF", 20);
  // Yellow backs off
  fielders[0].state = "backing off";
  fielders[0].targetX = fielders[0].startX;
  fielders[0].targetY = fielders[0].startY;
  setTimeout(() => {
    f.state = "CAUGHT! ✅";
    // Blue throws back to batter
    setTimeout(() => {
      ball.returning = true;
      f.state = "idle";
    }, 800);
  }, 800);
}

        // SWING 3 - Red catches, others celebrate
        if (currentSwingType === 3 && index === 2 && f.state === "chasing") {
          f.state = "catching!";
          setTimeout(() => { f.state = "CAUGHT! ✅"; }, 800);
          score += 10;
          ball.x = f.x;
          ball.y = f.y;
          spawnParticles(f.x, f.y, "#FF4444", 20);

          // Others celebrate immediately
          // Yellow and Blue RUN to Red to celebrate together!
fielders[0].celebrating = true;
fielders[0].state = "chasing";
fielders[0].targetX = f.x - 40;
fielders[0].targetY = f.y;

fielders[1].celebrating = true;
fielders[1].state = "chasing";
fielders[1].targetX = f.x + 40;
fielders[1].targetY = f.y;
          spawnParticles(fielders[0].x, fielders[0].y, "#FFD700", 15);
          spawnParticles(fielders[1].x, fielders[1].y, "#00FFFF", 15);
        }
      }
    }

    // Back off movement
    if (f.state === "backing off") {
      let dx = f.targetX - f.x;
      let dy = f.targetY - f.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 5) {
        f.x += (dx / dist) * 1.5;
        f.y += (dy / dist) * 1.5;
      } else {
        f.state = "idle";
      }
    }
  });

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.022;
  });
  particles = particles.filter(p => p.life > 0);
}

function draw() {
  ctx.clearRect(0, 0, 800, 500);

  // Field
  ctx.fillStyle = "#2d8a1f";
  ctx.fillRect(0, 0, 800, 500);

  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0
      ? "rgba(0,0,0,0.07)"
      : "rgba(255,255,255,0.03)";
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
  ctx.beginPath();
  ctx.moveTo(400, 440);
  ctx.lineTo(100, 160);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(400, 440);
  ctx.lineTo(700, 160);
  ctx.stroke();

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
    let bob = f.celebrating
      ? Math.sin(time * 10) * 8
      : Math.sin(time * 2) * 2;

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 22, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glow
    if (f.state === "chasing") {
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 22;
    }
    if (f.celebrating) {
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 30;
    }

    // Body
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y + bob, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Legs
    ctx.fillStyle = f.color;
    ctx.fillRect(f.x - 10, f.y + bob + 17, 8, 13);
    ctx.fillRect(f.x + 2, f.y + bob + 17, 8, 13);

    // Name
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(f.x - 26, f.y + bob - 42, 52, 18);
    ctx.fillStyle = "white";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(f.name, f.x, f.y + bob - 28);

    // State badge
    let bc = f.state === "idle" ? "#444" :
             f.state === "chasing" ? "#ff6600" :
             f.state === "backing off" ? "#888888" :
             f.celebrating ? "#cc00ff" : "#00bb33";
    ctx.fillStyle = bc;
    ctx.fillRect(f.x - 26, f.y + bob + 32, 52, 17);
    ctx.fillStyle = "white";
    ctx.font = "bold 10px Arial";
    ctx.fillText(
      f.celebrating ? "YAY 🎉" : f.state,
      f.x, f.y + bob + 44
    );
  });
  // Action subtitle at bottom of canvas
  if (lastSwing !== "") {
    let subText = "";
    
    if (currentSwingType === 1) {
      subText = "🟡 Yellow is chasing... catching... throwing back!";
    }
    if (currentSwingType === 2) {
      subText = "🟡 Yellow + 🔵 Blue both chase... Blue catches! Yellow backs off!";
    }
    if (currentSwingType === 3) {
      subText = "🔴 Red chasing... catches it! 🟡🔵 Others celebrate!";
    }

    // Dark background bar
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 455, 800, 45);

    // Subtitle text
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.fillText(subText, 400, 480);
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