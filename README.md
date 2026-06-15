# MindForge AI

**AI-Powered Gamified Cognitive Productivity System**

## Quick Start

### Web Application

```bash
cd web
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.
live url: https://mind-5b678.web.app

### Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project called "mindforge-ai"
3. Enable **Authentication** → Enable both **Email/Password** and **Google** (Google Sign-In) providers. For the Google provider, configure the OAuth consent screen and client details.
4. Enable **Cloud Firestore** → Create database in production mode
5. Go to Project Settings → General → Your apps → Add Web App
6. Copy the config object

Create a `.env` file in `web/`:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### Firestore Rules

Add these security rules in Firebase Console → Firestore → Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /sessions/{sessionId} {
      allow read, write: if request.auth != null && resource.data.uid == request.auth.uid;
      allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
    }
    match /rewards/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### Chrome Extension

1. Run the build command inside the `web/` directory to compile the project:
   ```bash
   cd web
   npm run build
   ```
2. The extension is pre-configured with a **Stable Extension ID**: `mfhhnloionmbloediiciafdaaemkdobl` (using the Base64 key declared in `public/manifest.json`).
3. Open `chrome://extensions/` in Google Chrome.
4. Enable **Developer mode** using the toggle switch in the top-right corner.
5. Click **Load unpacked** in the top-left corner.
6. Select the build output directory: `web/dist/` inside your project directory.
7. The MindForge extension icon appears in your toolbar. You can click it to open the mini focus dashboard, save resource bookmarks directly, and launch the full React app.

## Tech Stack

| Layer      | Technology              |
| ---------- | ----------------------- |
| Frontend   | React 19 + Vite         |
| Styling    | Tailwind CSS 3          |
| Animations | Framer Motion           |
| Charts     | Recharts                |
| Auth       | Firebase Authentication |
| Database   | Cloud Firestore         |
| Storage    | Firebase Storage        |
| Extension  | Chrome Manifest V3      |

## Project Structure

```
mindai/
├── web/                        # React web application & Extension
│   ├── public/                 # Extension static assets (copied to build output)
│   │   ├── icons/
│   │   │   └── icon128.svg     # Native SVG extension icon
│   │   ├── background.js       # Service worker (tab and focus tracking)
│   │   ├── manifest.json       # Extension configuration Manifest V3
│   │   ├── popup.html/js/css   # Mini stats extension popup
│   ├── src/
│   │   ├── components/         # Reusable UI components
│   │   │   ├── common/         # ProtectedRoute, etc.
│   │   │   ├── dashboard/      # Dashboard widgets
│   │   │   └── layout/         # Navbar, Sidebar, DashboardLayout
│   │   ├── contexts/           # React Context (AuthContext)
│   │   ├── lib/                # Firebase config
│   │   ├── pages/              # Route pages
│   │   ├── services/           # Firestore CRUD services
│   │   └── utils/              # Scoring engine, AI coach, gamification
│   ├── tailwind.config.js
│   └── vite.config.js
└── README.md
```

## Features

- **Focus Tracking & Metrics** — Track focus score (0-100), deep work hours, tab switches, and idle time.
- **Real-Time Dashboard Sync** — Control focus sessions from either the Chrome extension or the React web app. Live session stats (elapsed time, active website, current score) sync in real-time.
- **Website Blocker Redirect** — Custom lock lists block sites like YouTube or Instagram during focus sessions, redirecting the user to a beautiful, glassmorphic motivational block page (`blocked.html`) and pushing desktop notifications.
- **Window Focus Integration** — Pause tracking when the browser window loses focus (e.g. switching to VS Code or Slack) and resume automatically upon returning.
- **Accurate Idle (AFK) Detection** — Uses Chrome's `idle` API to compute inactive focus time, updating an active focus ratio on the dashboard.
- **Burnout Detection** — AI-powered risk assessment (Low/Medium/High) based on focus habits and work length.
- **AI Productivity Coach** — Rule-based personalized coaching insights generated dynamically from session trends.
- **Project Brain & "Ask Project Brain"** — Document architectural decisions, save useful references in a resource vault, write notes, and query them with an AI search box providing structured answers and match scores.
- **Scrollable Memory Timeline** — Scrollable Y-axis chronological memory feed displaying all decisions, resources, and notes with in-line editing (marks edited entries with an "Edited" label).
- **Daily Challenges & Streaks** — Complete daily focus session goals, save resources, or document decisions to unlock extra XP, badge milestones (e.g., Knowledge Architect, Research Ninja), and rewards.
- **Workspace Customization** — Create, launch, and manage custom URL workspaces directly from the dashboard card. Open resource groups in separate browser tabs in a single click.
- **Interactive Analytics** — 5 interactive charts mapping daily trends, weekly overviews, and top site category distributions.
- **Authentication & Google Sign-In** — Secure registration, login, and Google Sign-in OAuth flow powered by Firebase Auth.

## Pages

1. **Landing Page** — Hero, Features, Gamification Showcase, and Testimonials.
2. **Login / Signup** — Branded split-screen portal with Firebase Auth.
3. **Dashboard** — 5 metric widgets (introducing **Idle Time** and **Active Ratio**), real-time focus panel, and daily trend charts.
4. **Analytics** — Multi-chart analytics dashboard and top sites breakdown.
5. **Rewards** — Streak trackers, level/XP progression, and unlockable audio/themes.
6. **Profile** — Activity summaries and badges showcase.
7. **Settings** — Focus durations, notifications toggles, blocker site lists, and data export.
