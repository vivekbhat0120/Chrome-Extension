# Job Application Autofill (Manifest V3)

Simple Chrome extension (Manifest V3) that adds a popup with user profile fields and an "Autofill Form" button. When clicked it sends the stored profile to the current page's content script which attempts to locate and fill common job application fields (Full Name, Email, Phone, Skills/Experience).

## Files

- `manifest.json` — MV3 manifest, registers the content script and popup
- `popup.html`, `popup.js` — popup UI to edit/save profile and trigger autofill
- `content.js` — content script with DOM detection and fill logic
- `test_pages/test-form.html` — small test page with common fields

## How to load locally (unpacked)

1. Open `chrome://extensions/` in Chrome
2. Enable Developer Mode (top-right)
3. Click "Load unpacked" and select this repository's folder `job-autofill-extension`
4. Open any page with a form (or `test_pages/test-form.html`), click the extension icon → "Autofill Form"

## Notes on detection logic

- Uses heuristics on `id`, `name`, `placeholder`, `aria-label`, and `class` to find fields
- Fills text inputs and textareas; avoids buttons, checkboxes, etc.
- Highlights fields briefly when they are filled
- Designed to be simple and robust for many job application forms; not intrusive

## Testing

Open `test_pages/test-form.html` in the browser and use the popup to `Save` then `Autofill` to verify behavior.

---

If you want, I can add more heuristics (e.g., handle split first/last name inputs, detect skill checkbox groups, or auto-attach to certain domains).
