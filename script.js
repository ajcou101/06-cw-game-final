// Game State Variables
let gameRunning = false; // Check if game is running
let dropMaker; // Interval for creating drops
let timerInterval; // Interval for countdown timer
let score = 0; // Player's score
let time = 30; // Time left in seconds
let currentWinTarget = null; // guaranteed target for current game

// End Game Messages
const winMessages = [
  "Awesome Job!",
  "You Won!",
  "Incredible! You caught enough clean drops!",
  "Victory! The world is hydrated!",
  "Champion! You made a splash!",
];
const loseMessages = [
  "Try again! The world needs more water!",
  "Keep going! You can do it!",
  "Don't give up! Catch more drops next time!",
  "Almost there! Give it another shot!",
  "So close! Try again.",
];

// Jerrycan (Player) State
const jerrycan = document.getElementById("jerrycan"); // Player's jerrycan image
const gameContainer = document.getElementById("game-container"); // Main game area
let jerrycanX = 360; // Current x position
let jerrycanY = 480; // Current y position
let activeDrops = []; // Array of active water drops

// Drop queue to guarantee at least 20 clean drops
let dropQueue = [];

// Difficulty settings
const difficulties = {
  Easy: {
    time: 45,
    spawnInterval: 1200,
    // more clean drops available on Easy to make reaching the 20 target easier
    minClean: 26,
    // keep the global win target at 20 as requested
    winScore: 20,
    fallDuration: 5000,
  },
  Normal: {
    time: 30,
    spawnInterval: 1000,
    minClean: 25,
    winScore: 20,
    fallDuration: 4000,
  },
  Medium: {
    time: 30,
    spawnInterval: 1000,
    minClean: 25,
    winScore: 20,
    fallDuration: 4000,
  }, // alias for Normal
  Hard: {
    time: 20,
    spawnInterval: 700,
    // still at-or-above the 20 target but slightly fewer clean drops so catching 20 is harder
    minClean: 24,
    // keep the global win target at 20
    winScore: 20,
    fallDuration: 3000,
  },
};
let selectedDifficulty = "Normal";

/*
  script.js
  -------
  Main game logic for Hydro Hero. Responsibilities:
  - Manage game state (score, timers)
  - Spawn drops and handle collisions
  - Show initial and end popups

  The code favors readability and small, well-documented functions.
*/

// NOTE: `#end-message` element was removed from the HTML; popup displays end messages now.

// Game Start Handler
// Popup elements
const startPopup = document.getElementById("start-popup");
const popupMessage = document.getElementById("popup-message");
const startBtn = document.getElementById("start-btn");
const diffButtons = document.querySelectorAll(".diff-btn");

// Difficulty button wiring
diffButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    diffButtons.forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedDifficulty = btn.dataset.diff;
    // Update displayed time immediately so user sees the setting
    const cfg = difficulties[selectedDifficulty];
    if (cfg) document.getElementById("time").textContent = cfg.time;
  });
});

// Wire start button in popup
startBtn.addEventListener("click", () => {
  // hide popup and start game
  if (startPopup) startPopup.style.display = "none";
  // clear any end-game message when starting a new game
  if (popupMessage) {
    popupMessage.textContent = "";
    popupMessage.classList.remove("end-popup");
  }
  // restore title and tagline for the next initial popup
  const titleEl = document.querySelector(".game-title");
  const taglineEl = document.querySelector(".game-tagline");
  if (titleEl) titleEl.style.display = "";
  if (taglineEl) taglineEl.style.display = "";
  startGame();
});

// Show popup on first load
window.addEventListener("load", () => {
  // Show the initial popup (logo + subtitle + Start button)
  showInitialPopup();
});

// Show initial popup: logo + subtitle + Start button
function showInitialPopup() {
  if (!startPopup) return;
  const titleEl = document.querySelector(".game-title");
  const taglineEl = document.querySelector(".game-tagline");
  // Ensure logo/title and tagline are visible
  if (titleEl) titleEl.style.display = "";
  if (taglineEl) taglineEl.style.display = "";
  if (popupMessage) {
    popupMessage.textContent = "";
    popupMessage.classList.remove("end-popup");
  }
  // ensure popup box is not styled as end-state
  if (startPopup) {
    const popupBox = startPopup.querySelector(".popup");
    if (popupBox) popupBox.classList.remove("end-state");
  }
  // set button text
  if (startBtn) startBtn.textContent = "Start Game";
  // display popup
  startPopup.style.display = "flex";
  // display the current difficulty's time in the timer so user sees it
  const cfg = difficulties[selectedDifficulty] || difficulties.Normal;
  document.getElementById("time").textContent = cfg.time;
}

