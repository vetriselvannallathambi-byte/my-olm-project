# OLM - Online Learning Motivation

A gamified AI-driven learning accountability system with a browser extension for tracking and blocking.

## 🚀 Quick Deployment Guide

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) account (free tier works)
- Chrome/Edge browser (for extension)

---

## 📦 Step 1: Set Up Supabase

1. **Create a new Supabase project** at [app.supabase.com](https://app.supabase.com)

2. **Run Database Migrations**
   - Go to **SQL Editor** in your Supabase dashboard
   - Run the migration files in order from `supabase/migrations/`:
     ```
     001_initial_schema.sql
     002_rls_policies.sql
     003_fix_rls_insert.sql
     004_repair_permissions.sql
     005_create_daily_summaries.sql
     005_fix_auto_profile.sql
     006_create_assignments.sql
     007_realtime_tracking.sql
     008_teacher_features.sql
     009_blocker_system.sql
     010_gamification_rpc.sql
     ```

3. **Get your credentials**
   - Go to **Settings > API**
   - Copy your **Project URL** and **anon public key**

---

## 🌐 Step 2: Deploy PWA

1. **Configure Environment**
   ```bash
   cd olm-pwa
   cp .env.example .env
   ```
   
   Edit `.env` with your Supabase credentials:
   ```
   REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co
   REACT_APP_SUPABASE_ANON_KEY=your-anon-key-here
   ```

2. **Install Dependencies & Build**
   ```bash
   npm install
   npm run build
   ```

3. **Deploy Options**

   **Option A: Vercel (Recommended)**
   ```bash
   npx vercel
   ```
   
   **Option B: Netlify**
   - Drag and drop the `build` folder to Netlify
   
   **Option C: Static Hosting**
   - Upload the `build` folder to any static host

4. **Update Extension URLs** (Important!)
   After deployment, update `olm-extension/manifest.json`:
   ```json
   "externally_connectable": {
     "matches": [
       "https://your-app-domain.com/*"
     ]
   }
   ```
   
   And `olm-extension/content_scripts` matches.

---

## 🧩 Step 3: Install Extension

1. **Open Chrome/Edge Extensions**
   - Navigate to `chrome://extensions/`
   - Enable **Developer mode** (top right)

2. **Load Unpacked Extension**
   - Click **Load unpacked**
   - Select the `olm-extension` folder

3. **Enable Incognito Mode** (Optional)
   - Click **Details** on the OLM extension
   - Toggle **Allow in Incognito**

4. **Pin the Extension**
   - Click the puzzle icon in browser toolbar
   - Pin OLM for easy access

---

## ✅ Verification Checklist

### PWA
- [ ] Login page loads correctly
- [ ] User can sign up with student/teacher role
- [ ] Dashboard displays XP, streaks, badges
- [ ] "Start Focus Session" button works
- [ ] Extension bridge shows "connected"

### Extension
- [ ] Popup shows user info when logged in via PWA
- [ ] Blocked sites redirect to focus page during session
- [ ] XP overlay appears on educational sites
- [ ] Incognito mode blocking works (if enabled)

### Database
- [ ] Profiles table populates on sign-up
- [ ] Points table tracks XP
- [ ] Blocked/Allowed sites seeds are present
- [ ] RLS policies work correctly

---

## 🔧 Troubleshooting

### "Extension context invalidated"
- Reload the PWA page after reloading the extension

### "relation does not exist"
- Run all database migrations in order
- Check Supabase SQL editor for errors

### Blocking not working
- Ensure user role is "student"
- Check that a focus session is active
- Verify blocked_sites table has entries

### PWA not connecting to extension
- Ensure `externally_connectable` matches your deployed URL
- Check that content script matches include your PWA URL

---

## 📁 Project Structure

```
OLM project/
├── olm-pwa/              # React Progressive Web App
│   ├── public/           # Static assets
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── services/     # Supabase & extension bridge
│   │   └── styles/       # CSS styles
│   └── build/            # Production build output
│
├── olm-extension/        # Chrome Extension
│   ├── manifest.json     # Extension configuration
│   ├── background/       # Service worker
│   ├── content/          # Content scripts
│   ├── popup/            # Extension popup UI
│   └── blocked/          # Blocked page UI
│
└── supabase/
    └── migrations/       # SQL migration files
```

---

## 🎯 Features

- **Gamification**: XP, levels, streaks, badges
- **Role-Based**: Students, Teachers, Management
- **Focus Mode**: Block distracting sites during study
- **Real-time Tracking**: Live XP updates on educational sites
- **PWA**: Installable, offline capable
- **AI Insights**: Personalized learning tips (extensible)

---

## 📄 License

MIT License - Feel free to use and modify!
