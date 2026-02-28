# Spotter — Masterplan

> **Tagline:** "Your AI spotter. Always watching. Always improving."
>
> **USP:** The only gym app that tells you exactly what to do in your *next* session — not just records what happened in your last one.

---

## 1. Project Overview & Objectives

**Spotter** is an AI-powered gym tracking app built for beginners to intermediate lifters who want more than just a log — they want guidance. The app combines frictionless workout tracking with a GPT-4o-powered personal trainer analyst that reviews your performance after every session and delivers specific, actionable recommendations for your next one.

Most gym apps are a rearview mirror. Spotter is a GPS.

### Core Objectives
- Make workout logging fast and effortless during a session
- Deliver PT-quality post-workout analysis and recommendations
- Help users build personalised workout plans through AI-guided onboarding
- Track meaningful progress metrics (PRs, streaks) that keep users motivated
- Monetise through a freemium model with AI features behind a subscription

---

## 2. Target Audience

### Primary Users
- **Beginner to intermediate lifters** — people who have started going to the gym but aren't sure if they're progressing correctly
- **Guidance seekers** — users who can't afford or don't have access to a personal trainer but want that level of insight
- **Consistency builders** — people motivated by streaks, PRs, and visible progress

### User Personas

**Persona 1 — "The Newcomer" (Alex, 24)**
Just joined a gym. Doesn't know what weight to use or when to increase. Wants a plan to follow and someone to tell them if they're doing it right.

**Persona 2 — "The Plateaued Intermediate" (Jordan, 31)**
Been training 1-2 years. Progress has stalled. Follows the same routine. Needs someone to spot the patterns they can't see themselves.

**Persona 3 — "The Busy Consistent" (Sam, 28)**
Trains 3x per week around a busy schedule. Wants minimal friction — log fast, get smart feedback, move on with their day.

---

## 3. Core Features & Functionality

### 3.1 Free Tier (All Users)
| Feature | Description |
|---|---|
| Workout Logging | Log exercises, sets, reps, and weight quickly during a session |
| Manual Workout Builder | Create custom workouts from scratch by selecting exercises |
| Exercise Library | Searchable database of exercises (weights + bodyweight) |
| Personal Records (PRs) | Auto-detected when a new best is achieved — celebrated in-app |
| Streak Tracking | Consistency tracking — current streak and longest streak |
| Workout History | Full history of past sessions |
| Cross-Device Sync | Data synced via Supabase across all devices |
| Authentication | Google, Apple, and optional Email/Password login |

### 3.2 Premium Tier (Subscription)
| Feature | Description |
|---|---|
| AI Post-Workout Analysis | Full session review after every workout with specific, actionable insights |
| Plateau Detection | AI identifies when progress has stalled and suggests corrective actions |
| Weight Progression Suggestions | Specific recommendations (e.g., "Increase bench press by 2.5kg next session") |
| Exercise Swap Recommendations | Suggests alternative exercises when appropriate |
| AI Workout Builder | Generate a fully personalised plan based on goals, availability, and equipment |
| Mid-Session Nudges | Light, non-intrusive suggestions during a workout when relevant |
| Plan Regeneration | Rebuild or adjust your AI plan at any time |

---

## 4. User Experience & Key Flows

### 4.1 Onboarding Flow
1. Sign up (Google / Apple / Email)
2. Quick onboarding questionnaire:
   - What are your goals? (build muscle, get stronger, lose weight, general fitness)
   - How many days per week can you train?
   - What equipment do you have access to? (full commercial gym, dumbbells only, barbell + rack, bodyweight only, etc.)
   - What's your experience level?
   - Any injuries or limitations?
3. AI generates a personalised workout plan
4. User can accept, tweak, or skip and go manual

### 4.2 During Workout Flow
- User starts a session from their plan or a custom workout
- Minimal UI — exercise name, set counter, weight and reps input
- Rest timer (optional)
- Quick, dismissible AI nudge if something relevant is detected (e.g., "Your last 3 sets dropped in reps — consider reducing weight")
- Session ends with a single tap

### 4.3 Post-Workout Analysis Flow (Premium)
- After completing a session, AI analyses:
  - Volume vs previous sessions
  - Rep consistency across sets
  - Weight progression trends
  - Comparison against expected progression
- Delivers a structured report:
  - Session summary
  - Specific recommendations for next session
  - Plateau warnings with suggested fixes
  - Positive reinforcement where earned
- PR notifications are surfaced here if applicable

### 4.4 Progress Dashboard
- **Essential:** PR board, current streak, longest streak
- **Secondary:** Weekly volume charts, body stats (manual entry)

---

## 5. Technical Stack Recommendations

