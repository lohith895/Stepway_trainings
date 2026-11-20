# Stepway Trainings - Enterprise Full-Stack Platform

A complete full-stack training platform featuring:
- **Frontend**: React (Vite) with glossy & glassy glassmorphism animations.
- **Backend**: Spring Boot (Java 25, Maven) with Spring Data MongoDB and Spring Mail.
- **Database**: Local native MongoDB (`stepway_trainings`).

---

## Single Startup Command

To run both the **Spring Boot backend** (port `8081`) and the **React frontend** (port `5176`) with a single command in your terminal:

```bash
./start.sh
```

*(or using npm)*:
```bash
npm start
```

Pressing `Ctrl + C` in the terminal cleanly shuts down both services.

---

## Project Flow & Architecture

1. **Login Screen**:
   - Opens on [http://localhost:5176](http://localhost:5176).
   - Authenticates against MongoDB collection `users` with BCrypt encryption.
   - Pre-filled with demo credentials: `lohith@example.com` / `lohith123`.

2. **Account Details Screen** (after Sign in):
   - Dynamically loads student record from MongoDB collection `student_profiles`:
     - **Name**: A. Lohith
     - **Email**: lohith@example.com
     - **Training ID**: ST-2026-014
     - **Course**: Professional Accountant Training Course
     - **Batch**: 2026
     - **IP Address**: 192.168.1.24
     - **Status**: Active
   - Glassy and glossy cards with pastel green borders and rounded pills matching your design.
   - Allows navigating between **Account Details**, **Edit Profile**, and **Portals**.

3. **Backend Endpoints (`http://localhost:8081`)**:
   - `POST /api/auth/login`: Authenticates student/admin against MongoDB.
   - `GET /api/profile`: Retrieves student profile from MongoDB.
   - `PUT /api/profile`: Updates profile and sends email alert via Spring Mail.
   - `GET /api/portals`: Retrieves demo portals list from MongoDB.
   - `POST /api/auth/forgot-password`: Generates reset code and dispatches via Spring Mail.
   - `GET /api/admin/mail-status`: Shows SMTP configuration status (password never exposed).
   - `POST /api/admin/mail-settings`: Saves SMTP sender credentials (stored in MongoDB `mail_settings`).
   - `POST /api/admin/test-mail`: Sends a test email to verify SMTP delivery.
   - `POST /api/admin/resend-approval-email`: Resends the acceptance email to an approved student.

---

## Acceptance Email Setup (Required for students to receive approval mail)

Acceptance emails are sent when an admin switches **Portal Access ON** for a student. Gmail SMTP **rejects normal account passwords**, so you need a Google **App Password**:

1. Turn on **2-Step Verification** for the sender Google account: https://myaccount.google.com/security
2. Create a 16-character **App Password**: https://myaccount.google.com/apppasswords
3. Configure it using **one** of these options:
   - **Admin UI (no restart needed):** Sign in as admin → **Candidate Approvals** → **Setup & Test** → enter sender Gmail + App Password → **Save Mail Settings** → **Send Test Email**.
   - **`.env` file:** Copy `.env.example` to `.env` in the project root, set `MAIL_USERNAME` and `MAIL_PASSWORD`, then restart the backend.
4. For students approved before mail was set up, click **Resend Mail** on their card.

> Settings saved in the Admin UI take priority over `.env`. Real `.env` files are git-ignored.

---

## Enquiry Capture, WhatsApp Alerts & Admin Follow-Up Workflow

### Environment Variables
Add these to `.env` (see `.env.example`):
- `WA_API_VERSION=v21.0`
- `WA_PHONE_NUMBER_ID=` — Meta WhatsApp Cloud API phone number ID
- `WA_ACCESS_TOKEN=` — Permanent/system-user Bearer token (never logged)
- `WA_WEBHOOK_VERIFY_TOKEN=` & `WA_APP_SECRET=` — Optional webhook verification (`GET/POST /api/webhooks/whatsapp`)
- `ADMIN_WHATSAPP_NUMBERS=919010952291` — Comma-separated E.164 digits (no `+`)
- `WA_TEMPLATE_NEW_ENQUIRY=stepway_new_enquiry` — Params: `name`, `mobile`, `email`, `batch`, `received time (IST)`
- `WA_TEMPLATE_FOLLOWUP=stepway_followup_reminder` — Params: `name`, `mobile`, `slot label`, `date (21 Nov 2026)`, `batch`
- `TZ=Asia/Kolkata`
- `FOLLOWUP_TEST_OFFSET_MIN=` — Dev only: fires follow-up reminders N minutes after booking for today

### Testing with Meta's Test Number
1. Create a WhatsApp app in Meta Developers, select the sandbox test phone number, and add your admin mobile number to the allowed test recipients list.
2. Create and approve templates `stepway_new_enquiry` and `stepway_followup_reminder` (language `en`, 5 body parameters each).
3. Copy `WA_PHONE_NUMBER_ID` and `WA_ACCESS_TOKEN` into `.env` and restart the backend.

### Cluster / PM2 Cron Safety
`EnquiryScheduler` runs every minute in `Asia/Kolkata` and only executes when `NODE_APP_INSTANCE` is unset or `"0"`, preventing duplicate reminders in clustered deployments.

### Follow-Up State Machine
| Stage | Interest Dropdown | Date + Slot Controls | Transitions |
|---|---|---|---|
| `open` | Enabled | Enabled | `interested` / `not_interested` → `closed`; Schedule date + slot → `scheduled` |
| `scheduled` | Locked (with unlock tooltip) | Shows booked slot + Reschedule / Cancel | Reschedule → `scheduled`; Cancel → `open`; Slot start arrives → `due` |
| `due` | Unlocked | Unlocked | Set final status → `closed`; Schedule next date + slot → `scheduled` |
| `closed` | Disabled | Disabled | Reopen → `open` |
