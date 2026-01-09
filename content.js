// Content script: receives profile and fills common job application fields

function textMatch(str, pattern) {
  if (!str) return false;
  try {
    return pattern.test(str);
  } catch (e) {
    // fallback if pattern is not a regex
    return str.toLowerCase().includes(String(pattern).toLowerCase());
  }
}

function attrMatches(el, patterns) {
  const attrs = ["id", "name", "placeholder", "aria-label", "class"];
  const hay = attrs
    .map((a) => (el.getAttribute && el.getAttribute(a)) || "")
    .join(" ");
  return patterns.some((p) => textMatch(hay, p));
}

function highlight(el) {
  try {
    const orig = el.style.outline;
    el.style.outline = "2px solid #4CAF50";
    setTimeout(() => (el.style.outline = orig), 2500);
  } catch (e) {}
}

function fillInput(el, value) {
  if (!el) return false;
  try {
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    highlight(el);
    return true;
  } catch (e) {
    return false;
  }
}

function findAndFillText(profile, patterns, value) {
  // look for inputs/textarea elements compatible for text
  const inputs = Array.from(document.querySelectorAll("input,textarea"));
  for (const el of inputs) {
    const tag = el.tagName.toLowerCase();
    const type = (el.type || "").toLowerCase();
    if (
      tag === "input" &&
      [
        "submit",
        "button",
        "hidden",
        "image",
        "file",
        "checkbox",
        "radio",
      ].includes(type)
    )
      continue;

    // do not overwrite fields that already contain user data
    if (el.value && String(el.value).trim().length) continue;

    if (patterns.some((p) => attrMatches(el, [p]))) {
      if (fillInput(el, value)) return el;
    }
  }

  // Fallback logic:
  // If value looks like a multi-line or long text (e.g., skills/experience), prefer textareas first
  const prefersTextarea =
    String(value).length > 30 || String(value).includes("\n");
  if (prefersTextarea) {
    const ta = inputs.find(
      (el) =>
        el.tagName.toLowerCase() === "textarea" &&
        !(el.value && String(el.value).trim().length)
    );
    if (ta) {
      fillInput(ta, value);
      return ta;
    }
  }

  // fallback: first empty textarea or first empty text input
  const fallback = inputs.find((el) => {
    const tag = el.tagName.toLowerCase();
    const type = (el.type || "").toLowerCase();
    if (
      tag === "input" &&
      [
        "submit",
        "button",
        "hidden",
        "image",
        "file",
        "checkbox",
        "radio",
      ].includes(type)
    )
      return false;
    if (el.value && String(el.value).trim().length) return false;
    return (
      tag === "textarea" || (tag === "input" && (type === "text" || !type))
    );
  });
  if (fallback) {
    fillInput(fallback, value);
    return fallback;
  }
  return null;
}

function fillProfile(profile) {
  const results = [];

  // Full Name: try common name labels
  const namePatterns = [
    /\b(full\s*name)\b/i,
    /\b(name|your\s+name|applicant\s+name)\b/i,
    /\b(first\s*name)\b/i,
    /\b(last\s*name)\b/i,
  ];
  const nameEl = findAndFillText(profile, namePatterns, profile.fullName || "");
  if (nameEl) results.push("Full Name");

  // Email
  const emailPatterns = [/email/i];
  const emailEl = findAndFillText(profile, emailPatterns, profile.email || "");
  if (emailEl) results.push("Email");

  // Phone
  const phonePatterns = [/phone|mobile|telephone|contact|cell/i];
  const phoneEl = findAndFillText(profile, phonePatterns, profile.phone || "");
  if (phoneEl) results.push("Phone");

  // Skills / Experience: textarea or summary
  const skillsPatterns = [/skills|experience|summary|about|bio|resume|cover/i];
  const skillsEl = findAndFillText(
    profile,
    skillsPatterns,
    profile.skills || ""
  );
  if (skillsEl) results.push("Skills/Experience");

  return results;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.action !== "autofill") return;
  const payload = msg.payload || {};
  const filled = fillProfile(payload);
  sendResponse({ filled: filled.join(", ") });
});
