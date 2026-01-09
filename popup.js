// Popup script: save profile and instruct content script to autofill
const $ = (id) => document.getElementById(id);

const defaultProfile = {
  fullName: "Vivek Bhat",
  email: "vivek.bhat@example.com",
  phone: "+91 98765 43210",
  skills: "HTML, CSS, React, Node.js, TypeScript, 1 years experience",
};

function setBusy(isBusy) {
  $("save").disabled = isBusy;
  $("autofill").disabled = isBusy;
}

function showStatus(msg, type = "") {
  const s = $("status");
  s.textContent = msg;
  s.className = type ? `status ${type}` : "status";
  if (!msg) return;
  // auto-clear on success, keep errors visible a bit longer
  const timeout = type === "error" ? 3500 : 1800;
  setTimeout(() => {
    s.textContent = "";
    s.className = "status";
  }, timeout);
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function loadProfile() {
  try {
    const data = await chrome.storage.local.get("profile");
    const profile = data.profile || defaultProfile;
    $("fullName").value = profile.fullName || "";
    $("email").value = profile.email || "";
    $("phone").value = profile.phone || "";
    $("skills").value = profile.skills || "";
  } catch (e) {
    console.error(e);
  }
}

async function saveProfile() {
  const profile = {
    fullName: $("fullName").value.trim(),
    email: $("email").value.trim(),
    phone: $("phone").value.trim(),
    skills: $("skills").value.trim(),
  };

  if (!profile.fullName) return showStatus("Please enter a name", "error");
  if (profile.email && !validateEmail(profile.email))
    return showStatus("Invalid email", "error");

  try {
    setBusy(true);
    await chrome.storage.local.set({ profile });
    showStatus("Saved", "success");
  } catch (e) {
    console.error(e);
    showStatus("Save failed", "error");
  } finally {
    setBusy(false);
  }
}

function sendAutofill() {
  setBusy(true);
  chrome.storage.local.get("profile", (data) => {
    const profile = data && data.profile ? data.profile : defaultProfile;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || !tabs.length) {
        showStatus("No active tab", "error");
        setBusy(false);
        return;
      }

      chrome.tabs.sendMessage(
        tabs[0].id,
        { action: "autofill", payload: profile },
        (response) => {
          if (chrome.runtime.lastError) {
            showStatus("Unable to contact page", "error");
            console.error(chrome.runtime.lastError);
          } else {
            showStatus(
              response?.filled
                ? `Filled ${response.filled}`
                : "No fields found",
              response?.filled ? "success" : "error"
            );
          }
          setBusy(false);
        }
      );
    });
  });
}

// prevent form submit on enter
document.addEventListener("DOMContentLoaded", () => {
  loadProfile();
  $("save").addEventListener("click", saveProfile);
  $("autofill").addEventListener("click", sendAutofill);
  document
    .getElementById("profileForm")
    .addEventListener("submit", (e) => e.preventDefault());
});
