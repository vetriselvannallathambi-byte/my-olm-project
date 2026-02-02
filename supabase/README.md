# Supabase Backend

## Overview
This folder contains all Supabase-related configuration, migrations, and Edge Functions for the OLM system.

## Setup

### 1. Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Note your project URL and anon key

### 2. Run Migrations
In the Supabase SQL Editor, run these files in order:
1. `migrations/001_initial_schema.sql` - Creates tables, functions, triggers
2. `migrations/002_rls_policies.sql` - Sets up Row Level Security

### 3. Enable Realtime
In Supabase Dashboard → Database → Replication:
- Enable realtime for: `points`, `streaks`, `badges`, `ai_insights`, `activity_logs`

### 4. Deploy Edge Functions
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-ref

# Deploy function
supabase functions deploy ai-motivation
```

### 5. Set Function Secrets
```bash
supabase secrets set OPENAI_API_KEY=sk-your-key
```

## Database Schema

### Tables
| Table | Purpose |
|-------|---------|
| `profiles` | User profiles with roles |
| `activity_logs` | Learning activity from extension |
| `points` | XP and level tracking |
| `streaks` | Daily streak records |
| `badges` | Earned achievements |
| `assignments` | Teacher-student relationships |
| `ai_insights` | AI-generated motivations |
| `daily_summaries` | Pre-aggregated stats |
| `institutions` | Organizations using OLM |

### Row Level Security
- **Students**: Read/write own data only
- **Teachers**: Read assigned students' data
- **Management**: Read all data in institution

## Edge Functions

### ai-motivation
Generates personalized motivational messages based on learning patterns.

**Trigger Options**:
1. **Manual**: POST request with `{ user_id: "uuid" }`
2. **Cron**: Daily via pg_cron or external scheduler

**Features**:
- Analyzes 7-day activity patterns
- Calculates dropout risk score (0-1)
- Generates AI message via OpenAI (with fallback)
- Stores insight in database

## Folder Structure
```
supabase/
├── migrations/
│   ├── 001_initial_schema.sql   # Tables, functions, triggers
│   └── 002_rls_policies.sql     # Security policies
└── functions/
    └── ai-motivation/
        └── index.ts             # Edge function code
```

## Cron Job Setup (Optional)
To run AI motivation daily, add this to Supabase:

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily at 8 AM UTC
SELECT cron.schedule(
  'daily-motivation',
  '0 8 * * *',
  $$
  SELECT net.http_post(
    url := 'https://your-project.supabase.co/functions/v1/ai-motivation',
    headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY"}'::jsonb,
    body := '{}'::jsonb
  )
  $$
);
```

## Testing

### Test RLS Policies
```sql
-- As a student, should only see own profile
SET request.jwt.claims TO '{"sub": "student-uuid", "role": "authenticated"}';
SELECT * FROM profiles; -- Should return only 1 row

-- As management, should see all
SET request.jwt.claims TO '{"sub": "management-uuid", "role": "authenticated"}';
SELECT * FROM profiles; -- Should return all rows
```

### Test Edge Function
```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/ai-motivation' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{"user_id": "your-user-uuid"}'
```
