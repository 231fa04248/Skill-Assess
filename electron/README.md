## Secure Browser

This Electron shell turns the exam portal into a controlled desktop app.

### Development

- `npm install`
- `npm run secure-browser:dev`

This starts:

- React frontend on `http://localhost:3000`
- backend on `http://localhost:5000`
- Electron secure browser window

### Desktop controls

- blocks external windows and navigation
- hides browser chrome and menu bar
- switches to kiosk mode on `/instructions`, `/exam`, `/coding`, and `/result`
- blocks common refresh/devtools shortcuts
- prevents downloads during exam mode
- re-focuses the window when it loses focus

### Important limitation

Electron gives much more control than a normal browser, but it still cannot fully block some
OS-level shortcuts like native Safe Exam Browser does. For that level of lockdown, you still
need a true native secure-browser product or additional OS policy controls.
