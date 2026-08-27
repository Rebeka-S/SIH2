# S.P.O.T - Shikayat Prabhandhan Our Tracking

Frontend-only Smart India Hackathon prototype for civic issue reporting, AI-style department categorization, tracking, and solution management.

## Features

- Colorful, responsive civic innovation UI
- Home, Report Issue, Tracking, and Submitted Reports sections
- Personal details and issue description form
- Browser Speech Recognition voice input with animated waveform
- English, Hindi and Tamil interface/voice language selection
- JPG, PNG, HEIC, MP4, MOV and AVI evidence upload
- Drag-and-drop upload and client-side preview
- Leaflet + OpenStreetMap interactive map
- Browser geolocation support
- Manual address and Jharkhand district selection
- Simulated AI categorization into civic departments
- Automatic unique tracking IDs
- Search and filter submitted reports
- Tracking workflow: Pending → Under Review → In Progress → Resolved
- Add Solution modal with language selection
- LocalStorage persistence; no backend required
- Keyboard focus states, ARIA labels, reduced-motion support
- Mobile responsive layout

## Run locally

No build step is required.

1. Download/clone the repository.
2. Open `index.html` in a modern browser.
3. For the best microphone/geolocation behavior, serve the folder from localhost:

```bash
python -m http.server 5500
```

Then open `http://localhost:5500`.

Chrome/Edge are recommended for the Speech Recognition demo. Browser support varies.

## GitHub Pages

Push the files to a GitHub repository and enable GitHub Pages from the repository's Pages settings. The project is static and can run without a server.

## Project structure

```text
jharkhand-civic-innovates/
├── index.html
├── style.css
├── script.js
├── README.md
├── .gitignore
├── assets/
│   ├── icons/
│   └── images/
└── uploads/
```

## External libraries

- Leaflet 1.9.4 via CDN
- OpenStreetMap tiles

No API key is required for the demo map.

## Demo limitations

This is intentionally frontend-only. "AI categorization" is a deterministic keyword simulation, LocalStorage is used as a mock database, and uploaded files are previewed locally but are not uploaded to a server.

For production, replace the categorization function with an AI/NLP service, add authentication, a real database/object storage, role-based university/industry/government portals, secure file scanning, server-side validation, notifications, audit logs and real workflow APIs.

## Suggested SIH demo flow

Citizen → submit issue → browser AI categorization → tracking ID → Submitted Reports → Add Solution → status becomes Resolved → Tracking page shows the completed workflow.
