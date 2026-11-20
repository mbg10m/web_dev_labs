const usernameDisplay = document.getElementById("username-display");

const finalWPMDisplay = document.getElementById("final-wpm");
const finalAccuracyDisplay = document.getElementById("final-accuracy");

const correctCharactersDisplay = document.getElementById("correct-characters");
const incorrectCharactersDisplay = document.getElementById(
  "incorrect-characters",
);

const testDurationDisplay = document.getElementById("test-duration");
const feedbackMessage = document.getElementById("feedback-message");

const leaderboardList = document.getElementById("leaderboard-list");

const username = sessionStorage.getItem("username") || "Guest";

const finalWPM = Number(sessionStorage.getItem("finalWPM") || 0);
const finalAccuracy = Number(sessionStorage.getItem("finalAccuracy") || 0);

const correctCharacters = Number(
  sessionStorage.getItem("correctCharacters") || 0,
);

const incorrectCharacters = Number(
  sessionStorage.getItem("incorrectCharacters") || 0,
);

const testDuration = Number(sessionStorage.getItem("testDuration") || 60);

usernameDisplay.textContent = username;

finalWPMDisplay.textContent = finalWPM;
finalAccuracyDisplay.textContent = finalAccuracy + "%";

correctCharactersDisplay.textContent = correctCharacters;
incorrectCharactersDisplay.textContent = incorrectCharacters;

testDurationDisplay.textContent = testDuration + " sec";

const savedTheme = localStorage.getItem("theme") || "dark";

document.body.classList.toggle("light-mode", savedTheme === "light");

if (finalWPM >= 80) {
  feedbackMessage.textContent =
    "Outstanding! You have an excellent typing speed. Keep it up!";
} else if (finalWPM >= 50) {
  feedbackMessage.textContent =
    "Great job! You have a good typing speed. Keep practicing!";
} else if (finalWPM >= 30) {
  feedbackMessage.textContent =
    "Good effort! With more practice, you can get even faster.";
} else {
  feedbackMessage.textContent =
    "Every expert starts somewhere. Keep practicing and improving!";
}

const leaderboard = [
  { username: "Mariama", wpm: 92 },
  { username: "TypePro", wpm: 84 },
  { username: "KeyboardNinja", wpm: 78 },
  { username: "FastFingers", wpm: 71 },
  { username: "TypingMaster", wpm: 63 },
];

const currentUser = {
  username: username,
  wpm: finalWPM,
  isCurrentUser: true,
};

const allPlayers = [...leaderboard, currentUser];

allPlayers.sort(function (playerA, playerB) {
  return playerB.wpm - playerA.wpm;
});

let displayedPlayers = allPlayers.slice(0, 5);

const currentUserPosition = allPlayers.findIndex(function (player) {
  return player.isCurrentUser === true;
});

if (currentUserPosition >= 5) {
  displayedPlayers.push(currentUser);
}

leaderboardList.innerHTML = "";

displayedPlayers.forEach(function (player) {
  const listItem = document.createElement("li");

  listItem.classList.add("leaderboard-row");

  if (player.isCurrentUser) {
    listItem.classList.add("current-user");
  }

  const rank = document.createElement("span");

  rank.classList.add("rank");

  const actualRank = allPlayers.indexOf(player) + 1;

  rank.textContent = "#" + actualRank;

  const playerName = document.createElement("span");

  playerName.classList.add("player-name");

  playerName.textContent = player.username;

  if (player.isCurrentUser) {
    playerName.textContent += " (You)";
  }

  const playerWPM = document.createElement("span");

  playerWPM.classList.add("player-wpm");

  playerWPM.textContent = player.wpm + " WPM";

  listItem.appendChild(rank);
  listItem.appendChild(playerName);
  listItem.appendChild(playerWPM);

  leaderboardList.appendChild(listItem);
});
