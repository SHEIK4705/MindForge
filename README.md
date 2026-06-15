# MindForge AI

**AI-Powered Builder Workspace & Project Memory Platform**

MindForge is an AI-powered builder workspace designed for developers, students, founders, and creators who want to stay focused while never losing important project knowledge.

Modern builders work across many tools at once — GitHub, ChatGPT, documentation sites, tutorials, notes, and browser tabs. Important decisions, resources, and implementation details often get lost. MindForge solves this by combining project memory, workflow intelligence, productivity tracking, and gamification in one platform.

It includes a web dashboard and browser extension that work together to help users maintain focus, save useful resources, document decisions, track workflows, and build a searchable project knowledge base.

---

## Project Overview

MindForge is not just a productivity tracker. It is an AI-powered workspace that helps builders:

* stay focused during work sessions
* save important project decisions
* organize useful resources
* search previous project knowledge
* track workflow patterns
* reward productive behavior

The main idea is simple:

> **Help builders work better and remember everything that matters.**

---

## Problem Statement

Builders and development teams often lose critical project knowledge across multiple tools and platforms.

Common challenges include:

* forgotten architectural decisions
* scattered project resources and documentation
* context switching between many tools
* lack of visibility into workflow patterns
* difficulty revisiting previous project decisions
* reduced productivity due to information fragmentation

MindForge addresses these challenges by providing a unified workspace that combines project memory, workflow analytics, focus management, and gamified productivity.

---

## Solution Overview

MindForge combines productivity tracking with an intelligent project memory system.

It helps users:

* manage focus sessions
* track workflow behavior
* save project decisions
* store learning resources
* review project timelines
* search project memory using AI-style retrieval
* unlock rewards for consistent work habits

Instead of only tracking activity, MindForge helps users preserve knowledge and improve how they work.

---

## Core Features

### Project Brain

A second brain for builders.

Users can:

* save project decisions
* store technical notes
* document architecture choices
* organize useful resources
* search project knowledge
* review project history through a timeline

### Ask Project Brain

Users can ask questions about their project memory.

Examples:

* Why did we choose Firebase?
* Show all authentication decisions.
* What resources were used for React?
* Show deployment notes.
* What happened last week in this project?

MindForge searches across decisions, notes, resources, and timeline entries to return relevant results.

### Decision Memory

Store important decisions with:

* title
* reason
* date
* context

This prevents teams from repeating the same discussions again and again.

### Resource Vault

Save and organize:

* documentation
* GitHub repositories
* tutorials
* articles
* references
* learning resources

### Knowledge Timeline

A chronological history of project activity showing:

* decisions
* resources
* notes
* milestones
* updates

### Workflow Analytics

Track meaningful productivity signals such as:

* focus score
* deep work time
* context stability
* focus health
* workflow duration
* productivity trends

### Smart Workspace Detection

Automatically detect frequent resource combinations such as:

* GitHub + ChatGPT + Firebase Docs
* StackOverflow + MDN + React Docs

Users can save and relaunch these workspaces.

### Focus Sessions

Structured work sessions with:

* custom duration
* goals
* session analytics
* progress tracking

### AI Coach

Provides smart insights such as:

* longest focus session
* most productive workflow
* most used learning resource
* productivity improvement trends

### Gamification & Rewards

Motivate users with:

* XP
* levels
* badges
* streaks
* daily challenges

Example badges:

* Knowledge Architect
* Documentation Master
* Resource Collector
* Research Ninja
* Workflow Wizard

### Google Authentication

Secure login powered by Firebase:

* Google Sign-In
* Email & Password Authentication
* Protected routes
* User profiles

### Browser Extension

The MindForge extension helps users:

* track focus sessions
* monitor workflows
* save resources
* launch workspaces
* sync data with the dashboard

---

## Pages

### Landing Page

Project introduction, product story, and feature showcase.

### Login / Signup

Firebase-powered authentication with Google Sign-In.

### Dashboard

Main productivity view with focus metrics, analytics, and quick actions.

### Project Brain

Decision Memory, Resource Vault, Notes, Timeline, and Ask Project Brain.

### Analytics

Workflow charts, trend analysis, and productivity insights.

### Rewards

