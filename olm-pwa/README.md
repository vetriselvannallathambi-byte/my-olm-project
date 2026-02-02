# OLM - React Progressive Web App

## Overview
This is the frontend React PWA for the Online Learning Motivation system. It provides role-based dashboards with gamification features.

## Features
- 🎮 **Gamification**: XP points, levels, streaks, badges
- 👥 **Role-Based Dashboards**: Student, Teacher, Management
- ⚡ **Real-time Updates**: Supabase Realtime subscriptions
- 📱 **PWA**: Installable, offline support, push notifications
- 🔐 **Secure Auth**: Supabase Authentication with RLS

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file in the root:
```env
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run Development Server
```bash
npm start
```

### 4. Build for Production
```bash
npm run build
```

## Folder Structure
```
olm-pwa/
├── public/
│   ├── index.html          # Main HTML with PWA meta tags
│   ├── manifest.json       # PWA manifest
│   └── sw.js               # Service worker
├── src/
│   ├── components/
│   │   ├── auth/           # Authentication components
│   │   ├── dashboards/     # Role-based dashboards
│   │   └── gamification/   # XP, streaks, badges components
│   ├── hooks/              # Custom React hooks
│   ├── services/           # Supabase client & API
│   ├── styles/             # CSS files
│   ├── App.jsx             # Main app with routing
│   └── index.js            # Entry point
└── package.json
```

## Component Overview

### Dashboards
- **StudentDashboard**: Personal gamification stats, XP, streaks, badges, AI insights
- **TeacherDashboard**: Student analytics, engagement tracking, risk indicators
- **ManagementDashboard**: Institution-wide metrics, department comparisons

### Gamification
- **XPBar**: Visual progress bar for XP
- **StreakCounter**: Flame animation streak display
- **BadgeDisplay**: Grid of earned and locked badges
- **LevelProgress**: Level info with progress to next level

## Supabase Setup
1. Create a new Supabase project
2. Run the SQL migrations from `/supabase/migrations/`
3. Enable Row Level Security on all tables
4. Copy your project URL and anon key to `.env`

## Deploying to Vercel
```bash
npm run build
vercel deploy
```

## License
MIT
