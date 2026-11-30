<div align="center">

# 🎓 Stepway Trainings: Enterprise Training Platform

**Student onboarding, admin approvals, payment proofs, enquiry CRM with WhatsApp alerts, and single sign-on into the GST, Income Tax and E-Way Bill practice portals.**

[![Live](https://img.shields.io/badge/Live-stepwaytrainings.com-0A9396?style=for-the-badge&logo=googlechrome&logoColor=white)](http://stepwaytrainings.com/)

![Java](https://img.shields.io/badge/Java_25-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![WhatsApp](https://img.shields.io/badge/WhatsApp_Cloud_API-25D366?style=flat-square&logo=whatsapp&logoColor=white)

</div>

---

## 📖 Overview

**Stepway Trainings** is the main portal of a professional-accountant training programme. Students register, upload payment proof, and get approved by an admin. After approval they sign in and launch the hands-on demo portals from one place.

| Portal | Repository |
|---|---|
| 🏠 Stepway main portal (this repo) | `Stepway_trainings` |
| 🧾 GST Demo Portal | [gst_demo_portal](https://github.com/lohith895/gst_demo_portal) · [live](http://169.58.11.139/) |
| 💼 Income Tax Demo Portal | part of the Stepway suite |
| 🚚 E-Way Bill Demo Portal | part of the Stepway suite |

Each demo portal checks the student's session against this portal (`/verify-portal-access`, `/verify-session`) before giving access. All four sites run on a single VPS.

---

## ✨ Features

**For students**
- Public site with landing, courses, practice, job portal, reviews (Google Reviews) and success-story pages
- Registration, then an *Under Review* screen until approved
- Payment-proof upload and resubmission
- Account details, profile editing and in-app notifications
- **Portals** screen: one click into the GST, Income Tax and E-Way Bill demos

**For admins**
- Candidate approvals with portal-access on/off; approval emails sent automatically
- Payment-proof review (approve / reject / request resubmission)
- Verification workflow with automation start and IP history
- Training and enrollment management
- **Enquiry CRM**: enquiries from the public site, filters, remarks, CSV export, a follow-up scheduler and a state machine (`open → scheduled → due → closed`)
- **WhatsApp alerts** to admins for new enquiries and follow-up reminders through the Meta Cloud API
- SMTP settings screen with a test-mail button; no restart needed

---

## 🏗️ Architecture

```mermaid
flowchart LR
    V[Visitor / Student] --> FE[React 19 + Vite]
    A[Admin] --> FE
    FE -->|REST /api| BE[Spring Boot backend]
    BE --> DB[(MongoDB<br/>stepway_trainings)]
    BE -->|Approval & reset mails| SMTP[Gmail SMTP]
    BE -->|Enquiry & follow-up alerts| WA[WhatsApp Cloud API]
    GST[GST portal] -->|verify session| BE
    ITR[Income Tax portal] -->|verify session| BE
    EWB[E-Way Bill portal] -->|verify session| BE
```

### Main API groups

| Base path | Responsibility |
|---|---|
| `/api/auth` | Register, login, logout, forgot / reset password, session verification |
| `/api/profile` | Student profile read / update |
| `/api/portals` | Demo-portal list and portal-access verification |
| `/api/trainings` | Trainings and enrollments |
| `/api/admin` | Candidates, approvals, toggle access, mail settings, test mail, enquiries, follow-ups, payment proofs |
| `/api/admin/applications` | Verification applications, approval, resubmission, automation |
| `/api/webhooks/whatsapp` | Meta webhook verification and status callbacks |

---

## 🚀 Getting Started

### Prerequisites
- Java 25 and Maven (wrapper included)
- Node.js 20+
- MongoDB on `localhost:27017`

### Run everything with one command

```bash
cp .env.example .env   # then fill in the values below
./start.sh             # or: npm start
```

| Service | URL |
|---|---|
| Backend | http://localhost:8081 |
| Frontend | http://localhost:5176 |

`Ctrl + C` stops both.

### Environment variables

| Variable | Purpose |
|---|---|
| `SERVER_PORT`, `VITE_PORT`, `VITE_API_BASE_URL`, `APP_FRONTEND_URL` | Ports and URLs (defaults shown above) |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | Gmail sender and a 16-character **App Password** (normal passwords are rejected) |
| `WA_API_VERSION`, `WA_PHONE_NUMBER_ID`, `WA_ACCESS_TOKEN` | WhatsApp Cloud API |
| `WA_WEBHOOK_VERIFY_TOKEN`, `WA_APP_SECRET` | Optional webhook verification |
| `ADMIN_WHATSAPP_NUMBERS` | Comma-separated E.164 numbers without `+` that receive alerts |
| `WA_TEMPLATE_NEW_ENQUIRY`, `WA_TEMPLATE_FOLLOWUP` | Approved template names (5 body parameters each) |
| `TZ` | `Asia/Kolkata` |

> Mail settings saved in the admin UI take priority over `.env`. Real `.env` files are git-ignored.

---

## 📬 Enquiry Follow-Up State Machine

| Stage | Interest dropdown | Date + slot | Transitions |
|---|---|---|---|
| `open` | Enabled | Enabled | interested / not interested → `closed`; schedule → `scheduled` |
| `scheduled` | Locked | Shows booked slot + Reschedule / Cancel | Reschedule → `scheduled`; Cancel → `open`; slot starts → `due` |
| `due` | Unlocked | Unlocked | Final status → `closed`; schedule next → `scheduled` |
| `closed` | Disabled | Disabled | Reopen → `open` |

`EnquiryScheduler` runs every minute in `Asia/Kolkata`. It only fires when `NODE_APP_INSTANCE` is unset or `0`, so a clustered PM2 deployment doesn't send duplicate reminders.

---

## 📁 Project Structure

```
Stepway_trainings/
├── backend/            # Spring Boot: controller, service, repository, model, dto, scheduler, config
├── frontend/           # React 19 + Vite: pages, components, utils, config
├── shared/             # Shared config (enquiry follow-up time slots)
├── start.sh            # Starts backend + frontend together
└── .env.example
```

---

## 👨‍💻 Author

**Appala Lohith Venkata Guptha**, Software Engineer
[Portfolio](https://alohith-portfolio.vercel.app/) · [GitHub](https://github.com/lohith895)