XP, badges, streaks, and unlockable rewards.

### Profile

User summary, activity, and achievements.

### Settings

Focus duration, notifications, blocker preferences, and customization options.

---

## Tech Stack

| Layer            | Technology                   |
| ---------------- | ---------------------------- |
| Frontend         | React 19                     |
| Build Tool       | Vite                         |
| Styling          | Tailwind CSS                 |
| Animation        | Framer Motion                |
| Charts           | Recharts                     |
| Authentication   | Firebase Authentication      |
| Database         | Cloud Firestore              |
| Hosting          | Firebase Hosting             |
| Storage          | Firebase Storage             |
| Extension        | Chrome Extension Manifest V3 |
| State Management | React Context API            |

---

## Project Structure

```bash
MindForge/
├── public/
│   ├── icons/
│   ├── background.js
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   └── blocked.html
├── src/
│   ├── components/
│   ├── contexts/
│   ├── lib/
│   ├── pages/
│   ├── services/
│   └── utils/
├── tailwind.config.js
├── vite.config.js
├── package.json
├── firebase.json
├── README.md
└── mindforge-extension.zip
```

---

## Architecture

```text
Browser Extension
        ↓
Workflow Tracking
        ↓
Firebase Authentication
        ↓
Cloud Firestore
        ↓
MindForge Dashboard
        ↓
Project Brain
        ↓
Knowledge Retrieval & Analytics
```

---

## Live Demo

**Website:**
https://mind-5b678.web.app

**Extension:** 
1. Go to releases page 
2. Download the mindforge-extension.zip file
3. Unzip "mindforge-extension.zip"
4. Open Chrome -> Extensions
5. Enable Developer Mode
6. Click "Load unpacked"
7. Select the extracted folder

**Link:**
https://github.com/SHEIK4705/MindForge/releases/tag/v1.0.0

---

## Installation Instructions

### 1. Clone the Repository

```bash
git clone https://github.com/SHEIK4705/MindForge.git
cd MindForge
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the root folder.

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Run the Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

### 5. Build for Production

```bash
npm run build
```

### 6. Deploy to Firebase Hosting

```bash
firebase deploy --only hosting
```

---

## Firebase Setup

1. Go to the Firebase Console.
2. Create a Firebase project.
3. Enable **Authentication**.
4. Enable **Google Sign-In** and **Email/Password**.
5. Enable **Cloud Firestore**.
6. Create the database in production mode.
7. Add your live domain to **Authorized Domains** in Firebase Authentication settings.

---

## Browser Extension Installation

### Manual Installation

1. Download the extension ZIP from GitHub Releases.
2. Extract the ZIP file.
3. Open Chrome and go to:

```text
chrome://extensions
```

4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the extracted extension folder.
7. Click the **Puzzle icon** (🧩) in your Chrome toolbar, find **MindForge**, and click the **Pin** icon to make it visible.
8. The extension is now ready to use and will connect to your dashboard!

---

## Features Summary

* Focus session management
* Workflow analytics
* Project Brain
* Decision memory
* Resource vault
* Ask Project Brain
* Knowledge timeline
* Smart workspace detection
* Gamification and rewards
* Google authentication
* Browser extension integration

---

## Team Details

**Team Name:** TechFlash

**Hackathon:** OSC AI Build 1.0

**Theme:** Future of Productivity

**Project Type:** AI-Powered Builder Workspace

**Project Name:** MindForge AI

**Team Members:**

* Sheik Mohammed Arif A (TL)
* Abul Suraih M
* Aafifa hani A
* Afridha S

---

## Future Scope

* Team collaboration features
* Shared Project Brain
* AI decision recommendations
* Workspace templates
* Cross-device synchronization
* Advanced resource intelligence
* Team productivity insights
* Chrome Web Store publishing

---

## Submission Links

**Live Demo:**
https://mind-5b678.web.app

**GitHub Repository:**
https://github.com/SHEIK4705/MindForge

**Extension Download:**
https://github.com/SHEIK4705/MindForge/releases/download/v1.0.0/mindforge-extension.zip

---

## Final Pitch

> MindForge is an AI-powered Builder Workspace that helps users stay focused, preserve project knowledge, and retrieve important decisions and resources instantly.


