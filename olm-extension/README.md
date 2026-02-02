# OLM - Chrome Extension

## Overview
Chrome Extension (Manifest V3) that tracks learning activity across multiple educational platforms and syncs with Supabase.

## Supported Platforms
- 📺 YouTube
- 🎓 Udemy
- 📘 Coursera
- 🧠 Khan Academy
- 💼 LinkedIn Learning
- 📄 Google Docs
- 🎯 edX
- 🎨 Skillshare
- 💻 Pluralsight

## Features
- 🔍 **Automatic Detection**: Detects when you're on a learning platform
- ⏱️ **Time Tracking**: Tracks duration, idle time, and focus
- 👀 **Distraction Detection**: Counts tab switches
- ⚡ **XP Notifications**: Shows XP earned on the page
- 🔄 **Background Sync**: Batches and syncs data to Supabase
- 📊 **Popup Stats**: Quick view of your progress

## Installation

### 1. Configure Supabase
Edit `background/supabase-client.js`:
```javascript
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
```

### 2. Load Extension in Chrome
1. Open `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `olm-extension` folder

### 3. Sign In
1. Click the OLM extension icon
2. Enter your email and password
3. Start learning!

## Folder Structure
```
olm-extension/
├── manifest.json           # Extension manifest (V3)
├── background/
│   ├── service-worker.js   # Background processing
│   └── supabase-client.js  # Supabase REST API client
├── content/
│   └── tracker.js          # Content script for tracking
├── popup/
│   ├── popup.html          # Popup interface
│   ├── popup.css           # Popup styles
│   └── popup.js            # Popup logic
└── icons/                  # Extension icons
```

## How It Works

### Content Script (`tracker.js`)
1. Detects if current page is a learning platform
2. Tracks video playing state, scroll, mouse activity
3. Counts tab switches as "distractions"
4. Sends heartbeat data to background worker

### Background Worker (`service-worker.js`)
1. Receives activity data from content scripts
2. Queues activities for batch processing
3. Syncs with Supabase REST API
4. Handles authentication and token refresh
5. Manages local stats in chrome.storage

### Popup (`popup.js`)
1. Shows login form or current stats
2. Displays XP, streak, and level
3. Quick access to full dashboard

## Permissions Required
- `storage`: Store auth tokens and local stats
- `tabs`: Track which learning platform is active
- `alarms`: Periodic sync scheduling
- `idle`: Detect when user is away

## Privacy
- Only tracks activity on educational platforms
- Data is stored in your own Supabase database
- No data is shared with third parties
- Extension can be disabled at any time

## Troubleshooting

### Extension not tracking
- Check if you're on a supported platform
- Make sure you're logged in via the popup
- Check console for errors (right-click extension → Inspect)

### Data not syncing
- Verify Supabase credentials in `supabase-client.js`
- Check network tab in devtools for API errors
- Ensure RLS policies are correctly set up

## License
MIT
