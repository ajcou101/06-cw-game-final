// Game State Variables
let gameRunning = false; // Check if game is running
let dropMaker; // Interval for creating drops
let timerInterval; // Interval for countdown timer
let score = 0; // Player's score
let time = 30; // Time left in seconds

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

// Helper to get the end message element
function getEndMessageElement() {
  return document.getElementById("end-message");
}

// Game Start Handler
document.getElementById("start-btn").addEventListener("click", startGame);

function startGame() {
  if (gameRunning) return;
  gameRunning = true;

  // Reset score and timer display
  score = 0;
  document.getElementById("score").textContent = score;
  time = 30;
  document.getElementById("time").textContent = time;

  // Build drop queue: exactly 30 drops (at least 25 clean, rest dirty)
  const minClean = 25;
  const totalDrops = 30;
  const dirtyCount = totalDrops - minClean;
  dropQueue = Array(minClean)
    .fill(false) // false = clean
    .concat(Array(dirtyCount).fill(true)); // true = dirty
  // Shuffle the dropQueue
  for (let i = dropQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [dropQueue[i], dropQueue[j]] = [dropQueue[j], dropQueue[i]];
  }

  // Center and show jerrycan
  jerrycanX = (gameContainer.offsetWidth - jerrycan.offsetWidth) / 2;
  jerrycanY = gameContainer.offsetHeight - jerrycan.offsetHeight - 10;
  jerrycan.style.left = jerrycanX + "px";
  jerrycan.style.top = jerrycanY + "px";
  jerrycan.style.display = "block";

  // Hide cursor and enable jerrycan movement
  gameContainer.classList.add("hide-cursor");
  gameContainer.addEventListener("mousemove", moveJerrycan);

  // Start drop creation and timer
  dropMaker = setInterval(createDrop, 1000);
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

  // Make drops fall for 4 seconds
  drop.style.animationDuration = "4s";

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
  if (score >= 20) {
    message = winMessages[Math.floor(Math.random() * winMessages.length)];
  } else {
    message = loseMessages[Math.floor(Math.random() * loseMessages.length)];
  }
  const msgElem = getEndMessageElement();
  msgElem.textContent = message;
  msgElem.style.display = "block";

  // Reset game on next start
  document.getElementById("start-btn").onclick = function () {
    msgElem.style.display = "none";
    document.getElementById("start-btn").onclick = null;
    startGame();
  };
}
