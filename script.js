// Variables to control game state
let gameRunning = false; // Keeps track of whether game is active or not
let dropMaker; // Will store our timer that creates drops regularly
let score = 0; // Track the player's score
let time = 30; // Track the game duration in seconds

// Winning and losing messages
const winMessages = [
  "Amazing! You're a Hydro Hero! 💧🏆",
  "You saved the day! Water for all!",
  "Incredible! You caught enough clean drops!",
  "Victory! The world is hydrated!",
  "Champion! You made a splash!"
];
const loseMessages = [
  "Try again! The world needs more water!",
  "Keep going! You can do it!",
  "Don't give up! Catch more drops next time!",
  "Almost there! Give it another shot!",
  "So close! Try again to become a Hydro Hero!"
];

// Get the end message element
function getEndMessageElement() {
  return document.getElementById("end-message");
}

// Wait for button click to start the game
document.getElementById("start-btn").addEventListener("click", startGame);

function startGame() {
  // Prevent multiple games from running at once
  if (gameRunning) return;

  gameRunning = true;

  // Reset score at the start of the game
  score = 0;
  document.getElementById("score").textContent = score;

  // Reset timer at the start of the game
  time = 30;
  document.getElementById("time").textContent = time;

  // Create new drops every second (1000 milliseconds)
  dropMaker = setInterval(createDrop, 1000);

  // Start the countdown timer.
  timerInterval = setInterval(() => {
    time--;
    document.getElementById("time").textContent = time;
    if (time <= 0) {
      endGame();
    }
  }, 1000);
}

function createDrop() {
  // Create a new div element that will be our water drop
  const drop = document.createElement("div");
  drop.className = "water-drop";

  // Randomly pick clean or dirty drop
  const isDirty = Math.random() < 0.5; // 50% chance
  if (isDirty) {
    drop.style.backgroundImage = "url('img/Dirty_drop.png')";
    drop.dirty = true;
  } else {
    drop.style.backgroundImage = "url('img/Clean_drop.png')";
    drop.dirty = false;
  }

  // Add click event to the water drop
  drop.addEventListener("click", clickDrop);

  // Make drops different sizes for visual variety
  const initialSize = 60;
  const sizeMultiplier = Math.random() * 0.8 + 0.5;
  const size = initialSize * sizeMultiplier;
  drop.style.width = drop.style.height = `${size}px`;

  // Position the drop randomly across the game width
  // Subtract 60 pixels to keep drops fully inside the container
  const gameWidth = document.getElementById("game-container").offsetWidth;
  const xPosition = Math.random() * (gameWidth - 60);
  drop.style.left = xPosition + "px";

  // Make drops fall for 4 seconds
  drop.style.animationDuration = "4s";

  // Add the new drop to the game screen
  document.getElementById("game-container").appendChild(drop);

  // Remove drops that reach the bottom (weren't clicked)
  drop.addEventListener("animationend", () => {
    drop.remove(); // Clean up drops that weren't caught
  });
}

function clickDrop() {
  // Remove the drop
  this.remove();

  // Change the score according to drop type
  if (this.dirty && score > 0) {
    score --;
  } else if (score != 0 || !this.dirty){
    score++;
  }

  // Update score display
  document.getElementById("score").textContent = score;
}

function endGame() {
  // Prevent further game actions
  gameRunning = false;

  // Stop timer and drop creation
  clearInterval(timerInterval);
  clearInterval(dropMaker);

  // Remove any remaining drops
  document.querySelectorAll('.water-drop').forEach(drop => drop.remove());

  // Pick and show end message
  let message;
  if (score >= 20) {
    message = winMessages[Math.floor(Math.random() * winMessages.length)];
  } else {
    message = loseMessages[Math.floor(Math.random() * loseMessages.length)];
  }
  const msgElem = getEndMessageElement();
  msgElem.textContent = message;
  msgElem.style.display = "block";

  // Hide message and reset game state on next start
  document.getElementById("start-btn").onclick = function() {
    msgElem.style.display = "none";
    // Restore original click handler and start game
    document.getElementById("start-btn").onclick = null;
    startGame();
  };
}
