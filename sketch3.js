let video;
let started = false;
let startButton;

// Grid settings
let cols = 9;
let rows = 7;
let edgeThreshold = 40;
let connectionMax = 120;

function setup() {
  // Create canvas to match your video dimensions
  let cnv = createCanvas(1252, 720);
  let cx = (windowWidth - cnv.width) / 2;
  let cy = (windowHeight - cnv.height) / 2;
  cnv.position(cx, cy);

  // Load the video file
  video = createVideo("0220.mp4", () => {
    console.log("🎥 Video loaded.");
  });
  video.size(1252, 720);
  video.hide();

  // Start Button (Crucial for audio/play permissions)
  startButton = createButton("▶ ANALYZE PLANT MOTION");
  startButton.position(cx + width / 2 - 80, cy + height / 2);
  startButton.mousePressed(startProcess);
}

function startProcess() {
  started = true;
  startButton.hide();
  video.loop();
  video.play();
}

function draw() {
  background(0);

  if (!started) {
    fill(255);
    textAlign(CENTER);
    text("WAITING FOR INPUT...", width / 2, height / 2);
    return;
  }

  // Draw the video frame
  image(video, 0, 0, width, height);

  // We need to check if the video is actually ready for pixel manipulation
  if (video.width > 0) {
    video.loadPixels();
    processEdges();
  }
}

function processEdges() {
  const vw = video.width;
  const vh = video.height;
  const px = video.pixels;

  // 1. Grayscale Pass
  let gray = new Uint8Array(vw * vh);
  for (let i = 0; i < vw * vh; i++) {
    let b = i * 4;
    gray[i] = (px[b] + px[b + 1] + px[b + 2]) / 3;
  }

  // 2. Grid Detection
  let gridSpots = [];
  let cellW = vw / cols;
  let cellH = vh / rows;

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      let bestX = 0,
        bestY = 0,
        maxMag = 0;
      for (let y = floor(r * cellH) + 1; y < (r + 1) * cellH - 1; y++) {
        for (let x = floor(c * cellW) + 1; x < (c + 1) * cellW - 1; x++) {
          let idx = y * vw + x;
          let gx =
            -gray[idx - vw - 1] +
            gray[idx - vw + 1] -
            2 * gray[idx - 1] +
            2 * gray[idx + 1] -
            gray[idx + vw - 1] +
            gray[idx + vw + 1];
          let gy =
            -gray[idx - vw - 1] -
            2 * gray[idx - vw] -
            gray[idx - vw + 1] +
            gray[idx + vw - 1] +
            2 * gray[idx + vw] +
            gray[idx + vw + 1];
          let magnitude = abs(gx) + abs(gy);

          if (magnitude > maxMag && magnitude > edgeThreshold) {
            maxMag = magnitude;
            bestX = x;
            bestY = y;
          }
        }
      }
      if (maxMag > 0) {
        gridSpots.push({
          x: map(bestX, 0, vw, 0, width),
          y: map(bestY, 0, vh, 0, height),
          id: c + ":" + r,
        });
      }
    }
  }

  /*  // 3. Draw Neon Constellation
  blendMode(ADD);
  let pulse = map(sin(frameCount * 0.1), -1, 1, 0.7, 1.0);

  for (let i = 0; i < gridSpots.length; i++) {
    let pA = gridSpots[i];
    for (let j = i + 1; j < gridSpots.length; j++) {
      let pB = gridSpots[j];
      let d = dist(pA.x, pA.y, pB.x, pB.y);

      let isNeighbor = d < connectionMax;
      let isLongBridge = d > 350 && (i + j) % 41 == 0;

      if (isNeighbor || isLongBridge) {
        let alpha = isLongBridge ? 60 : map(d, 0, connectionMax, 200, 20);
        stroke(255, 0, 255, alpha * pulse * 0.5); // Magenta Glow
        strokeWeight(isLongBridge ? 1 : 3);
        line(pA.x, pA.y, pB.x, pB.y);

        stroke(0, 255, 255, alpha * pulse); // Cyan Core
        strokeWeight(isLongBridge ? 0.5 : 1);
        line(pA.x, pA.y, pB.x, pB.y);
      }
    }
    fill(255);
    noStroke();
    ellipse(pA.x, pA.y, 4, 4);
  }
  blendMode(BLEND); */

  // --- HIGH VISIBILITY NEON CONSTELLATION ---
  blendMode(ADD); // This makes colors "stack" and glow

  // Faster, more dramatic pulse
  let pulse = map(sin(frameCount * 0.15), -1, 1, 0.4, 1.2);

  for (let i = 0; i < gridSpots.length; i++) {
    let pA = gridSpots[i];
    for (let j = i + 1; j < gridSpots.length; j++) {
      let pB = gridSpots[j];
      let d = dist(pA.x, pA.y, pB.x, pB.y);

      let isNeighbor = d < connectionMax;
      let isLongBridge = d > 350 && (i + j) % 41 == 0;

      if (isNeighbor || isLongBridge) {
        let alpha = isLongBridge ? 100 : map(d, 0, connectionMax, 255, 50);

        // 1. THE OUTER GLOW (Wide Magenta)
        // This creates the "aura" around the line
        stroke(255, 0, 255, alpha * pulse * 0.3);
        strokeWeight(isLongBridge ? 2 : 8); // Thick glow
        line(pA.x, pA.y, pB.x, pB.y);

        // 2. THE INNER FILAMENT (Bright Cyan/White)
        // This is the "hot" center of the neon light
        stroke(150, 255, 255, alpha * pulse);
        strokeWeight(isLongBridge ? 0.8 : 2.5);
        line(pA.x, pA.y, pB.x, pB.y);
      }
    }

    // THE "STARS" (Points)
    // Adding a larger "aura" to the dots so they look like glowing bulbs
    fill(255, 0, 255, 150 * pulse);
    ellipse(pA.x, pA.y, 12, 12); // The glow
    fill(255);
    ellipse(pA.x, pA.y, 5, 5); // The center
  }

  blendMode(BLEND); // Reset to normal for text

  // 4. Draw Labels
  for (let pt of gridSpots) {
    fill(0);
    text(`V_DATA.${pt.id}`, pt.x + 11, pt.y + 1);
    fill(0, 255, 255);
    textAlign(LEFT, CENTER);
    textFont("monospace");
    textSize(10);
    text(`V_DATA.${pt.id}`, pt.x + 10, pt.y);
  }
}
