const settingsButton = document.getElementById("settings-button");
const settingsDropdown = document.getElementById("settings-dropdown");

const themeSelect = document.getElementById("theme-select");
const durationSelect = document.getElementById("duration-select");

settingsButton.addEventListener("click", function () {
  settingsDropdown.classList.toggle("active");
});

document.addEventListener("click", function (event) {
  if (
    !settingsButton.contains(event.target) &&
    !settingsDropdown.contains(event.target)
  ) {
    settingsDropdown.classList.remove("active");
  }
});

function applyTheme(theme) {
  document.body.classList.toggle("light-mode", theme === "light");
}

const savedTheme = localStorage.getItem("theme") || "dark";

themeSelect.value = savedTheme;
applyTheme(savedTheme);

themeSelect.addEventListener("change", function () {
  const selectedTheme = themeSelect.value;

  applyTheme(selectedTheme);

  localStorage.setItem("theme", selectedTheme);
  applyTheme(selectedTheme);
});

const savedDuration = sessionStorage.getItem("testDuration") || "60";

durationSelect.value = savedDuration;

durationSelect.addEventListener("change", function () {
  const selectedDuration = durationSelect.value;

  sessionStorage.setItem("testDuration", selectedDuration);
});

const registrationForm = document.getElementById("registration-form");

registrationForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const fullName = document.getElementById("fullname").value.trim();
  const email = document.getElementById("email").value.trim();
  const username = document.getElementById("username").value.trim();

  sessionStorage.setItem("fullName", fullName);
  sessionStorage.setItem("email", email);
  sessionStorage.setItem("username", username);

  window.location.href = "test.html";
});