// Show end popup: hides logo and subtitle, shows result message and play-again button
function showEndPopup(message) {
  if (!startPopup) return;
  const titleEl = document.querySelector(".game-title");
  const taglineEl = document.querySelector(".game-tagline");
  // hide logo/title and tagline for end-of-game popup
  if (titleEl) titleEl.style.display = "none";
  if (taglineEl) taglineEl.style.display = "none";
  // set the end message
  if (popupMessage) {
    popupMessage.textContent = message;
    popupMessage.classList.add("end-popup");
  }
  // mark popup box as end-state so CSS can make it shorter
  if (startPopup) {
    const popupBox = startPopup.querySelector(".popup");
    if (popupBox) popupBox.classList.add("end-state");
  }
  // change button text to indicate restart
  if (startBtn) startBtn.textContent = "Play Again";
  // show popup
  startPopup.style.display = "flex";
}

/**
 * Start a new game.
 * Initializes score, timer, drop queue and input handlers.
 */
function startGame() {
  if (gameRunning) return;
  gameRunning = true;

  // Disable difficulty buttons while game is running
  diffButtons.forEach((b) => {
    b.classList.add("disabled");
    b.setAttribute("disabled", "true");
  });

  // Reset score and timer display
  score = 0;
  document.getElementById("score").textContent = score;
  // Apply difficulty settings
  const cfg = difficulties[selectedDifficulty] || difficulties.Normal;
  // store current config for createDrop to use (fallDuration, spawnInterval, etc.)
  window.currentCfg = cfg;
  time = cfg.time;
  document.getElementById("time").textContent = time;

  // Build drop queue: totalDrops depend on difficulty (use 30 as base)
  const minClean = cfg.minClean;
  const totalDrops = 30;
  const dirtyCount = Math.max(0, totalDrops - minClean);
  // number of drops that will actually spawn (bounded by time and totalDrops)
  // NOTE: cfg.time is in seconds, cfg.spawnInterval is in milliseconds — convert time to ms
  const estimatedSpawns = Math.min(
    totalDrops,
    Math.max(1, Math.floor((cfg.time * 1000) / cfg.spawnInterval))
  );
  // ensure the currentWinTarget is achievable: no larger than minClean and estimated spawns
  currentWinTarget = Math.min(cfg.winScore, minClean, estimatedSpawns);

  // Build dropQueue but guarantee that the first `currentWinTarget` drops are clean
  const guaranteedPrefix = Array(currentWinTarget).fill(false); // guaranteed clean drops
  const remainingClean = Math.max(0, minClean - currentWinTarget);
  const remainingSlots = totalDrops - currentWinTarget;
  // tail contains the remaining cleans and all dirty drops; we'll shuffle the tail only
  let tail = Array(remainingClean)
    .fill(false)
    .concat(Array(dirtyCount).fill(true));
  // shuffle tail
  for (let i = tail.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tail[i], tail[j]] = [tail[j], tail[i]];
  }
  // final queue: guaranteed prefix followed by shuffled tail (trim to totalDrops length)
  dropQueue = guaranteedPrefix.concat(tail).slice(0, totalDrops);

  // Center and show jerrycan
  jerrycanX = (gameContainer.offsetWidth - jerrycan.offsetWidth) / 2;
  jerrycanY = gameContainer.offsetHeight - jerrycan.offsetHeight - 10;
  jerrycan.style.left = jerrycanX + "px";
  jerrycan.style.top = jerrycanY + "px";
  jerrycan.style.display = "block";

  // Hide cursor and enable jerrycan movement
  gameContainer.classList.add("hide-cursor");
  gameContainer.addEventListener("mousemove", moveJerrycan);

  // Start drop creation and timer (spawn interval depends on difficulty)
  dropMaker = setInterval(createDrop, cfg.spawnInterval);
  timerInterval = setInterval(() => {
    time--;
    document.getElementById("time").textContent = time;
    if (time <= 0) {
      endGame();
    }
  }, 1000);

  // Start collision detection loop
  requestAnimationFrame(checkCollisions);
}

// Create a new falling water drop
/**
 * Creates a new falling water drop and adds it to the game.
 * Drops can be either clean or dirty based on the drop queue.
 * The drop falls for a duration of 4 seconds.
 */