### Frontend
| Layer | Technology | Reason |
|---|---|---|
| Framework | Expo (React Native) | Cross-platform iOS + Android from a single codebase |
| Navigation | Expo Router | File-based routing, works well with Expo ecosystem |
| State Management | Zustand | Lightweight, simple, great for React Native |
| UI Components | NativeWind + custom components | Tailwind-style styling for React Native |

### Backend
| Layer | Technology | Reason |
|---|---|---|
| Runtime | Node.js | Developer familiarity, excellent ecosystem |
| API Style | REST API | Familiar, straightforward, well-suited to this use case |
| Framework | Express.js | Lightweight, fast to build with |
| Authentication | Supabase Auth | Built-in Google, Apple, email/password support |
| Database | Supabase (PostgreSQL) | Relational DB, real-time sync, free tier to start |
| File Storage | Supabase Storage | For profile photos / progress photos (secondary) |
| AI | OpenAI GPT-4o API | Powers all AI analysis, plan generation, and recommendations |
| Payments | RevenueCat | Industry standard for mobile subscriptions (App Store + Play Store) |
| Hosting | Railway or Render | Simple Node.js deployment, affordable at early scale |

### Architecture Overview
```
Expo App (React Native)
       │
       ▼
  Node.js REST API (Express)
       │
       ├──► Supabase (Auth + PostgreSQL + Storage)
       │
       └──► OpenAI GPT-4o API
                │
                └──► Workout analysis, plan generation, recommendations
```

> **Important:** All OpenAI API calls are made server-side from the Node.js backend — never from the app directly. This protects API keys, allows rate limiting between free and premium users, and enables response caching.

---

## 6. Conceptual Data Model

### Core Entities

**Users**
- id, email, display_name, avatar_url
- subscription_tier (free | premium)
- onboarding data (goals, experience_level, equipment, availability, injuries)
- created_at

**Exercises**
- id, name, category (compound | isolation | bodyweight)
- muscle_groups (primary, secondary)
- equipment_required
- description, tips

**Workout Plans**
- id, user_id, name
- source (ai_generated | manual)
- days_per_week, created_at

**Workout Plan Days**
- id, plan_id, day_name
- exercises (ordered list with target sets/reps/weight)

**Workout Sessions**
- id, user_id, plan_day_id (nullable for ad-hoc sessions)
- started_at, completed_at
- notes

**Session Sets**
- id, session_id, exercise_id
- set_number, reps, weight_kg, completed

**Personal Records**
- id, user_id, exercise_id
- weight_kg, reps, achieved_at

**AI Analysis Reports**
- id, session_id, user_id
- summary, recommendations (JSON), plateau_flags (JSON)
- generated_at

---

## 7. AI Integration Design

### GPT-4o Usage Patterns

| Feature | Trigger | Input | Output |
|---|---|---|---|
| Post-Workout Analysis | Session completed | Session sets data + history (last 4-8 weeks) | Structured JSON report |
| Plan Generation | Onboarding complete / plan rebuild | User preferences + equipment | Structured workout plan JSON |
| Mid-Session Nudge | Set logged | Current session data vs history | Short plain-text nudge or null |
| Plateau Detection | Part of post-workout | 4+ weeks of exercise history | Flag + recommendation |

### AI Design Principles
- **Tone:** Professional, PT-style. Authoritative but encouraging. Always explains the *why*.
- **Format:** Structured JSON responses parsed server-side before sending to app — never raw AI text displayed directly
- **Cost Control:** Mid-session nudges are lightweight (short context, cheap). Post-workout analysis is the main AI cost — gated behind premium tier.
- **Caching:** AI-generated workout plans are stored in the database and not regenerated on every request

### Prompt Strategy
- System prompts define the PT persona and output format
- User context (experience level, equipment, goals, history) is injected per request
- Temperature kept low (0.3–0.5) for consistent, reliable fitness recommendations

---

## 8. Monetisation Strategy

### Free Tier
- Full workout logging
- Manual workout builder
- Exercise library
- PR tracking
- Streak tracking
- Workout history
- Cross-device sync

### Premium Tier (Subscription)
- All AI features (post-workout analysis, plateau detection, weight recommendations)
- AI workout plan builder
- Mid-session nudges
- Unlimited plan regenerations

### Pricing Suggestion
- Monthly: ~$9.99/month
- Annual: ~$59.99/year (~50% discount to drive annual commitment)
- Free trial: 7-day premium trial on signup to demonstrate AI value

### Payment Infrastructure
- **RevenueCat** for subscription management across iOS (App Store) and Android (Play Store)
- Supabase stores subscription tier, RevenueCat webhooks update it in real time

---

## 9. UI & Design Principles

