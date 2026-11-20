const usernameDisplay = document.getElementById("username-display");

const timerDisplay = document.getElementById("timer");
const wpmDisplay = document.getElementById("wpm");
const accuracyDisplay = document.getElementById("accuracy");

const textDisplay = document.getElementById("text-display");
const typingInput = document.getElementById("typing-input");

const durationDisplay = document.getElementById("duration-display");
const restartButton = document.getElementById("restart-button");

const username = sessionStorage.getItem("username") || "Guest";

const testDuration = Number(sessionStorage.getItem("testDuration") || 60);

usernameDisplay.textContent = username;

durationDisplay.textContent = testDuration + " seconds";

const savedTheme = localStorage.getItem("theme") || "dark";

document.body.classList.toggle("light-mode", savedTheme === "light");

const paragraphs = [
  "The ability to learn new skills is one of the most valuable tools we can develop. With practice, patience, and consistency, we can improve our abilities and achieve our goals.",

  "Technology has changed the way people communicate, learn, and work. Every day, new innovations create opportunities and help us solve problems in creative ways.",

  "Success does not happen overnight. It requires dedication, discipline, and the willingness to keep learning even when things become difficult.",

  "Reading is one of the best ways to expand your knowledge and improve your imagination. A few minutes of reading every day can make a big difference over time.",

  "Love is patient, love is kind. It does not envy, it does not boast, it is not proud. It does not dishonor others, it is not self-seeking, it is not easily angered, it keeps no record of wrongs.",

  "To be yourself in a world that is constantly trying to make you something else is the greatest accomplishment.",

  "Try not to become a man of success, but rather try to become a man of value. He is considered successful in our day who gets more out of life than he puts in. But a man of value will give more than he receives.",
];

let selectedParagraph = "";

let timeLeft = testDuration;

let timerInterval = null;

let testStarted = false;

let testFinished = false;

function startTest() {
  clearInterval(timerInterval);

  timeLeft = testDuration;
  testStarted = false;
  testFinished = false;

  const randomIndex = Math.floor(Math.random() * paragraphs.length);

  selectedParagraph = paragraphs[randomIndex];

  typingInput.value = "";
  typingInput.disabled = false;

  timerDisplay.textContent = timeLeft;
  wpmDisplay.textContent = "0";
  accuracyDisplay.textContent = "100%";

  displayParagraph();

  typingInput.focus();
}

function displayParagraph() {
  textDisplay.innerHTML = "";

  const characters = selectedParagraph.split("");

  characters.forEach(function (character, index) {
    const span = document.createElement("span");

    span.textContent = character;

    if (index === 0) {
      span.classList.add("current");
    }

    textDisplay.appendChild(span);
  });
}

function updateParagraph() {
  const typedText = typingInput.value;

  const characters = textDisplay.querySelectorAll("span");

  characters.forEach(function (character, index) {
    character.classList.remove("correct", "incorrect", "current");

    if (index < typedText.length) {
      if (typedText[index] === selectedParagraph[index]) {
        character.classList.add("correct");
      } else {
        character.classList.add("incorrect");
      }
    } else if (index === typedText.length) {
      character.classList.add("current");
    }
  });
}

function updateStatistics() {
  const typedText = typingInput.value;

  let correctCharacters = 0;

  for (let i = 0; i < typedText.length; i++) {
    if (typedText[i] === selectedParagraph[i]) {
      correctCharacters++;
    }
  }

  const elapsedSeconds = testDuration - timeLeft;

  const elapsedMinutes = elapsedSeconds / 60;

  let wpm = 0;

  if (elapsedMinutes > 0) {
    wpm = Math.round(correctCharacters / 5 / elapsedMinutes);
  }

  let accuracy = 100;

  if (typedText.length > 0) {
    accuracy = Math.round((correctCharacters / typedText.length) * 100);
  }

  wpmDisplay.textContent = wpm;
  accuracyDisplay.textContent = accuracy + "%";
}

function startCountdown() {
  timerInterval = setInterval(function () {
    timeLeft--;

    timerDisplay.textContent = timeLeft;

    updateStatistics();

    if (timeLeft <= 0) {
      finishTest();
    }
  }, 1000);
}

typingInput.addEventListener("input", function () {
  if (testFinished) {
    return;
  }

  if (!testStarted && typingInput.value.length > 0) {
    testStarted = true;

    startCountdown();
  }

  updateParagraph();

  updateStatistics();

  if (typingInput.value === selectedParagraph) {
    finishTest();
  }
});

function finishTest() {
  if (testFinished) {
    return;
  }

  testFinished = true;

  clearInterval(timerInterval);

  typingInput.disabled = true;

  updateStatistics();

  const typedText = typingInput.value;

  let correctCharacters = 0;

  for (let i = 0; i < typedText.length; i++) {
    if (typedText[i] === selectedParagraph[i]) {
      correctCharacters++;
    }
  }

  const finalWPM = Number(wpmDisplay.textContent);

  const finalAccuracy = Number(accuracyDisplay.textContent.replace("%", ""));

  const incorrectCharacters = typedText.length - correctCharacters;

  sessionStorage.setItem("finalWPM", finalWPM);

  sessionStorage.setItem("finalAccuracy", finalAccuracy);

  sessionStorage.setItem("correctCharacters", correctCharacters);

  sessionStorage.setItem("incorrectCharacters", incorrectCharacters);

  sessionStorage.setItem("typedCharacters", typedText.length);

  sessionStorage.setItem("testDuration", testDuration);

  window.location.href = "results.html";
}

restartButton.addEventListener("click", function () {
  startTest();
});

startTest();