function createDrop() {
  if (dropQueue.length === 0) return; // No more drops to create

  const drop = document.createElement("div");
  drop.className = "water-drop";

  // Use the next value from the queue
  const isDirty = dropQueue.shift();
  drop.style.backgroundImage = isDirty
    ? "url('img/Dirty_drop.png')"
    : "url('img/Clean_drop.png')";
  drop.dirty = isDirty;

  // Make drops different sizes
  const initialSize = 60;
  const sizeMultiplier = Math.random() * 0.8 + 0.5;
  const size = initialSize * sizeMultiplier;
  drop.style.width = drop.style.height = `${size}px`;

  // Position the drop randomly across the game width
  const gameWidth = gameContainer.offsetWidth;
  const xPosition = Math.random() * (gameWidth - 60);
  drop.style.left = xPosition + "px";

  // Make drops fall for configured duration (cfg.fallDuration in ms)
  const fallMs = (window.currentCfg && window.currentCfg.fallDuration) || 4000;
  drop.style.animationDuration = `${fallMs}ms`;

  // Add the new drop to the game screen
  gameContainer.appendChild(drop);

  // Remove drops that reach the bottom (weren't collected)
  drop.addEventListener("animationend", () => {
    drop.remove();
    drop._active = false;
  });

  // Add to active drops for collision detection
  drop._active = true;
  activeDrops.push(drop);
}

// Move the jerrycan to follow the mouse, clamped to the game area
function moveJerrycan(e) {
  const rect = gameContainer.getBoundingClientRect();
  let x = e.clientX - rect.left;
  let y = e.clientY - rect.top;
  x = Math.max(
    0,
    Math.min(x, gameContainer.offsetWidth - jerrycan.offsetWidth)
  );
  y = Math.max(
    0,
    Math.min(y, gameContainer.offsetHeight - jerrycan.offsetHeight)
  );
  jerrycanX = x;
  jerrycanY = y;
  jerrycan.style.left = jerrycanX + "px";
  jerrycan.style.top = jerrycanY + "px";
}

// Check for collisions between jerrycan and drops
/**
 * Check collisions between the jerrycan and active drops.
 * Updates score and removes collected drops.
 * Runs on each animation frame while the game is running.
 */
function checkCollisions() {
  if (!gameRunning) return;
  for (let i = 0; i < activeDrops.length; i++) {
    const drop = activeDrops[i];
    if (!drop._active) continue;
    if (isColliding(jerrycan, drop)) {
      drop._active = false;
      drop.remove();
      // Update score based on drop type
      if (drop.dirty && score > 0) {
        score--;
      } else if (score !== 0 || !drop.dirty) {
        score++;
      }
      document.getElementById("score").textContent = score;
    }
  }
  // Remove inactive drops
  activeDrops = activeDrops.filter((d) => d._active);
  requestAnimationFrame(checkCollisions);
}

// Axis-aligned bounding box collision detection
function isColliding(a, b) {
  const aRect = a.getBoundingClientRect();
  const bRect = b.getBoundingClientRect();
  return !(
    aRect.right < bRect.left ||
    aRect.left > bRect.right ||
    aRect.bottom < bRect.top ||
    aRect.top > bRect.bottom
  );
}

// End the game, show message, and clean up
/**
 * Ends the current game, displays the result message, and cleans up the game state.
 */
function endGame() {
  gameRunning = false;
  clearInterval(timerInterval);
  clearInterval(dropMaker);
  document.querySelectorAll(".water-drop").forEach((drop) => drop.remove());
  activeDrops = [];
  jerrycan.style.display = "none";
  gameContainer.classList.remove("hide-cursor");
  gameContainer.removeEventListener("mousemove", moveJerrycan);

  // Show win/lose message
  let message;
  const cfg = difficulties[selectedDifficulty] || difficulties.Normal;
  // Use currentWinTarget if set (guaranteed achievable target)
  const target = currentWinTarget != null ? currentWinTarget : cfg.winScore;
  if (score >= target) {
    message = winMessages[Math.floor(Math.random() * winMessages.length)];
  } else {
    message = loseMessages[Math.floor(Math.random() * loseMessages.length)];
  }
  // Use end popup to show result and allow restart
  showEndPopup(message);
  // Re-enable difficulty buttons after game ends
  diffButtons.forEach((b) => {
    b.classList.remove("disabled");
    b.removeAttribute("disabled");
  });
}