- **Dark mode first** — gyms are often dimly lit, dark UI is easier on the eyes mid-workout
- **Large tap targets** — users are sweaty and between sets, precision is low
- **Minimal cognitive load during sessions** — clean, focused logging screen with no distractions
- **Celebrate wins** — PR notifications, streak milestones, and positive AI feedback should feel rewarding
- **AI reports are scannable** — bullet points, clear headers, bold key numbers. Not walls of text.
- **Onboarding is conversational** — the AI plan builder should feel like answering a few quick questions, not filling out a form

---

## 10. Security Considerations

- All API keys (OpenAI, Supabase service role) stored as server-side environment variables — never in the app
- Supabase Row Level Security (RLS) enforced — users can only access their own data
- JWT-based authentication via Supabase Auth
- Premium feature access validated server-side on every AI request — not just client-side
- Input sanitisation on all user-submitted data before passing to GPT-4o prompts (prompt injection prevention)
- HTTPS enforced on all API endpoints
- RevenueCat webhooks validated via signature verification

---

## 11. Development Phases & Milestones

### Phase 1 — Foundation (MVP)
**Goal:** Core tracking experience with auth and data sync

- [ ] Expo project setup with navigation and theming
- [ ] Supabase setup (auth, database schema, RLS policies)
- [ ] Google + Apple + Email authentication
- [ ] Exercise library (seed data)
- [ ] Manual workout builder
- [ ] Workout logging screen (sets, reps, weight)
- [ ] Workout history
- [ ] PR auto-detection
- [ ] Streak tracking
- [ ] Basic progress dashboard

### Phase 2 — AI Core (Premium Features)
**Goal:** The AI companion that makes Spotter unique

- [ ] Node.js backend + Express REST API
- [ ] OpenAI GPT-4o integration
- [ ] Post-workout analysis endpoint + report UI
- [ ] AI workout plan builder (onboarding questionnaire + plan generation)
- [ ] Plateau detection logic
- [ ] Weight progression suggestions
- [ ] Mid-session nudge system

### Phase 3 — Monetisation
**Goal:** Revenue infrastructure

- [ ] RevenueCat integration (iOS + Android)
- [ ] Free vs Premium tier enforcement (client + server)
- [ ] Paywall screen with clear value proposition
- [ ] 7-day free trial flow
- [ ] Subscription management screen

### Phase 4 — Polish & Retention
**Goal:** App store ready, users stick around

- [ ] Onboarding flow refinement
- [ ] Push notifications (streak reminders, post-workout analysis ready)
- [ ] Volume tracking charts (secondary progress metrics)
- [ ] Body stats logging (weight, measurements)
- [ ] App Store + Google Play submission
- [ ] Performance optimisation and bug fixing

---

## 12. Potential Challenges & Proposed Solutions

| Challenge | Risk | Proposed Solution |
|---|---|---|
| OpenAI API costs at scale | High usage from active users could get expensive | Cache AI plans, rate-limit analysis per user per day, gate behind premium |
| GPT-4o response consistency | AI may give inconsistent formats | Strict JSON schema in system prompt + server-side validation before returning to app |
| App Store approval (Apple) | Apple scrutinises health/fitness apps | Avoid any medical claims in copy; position as a fitness tool, not a health diagnostic |
| User retention (log streak) | Users drop off after 2-3 weeks | Push notifications, streak protection mechanics, celebrate milestone achievements |
| Onboarding drop-off | Long questionnaire loses users | Keep onboarding to 5 questions max; allow skipping and updating later |
| Prompt injection | Users could attempt to manipulate AI via input fields | Sanitise all user input before injecting into prompts; use structured data not free text |

---

## 13. Future Expansion Possibilities

These are out of scope for v1 but worth keeping in mind architecturally:

- **Cardio tracking** — runs, cycling (duration, distance, heart rate)
- **Wearable integration** — Apple Watch / Garmin for heart rate and auto-set detection
- **Video form analysis** — user records a set, AI analyses their form
- **Workout sharing** — share a plan with a friend (light social, no community complexity)
- **Coach mode** — a PT can manage multiple clients through the app
- **Nutrition logging** — calorie and macro tracking to complement training data
- **Apple Health / Google Fit integration** — sync workout data bidirectionally

---

## 14. Competitor Landscape

| App | Strength | Weakness | How Spotter Wins |
|---|---|---|---|
| Hevy | Clean UI, social features | No AI, no progression guidance | AI-powered next-session recommendations |
| FitBod | AI workout generation | Weak post-workout analysis, expensive | Deeper analysis + PT-style reasoning |
| Strong | Solid logging, clean UX | No AI whatsoever | The entire AI layer |
| Whoop | Deep recovery analytics | No workout builder, hardware required | Software-only, no hardware needed |

**Spotter's core differentiator:** Competitors either track your workouts *or* generate plans. Spotter does both — and then tells you exactly what to change next time, with the reasoning of a PT.

---

*Masterplan version 1.0 — Generated 2026-02-27*
