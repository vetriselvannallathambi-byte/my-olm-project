# Online Learning Motivation (OLM)
## A Gamified AI-Driven Learning Accountability System

### Complete System Design & Implementation Guide
**Version 1.0 | Final Year Engineering Project**

---

## Table of Contents
1. [Problem Statement](#problem-statement)
2. [Solution Overview](#solution-overview)
3. [System Architecture](#system-architecture)
4. [Technology Stack](#technology-stack)
5. [Data Flow](#data-flow)
6. [Database Schema](#database-schema)
7. [Security Design (RLS)](#security-design-rls)
8. [Component Details](#component-details)
9. [API Contracts](#api-contracts)
10. [Setup Guide](#setup-guide)

---

## Problem Statement

Online learning platforms suffer from **40–80% dropout rates** due to:
- ❌ Lack of motivation and accountability
- ❌ No sense of urgency
- ❌ Delayed or missing feedback
- ❌ Fragmented learning across platforms
- ❌ No visibility for teachers/institutions

---

## Solution Overview

OLM provides a **universal learning tracking system** that:

| Feature | Benefit |
|---------|---------|
| 🔗 **Cross-Platform Tracking** | Unified activity from YouTube, Udemy, Coursera, Khan Academy |
| 🎮 **Deep Gamification** | XP, Levels, Streaks, Badges create addictive engagement |
| 🤖 **AI Coaching** | Predicts dropout risk, sends personalized motivation |
| 👥 **Role-Based Access** | Students, Teachers, Management each see relevant data |
| ⚡ **Real-Time Sync** | Instant updates via Supabase Realtime |
| 📱 **PWA + Extension** | Works on desktop browser with offline support |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              USER'S BROWSER                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────┐    ┌─────────────────────────────────────┐ │
│  │     CHROME EXTENSION        │    │         REACT PWA                   │ │
│  │  ┌─────────────────────┐    │    │  ┌─────────────────────────────┐    │ │
│  │  │   Content Scripts   │    │    │  │   Role-Based Dashboards     │    │ │
│  │  │  - YouTube Tracker  │    │    │  │  • Student (XP, Streaks)    │    │ │
│  │  │  - Udemy Tracker    │    │    │  │  • Teacher (Analytics)      │    │ │
│  │  │  - Coursera Tracker │    │    │  │  • Management (Insights)    │    │ │
│  │  │  - Idle Detection   │    │    │  └─────────────────────────────┘    │ │
│  │  └──────────┬──────────┘    │    │                                     │ │
│  │             │               │    │  ┌──────────────────────────────┐   │ │
│  │  ┌──────────▼──────────┐    │    │  │   Gamification Components    │   │ │
│  │  │  Background Worker  │    │    │  │  • XP Progress Bar          │   │ │
│  │  │  - Activity Queue   │    │    │  │  • Level Badge              │   │ │
│  │  │  - Supabase Sync    │    │    │  │  • Streak Counter           │   │ │
│  │  │  - Token Storage    │    │    │  │  • Achievement Display      │   │ │
│  │  └──────────┬──────────┘    │    │  └──────────────────────────────┘   │ │
│  │             │               │    │                                     │ │
│  └─────────────┼───────────────┘    │  ┌──────────────────────────────┐   │ │
│                │                    │  │   Service Worker (Offline)   │   │ │
│                │                    │  └──────────────────────────────┘   │ │
│                │                    │                                     │ │
│                │                    └──────────────────┬──────────────────┘ │
└────────────────┼───────────────────────────────────────┼────────────────────┘
                 │                                       │
                 │   REST API                           │ Realtime WebSocket
                 │                                       │
┌────────────────┼───────────────────────────────────────┼────────────────────┐
│                ▼                                       ▼                    │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         SUPABASE CLOUD                               │   │
│  ├─────────────────────────────────────────────────────────────────────┤   │
│  │                                                                       │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────┐  │   │
│  │  │   Auth       │  │  PostgreSQL  │  │   Realtime   │  │  Edge    │  │   │
│  │  │ • OAuth      │  │  • profiles  │  │ • Broadcast  │  │ Functions│  │   │
│  │  │ • JWT Tokens │  │  • activity  │  │ • Presence   │  │ • AI API │  │   │
│  │  │ • RLS        │  │  • points    │  │ • Subscribe  │  │ • Cron   │  │   │
│  │  └──────────────┘  │  • streaks   │  └──────────────┘  └────┬─────┘  │   │
│  │                    │  • badges    │                          │        │   │
│  │                    └──────────────┘                          │        │   │
│  │                                                              │        │   │
│  └──────────────────────────────────────────────────────────────┼───────┘   │
│                         SUPABASE BACKEND                        │           │
└─────────────────────────────────────────────────────────────────┼───────────┘
                                                                  │
                                                                  ▼
                                                    ┌─────────────────────────┐
                                                    │      OPENAI API          │
                                                    │   • Dropout Prediction   │
                                                    │   • Motivation Messages  │
                                                    └─────────────────────────┘
```

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend PWA** | React + HTML/CSS/JS | Role-based dashboards, gamification UI |
| **Browser Extension** | Chrome Manifest V3 | Universal activity tracking |
| **Backend** | Supabase | Auth, Database, Realtime, Edge Functions |
| **Database** | PostgreSQL | All persistent data storage |
| **AI Layer** | Supabase Edge Functions + OpenAI | Motivation & dropout prediction |
| **Auth** | Supabase Auth | JWT-based, role-based access control |

---

## Data Flow

### Flow 1: Activity Tracking (Extension → Supabase → PWA)

```
1. USER watches YouTube video
2. EXTENSION content script detects video playing
3. EXTENSION tracks: URL, duration, idle time, tab switches
4. BACKGROUND WORKER batches activity data
5. BACKGROUND WORKER calls Supabase REST API with auth token
6. SUPABASE inserts activity_log record
7. SUPABASE trigger calculates XP, updates points/streaks
8. SUPABASE REALTIME broadcasts update
9. PWA receives realtime event, updates dashboard instantly
```

### Flow 2: AI Motivation (Supabase Edge Function)

```
1. CRON JOB triggers Edge Function daily
2. EDGE FUNCTION queries activity_logs for past 7 days
3. EDGE FUNCTION analyzes:
   - Average study time
   - Streak consistency
   - Distraction patterns
   - Time since last activity
4. EDGE FUNCTION calls OpenAI API with context
5. OPENAI returns personalized motivation message
6. EDGE FUNCTION stores in ai_insights table
7. PWA displays latest AI insight on dashboard
```

### Flow 3: Role-Based Dashboard Access

```
STUDENT LOGIN:
→ RLS allows SELECT on own profile, activity, points, streaks, badges
→ Dashboard shows personal gamification stats

TEACHER LOGIN:
→ RLS allows SELECT on assigned students' profiles, activity
→ Dashboard shows student engagement analytics

MANAGEMENT LOGIN:
→ RLS allows SELECT on all profiles, activity
→ Dashboard shows institutional-level analytics
```

---

## Database Schema

### Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────────┐       ┌──────────────────┐
│    profiles     │       │   activity_logs     │       │     points       │
├─────────────────┤       ├─────────────────────┤       ├──────────────────┤
│ id (FK→auth)    │──┐    │ id                  │       │ id               │
│ email           │  │    │ user_id (FK)────────│───────│ user_id (FK)─────│
│ display_name    │  │    │ platform            │       │ xp_total         │
│ role            │  │    │ url                 │       │ level            │
│ created_at      │  │    │ activity_type       │   ┌───│ last_updated     │
│ institution_id  │  │    │ duration_seconds    │   │   └──────────────────┘
└─────────────────┘  │    │ idle_seconds        │   │
                     │    │ distractions        │   │   ┌──────────────────┐
                     │    │ created_at          │   │   │     streaks      │
                     │    └─────────────────────┘   │   ├──────────────────┤
                     │                              │   │ id               │
                     │    ┌─────────────────────┐   │   │ user_id (FK)─────│
                     │    │      badges         │   │   │ current_streak   │
                     │    ├─────────────────────┤   │   │ longest_streak   │
                     │    │ id                  │   │   │ last_active_date │
                     └────│ user_id (FK)        │   │   └──────────────────┘
                          │ badge_type          │   │
                          │ earned_at           │   │   ┌──────────────────┐
                          └─────────────────────┘   │   │   ai_insights    │
                                                    │   ├──────────────────┤
┌─────────────────────┐                             │   │ id               │
│    assignments      │                             └───│ user_id (FK)     │
├─────────────────────┤                                 │ insight_type     │
│ id                  │                                 │ message          │
│ teacher_id (FK)     │                                 │ risk_score       │
│ student_id (FK)     │                                 │ created_at       │
│ created_at          │                                 └──────────────────┘
└─────────────────────┘
```

---

## Security Design (RLS)

### Row Level Security Policies

| Table | Policy | Rule |
|-------|--------|------|
| `profiles` | Students see own | `auth.uid() = id` |
| `profiles` | Teachers see assigned | `EXISTS(SELECT 1 FROM assignments WHERE teacher_id = auth.uid() AND student_id = profiles.id)` |
| `profiles` | Management sees all | `role = 'management'` (from profile lookup) |
| `activity_logs` | Students own only | `auth.uid() = user_id` |
| `points` | Students own only | `auth.uid() = user_id` |
| `streaks` | Students own only | `auth.uid() = user_id` |
| `badges` | Students own only | `auth.uid() = user_id` |

---

## Component Details

### A. Progressive Web App (PWA)
See `/olm-pwa/README.md` for full details.
- **Manifest**: Enables "Add to Home Screen"
- **Service Worker**: Caches assets for offline support
- **Dashboards**: React components per role
- **Gamification UI**: Visual feedback for engagement

### B. Chrome Extension
See `/olm-extension/README.md` for full details.
- **Manifest V3**: Modern Chrome extension architecture
- **Content Scripts**: Inject into learning platforms
- **Service Worker**: Background data sync
- **Popup**: Quick stats and login

### C. Supabase Backend
See `/supabase/README.md` for full details.
- **Auth**: Email/password + OAuth providers
- **Database**: PostgreSQL with RLS
- **Realtime**: WebSocket subscriptions
- **Edge Functions**: Serverless AI processing

### D. AI Integration
See `/supabase/functions/README.md` for full details.
- **Dropout Prediction**: Analyzes activity patterns
- **Motivation Engine**: Generates personalized messages
- **Fallback Logic**: Rule-based when OpenAI unavailable

---

## Gamification System

### XP Calculation

| Activity | Base XP | Bonus Multiplier |
|----------|---------|------------------|
| 1 minute of video | 5 XP | 1.5x if streak ≥ 7 |
| Complete a lesson | 50 XP | 2x if no distractions |
| Daily login | 20 XP | 1.2x per streak day |
| No tab switching | — | 1.25x bonus |

### Level Thresholds

| Level | XP Required | Title |
|-------|-------------|-------|
| 1 | 0 | Novice Learner |
| 2 | 500 | Curious Mind |
| 3 | 1,500 | Dedicated Student |
| 4 | 3,500 | Knowledge Seeker |
| 5 | 7,000 | Learning Champion |
| 6 | 12,000 | Wisdom Master |
| 7 | 20,000 | Guru of Knowledge |

### Badge Types

| Badge | Criteria |
|-------|----------|
| 🔥 **Flame Starter** | 3-day streak |
| 📚 **Week Warrior** | 7-day streak |
| 🏆 **Marathon Mind** | 30-day streak |
| ⚡ **Speed Demon** | 2 hours in one session |
| 🎯 **Focus Master** | 0 distractions in 1 hour |
| 🌅 **Early Bird** | Learn before 8 AM |
| 🦉 **Night Owl** | Learn after 10 PM |

---

## Setup Guide

### Prerequisites
1. Node.js 18+ installed
2. Chrome browser
3. Supabase account (free tier works)
4. OpenAI API key (optional, for AI features)

### Installation Steps

```bash
# 1. Clone the project
git clone [repository-url]
cd olm-project

# 2. Setup Supabase
# - Create new project at supabase.com
# - Run SQL migrations from /supabase/migrations/
# - Enable Row Level Security on all tables
# - Deploy Edge Functions from /supabase/functions/

# 3. Setup PWA
cd olm-pwa
npm install
# Create .env file with Supabase credentials
npm start

# 4. Setup Extension
# - Open chrome://extensions/
# - Enable Developer Mode
# - Click "Load unpacked"
# - Select /olm-extension folder

# 5. Configure Extension
# - Click extension icon
# - Login with Supabase credentials
# - Start learning!
```

---

## API Contracts

### Extension → Supabase

**POST /rest/v1/activity_logs**
```json
{
  "user_id": "uuid",
  "platform": "youtube",
  "url": "https://youtube.com/watch?v=...",
  "activity_type": "video_watch",
  "duration_seconds": 300,
  "idle_seconds": 15,
  "distractions": 2
}
```

### AI Edge Function Response
```json
{
  "insight_type": "motivation",
  "message": "Great job maintaining your 5-day streak! Keep going!",
  "risk_score": 0.15,
  "recommendations": [
    "Try studying at 9 AM tomorrow - you focus best in mornings",
    "Your Udemy course is 80% complete - finish it this week!"
  ]
}
```

---

## Folder Structure Summary

```
olm-project/
├── SYSTEM_DESIGN.md          # This document
├── olm-pwa/                  # React Progressive Web App
│   ├── public/               # Static assets, manifest, service worker
│   └── src/                  # React source code
├── olm-extension/            # Chrome Extension (Manifest V3)
│   ├── manifest.json         # Extension configuration
│   ├── background/           # Service worker
│   ├── content/              # Content scripts
│   └── popup/                # Extension popup UI
└── supabase/                 # Supabase configuration
    ├── migrations/           # SQL schema files
    └── functions/            # Edge Functions
```

---

## Conclusion

This system design provides a **complete, production-ready architecture** for the Online Learning Motivation platform. The combination of:

- **Universal Tracking** via Chrome Extension
- **Deep Gamification** with XP, levels, streaks, badges
- **AI-Powered Coaching** for dropout prevention
- **Real-Time Sync** via Supabase
- **Role-Based Access** for students, teachers, and management

...creates an addiction-level engagement system that transforms the online learning experience.

---

*Document prepared for Final Year Engineering Project Viva Presentation*
