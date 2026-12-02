<div align="center">

# InternTrack-AI

### Your internship journey, finally under control.

A full-stack internship management and AI-assisted career preparation platform that helps students organize applications, understand their progress, analyze resumes, and prepare for interviews — all in one workspace.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20App-6C5CE7?style=for-the-badge&logo=vercel&logoColor=white)](https://intern-track-ai-p078.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/priyamvada7078/InternTrack-AI)

<br/>

<img src="https://skillicons.dev/icons?i=react,vite,tailwind,nodejs,express,mongodb,js,git,github&theme=dark" alt="Technology stack" />

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat&logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat&logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/Google%20Gemini-AI-8E75B2?style=flat&logo=googlegemini&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?style=flat&logo=jsonwebtokens&logoColor=white)

</div>

---

## The problem

Internship hunting quickly becomes difficult to manage. Applications are spread across job portals, emails, spreadsheets, notes, and calendars. It becomes hard to remember where you applied, which stage each application reached, what needs a follow-up, and how to prepare for upcoming interviews.

**InternTrack-AI brings the internship workflow into one place.** It combines application tracking, progress analytics, AI-assisted career insights, resume feedback, and interview practice in a single student-focused workspace.

## What you can do

| Area | What it helps you do |
|---|---|
| **Application Management** | Add, edit, delete, and organize internship applications with company, role, location, stipend, dates, links, notes, and status. |
| **Dashboard** | Get an at-a-glance view of tracked applications, current pipeline, recent activity, and career-related information. |
| **Analytics** | Review application status distribution and progress using data from saved application records. |
| **AI Career Insights** | Ask Google Gemini to interpret your own application data and return grounded observations and practical next steps. |
| **AI Interview Preparation** | Generate role-specific technical, HR, or mixed interview questions at a selected difficulty. |
| **Answer Evaluation** | Receive structured feedback on an answer, including a score, strengths, missing points, suggestions, and an improved answer. |
| **Interview Reports & History** | Review completed preparation sessions, performance summaries, revision topics, and action plans. |
| **AI Resume Analyzer** | Upload a text-based PDF resume for an AI-generated assessment, strengths, weaknesses, skill feedback, and recommendations. Optionally provide a target role or job description for alignment feedback. |
| **Notifications** | Receive persistent notifications for application creation and status changes; mark them read or clear them. |
| **Profile & Preferences** | Maintain professional profile details and career preferences supported by the current profile implementation. |

> AI-generated resume feedback is an assistive assessment, not an official ATS score or a guarantee of shortlisting. Users should verify suggestions before acting on them.

## Application workflow

```mermaid
flowchart TD
    A[Create account / Log in] --> B[Add internship application]
    B --> C[Track company, role and status]
    C --> D[Dashboard and Analytics]
    C --> E[AI Career Insights]
    A --> F[Upload PDF Resume]
    F --> G[Extract resume text]
    G --> H[Gemini Resume Assessment]
    H --> I[Save analysis to MongoDB]
    A --> J[Configure Mock Interview]
    J --> K[Generate questions with Gemini]
    K --> L[Answer and evaluate]
    L --> M[Generate performance report]
    M --> N[Interview History]
```

## Technology stack

### Frontend

| Technology | Purpose |
|---|---|
| [React 19](https://react.dev/) | Component-based user interface |
| [Vite](https://vite.dev/) | Frontend development server and build tooling |
| [Tailwind CSS 4](https://tailwindcss.com/) | Utility-first styling |
| [React Router](https://reactrouter.com/) | Client-side routing |
| [Axios](https://axios-http.com/) | HTTP requests to the backend |
| [Recharts](https://recharts.org/) | Analytics visualizations |
| [Lucide React](https://lucide.dev/) | Interface icons |
| [React Hot Toast](https://react-hot-toast.com/) | User feedback notifications |

### Backend

| Technology | Purpose |
|---|---|
| [Node.js](https://nodejs.org/) | JavaScript runtime |
| [Express 5](https://expressjs.com/) | REST API and middleware |
| [MongoDB](https://www.mongodb.com/) | Persistent document database |
| [Mongoose](https://mongoosejs.com/) | MongoDB schemas, models, and queries |
| [JWT](https://jwt.io/) | Authentication tokens |
| [bcryptjs](https://www.npmjs.com/package/bcryptjs) | Password hashing |
| [Google GenAI SDK](https://ai.google.dev/gemini-api/docs) | Gemini model integration |
| [pdf-parse](https://www.npmjs.com/package/pdf-parse) | Text extraction from uploaded PDF resumes |
| [Multer](https://www.npmjs.com/package/multer) | Resume upload handling |
| [Helmet](https://helmetjs.github.io/) | HTTP security headers |
| [express-validator](https://express-validator.github.io/docs/) | Request validation utilities |

### Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

## Architecture

InternTrack-AI follows a client–server architecture.

```text
┌───────────────────────────────────────────────┐
│                 React Frontend                │
│       Vite · Tailwind CSS · React Router      │
└───────────────────────┬───────────────────────┘
                        │ Axios / HTTP
                        │ JWT Authorization
┌───────────────────────▼───────────────────────┐
│              Express REST API                 │
│  Routes → Middleware → Controllers → Services │
└───────────────┬───────────────────┬───────────┘
                │                   │
       ┌────────▼────────┐  ┌───────▼──────────┐
       │ MongoDB Atlas   │  │ Google Gemini    │
       │ Mongoose Models │  │ AI Service       │
       └─────────────────┘  └──────────────────┘
```

- The frontend sends API requests through Axios.
- Protected endpoints validate the JWT through authentication middleware.
- Controllers validate requests and coordinate application logic.
- Mongoose models read and write user-specific records.
- AI operations run on the backend so the Gemini API key is not exposed in browser code.

## Repository structure

```text
InternTrack-AI/
│
├── Backend/
│   ├── src/
│   │   ├── config/          # Database connection
│   │   ├── controllers/     # Request handling and business logic
│   │   ├── middleware/      # Auth, admin, upload, logging, errors
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # REST API route definitions
│   │   ├── services/        # Gemini AI integration
│   │   └── validators/      # Request validation
│   ├── server.js            # Loads environment, connects DB, starts API
│   └── package.json
│
├── Frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # Shared application context
│   │   ├── hooks/           # Custom React hooks
│   │   ├── layouts/         # Shared layouts
│   │   ├── pages/           # Application pages
│   │   ├── routes/          # Route configuration
│   │   ├── services/        # API client and service functions
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Run locally

### Prerequisites

- Node.js and npm
- A MongoDB Atlas cluster or local MongoDB instance
- A Google Gemini API key for AI features
- Git

### 1. Clone the repository

```bash
git clone https://github.com/priyamvada7078/InternTrack-AI.git
cd InternTrack-AI
```

### 2. Configure and start the backend

```bash
cd Backend
npm install
```

Create `Backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

The backend normally listens on `http://localhost:5000`.

### 3. Configure and start the frontend

Open a second terminal:

```bash
cd Frontend
npm install
```

Create `Frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start Vite:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### Environment variable reference

| Variable | Location | Purpose |
|---|---|---|
| `PORT` | Backend | Express server port |
| `MONGO_URI` | Backend | MongoDB connection string |
| `JWT_SECRET` | Backend | Secret used to sign/verify JWTs |
| `GEMINI_API_KEY` | Backend | Google Gemini API credential |
| `CLIENT_URL` | Backend | Allowed frontend origin for CORS |
| `VITE_API_URL` | Frontend | Backend API base URL |

**Never put `GEMINI_API_KEY`, `JWT_SECRET`, or `MONGO_URI` in frontend environment variables.** Only variables prefixed with `VITE_` are exposed to frontend code.

## API overview

The backend mounts these route groups:

| Base path | Purpose |
|---|---|
| `/api/health` | Backend health check |
| `/api/auth` | Registration/login and authentication operations |
| `/api/users` | User/profile operations |
| `/api/internships` | Internship CRUD and dashboard/analytics statistics |
| `/api/notifications` | Persistent notification operations |
| `/api/ai` | Career insights, interview AI, and resume analysis |
| `/api/interviews` | Completed interview records |
| `/api/interview-history` | Interview preparation history |

### Selected endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/internships` | List the authenticated user's applications |
| `POST` | `/api/internships` | Create an application |
| `GET` | `/api/internships/:id` | Retrieve an application |
| `PUT` | `/api/internships/:id` | Update an application |
| `DELETE` | `/api/internships/:id` | Delete an application |
| `GET` | `/api/internships/stats/dashboard` | Dashboard statistics |
| `GET` | `/api/internships/stats/analytics` | Analytics data |
| `GET` | `/api/ai/insights` | Generate career insights |
| `POST` | `/api/ai/interview/questions` | Generate interview questions |
| `POST` | `/api/ai/interview/evaluate` | Evaluate an answer |
| `POST` | `/api/ai/interview/report` | Generate interview report |
| `POST` | `/api/ai/resume/analyze` | Upload and analyze a PDF resume |
| `GET` | `/api/ai/resume/latest` | Get latest resume analysis |
| `GET` | `/api/ai/resume/history` | Get paginated resume analysis history |
| `GET` | `/api/ai/resume/:id` | Get a saved resume analysis |
| `DELETE` | `/api/ai/resume/:id` | Delete a saved resume analysis |
| `GET` | `/api/notifications` | Get notifications and unread count |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications as read |
| `PATCH` | `/api/notifications/:id/read` | Mark one notification as read |
| `DELETE` | `/api/notifications` | Clear the user's notifications |
| `POST` | `/api/interviews` | Save a completed interview |
| `GET` | `/api/interviews` | Get completed interviews |
| `GET` | `/api/interview-history` | Get preparation history |

Protected endpoints require a valid JWT. The exact request and response shapes should be checked in the corresponding route and controller before integrating another client.

## Data model overview

The current backend includes these main collections/models:

- **User:** account credentials, role, and profile fields such as headline, education, college, graduation year, skills, preferred roles/location, LinkedIn, and GitHub.
- **Internship:** title, role, company, location, type, mode, stipend, application link, applied date, notes, status, last activity timestamp, and owner (`appliedBy`).
- **Notification:** owner, title, description, type, read state, optional related application, and timestamps.
- **Interview:** role, company, interview type, difficulty, question evaluations, average score, report, and owner.
- **Interview History:** saved preparation sessions and their question/configuration data.
- **Resume Analysis:** uploaded file metadata, target role/job description, score, structured feedback, optional job alignment, and analysis timestamp.

Application status values in the current Internship schema are:

`Applied`, `OA`, `Interview`, `Interviewing`, `Offer`, `Rejected`, `Accepted`

`Accepted` and `Offer` are separate states. Analytics should preserve that distinction. `Interview` and `Interviewing` need consistent interpretation wherever interview counts are calculated.

## How the AI features work

### AI Career Insights

1. The authenticated user's internship records are fetched from MongoDB.
2. The backend selects relevant application fields and computes exact status counts.
3. The application data is sent to the Gemini service.
4. Gemini is instructed to use only the supplied records, avoid invented statistics, and acknowledge insufficient data.
5. The generated insight is returned to the frontend.

### AI Interview Preparation

1. The user selects a role, optional company, interview type, and difficulty.
2. The backend validates the configuration.
3. Gemini generates a structured set of questions.
4. The candidate answers questions one at a time.
5. Gemini evaluates each answer against expected points.
6. The application generates a final report from the evaluations.
7. Interview sessions/history are stored in MongoDB for later review.

### AI Resume Analyzer

1. The user uploads a PDF resume, optionally with a target role or job description.
2. The backend validates the upload and extracts selectable text using `pdf-parse`.
3. Empty or image-only PDFs are rejected with a useful message.
4. The extracted text is sent to Gemini with factual-grounding instructions.
5. The backend validates the structured JSON response.
6. The analysis record and file metadata are saved in MongoDB; the raw PDF is not stored in that analysis record.
7. The user can retrieve the latest analysis, paginated history, or an individual saved analysis.

## Security and data handling

- Passwords are hashed using `bcryptjs` before being stored.
- Private routes use JWT authentication middleware.
- User-owned records are queried using the authenticated user's ID.
- Notification actions filter by both notification ID and authenticated owner.
- Gemini API calls are made by the backend.
- CORS is configured using the allowed frontend origin.
- Helmet adds HTTP security headers.
- Resume uploads are handled by backend upload middleware.
- Never commit `.env` files, API keys, database credentials, or JWT secrets.

## Deployment

The project is deployed with:

| Layer | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

- **Live application:** https://intern-track-ai-p078.vercel.app
- **Backend service:** https://interntrack-ai-ab3q.onrender.com
- **Repository:** https://github.com/priyamvada7078/InternTrack-AI

### Deployment checklist

1. Set backend environment variables on Render: `PORT` (if required by the host), `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, and `CLIENT_URL`.
2. Set `CLIENT_URL` to the exact deployed Vercel origin.
3. Set frontend `VITE_API_URL` to the deployed backend API base URL (for example, `https://your-backend-domain/api`).
4. Confirm MongoDB Atlas network access and database user permissions.
5. Deploy the backend and confirm `/api/health` responds.
6. Deploy the frontend.
7. Test registration, login, application CRUD, analytics, notifications, resume upload, AI insights, and interview preparation against production.
8. Check browser Network/Console and Render logs if requests fail.

Hosting providers may spin down free instances or change deployment behavior; the first request after inactivity may take longer.

## Quality checks

Frontend scripts:

```bash
cd Frontend
npm run lint
npm run build
```

Backend scripts currently include:

```bash
cd Backend
npm run dev
npm start
```

The backend package currently has a placeholder `test` script, so automated backend tests should not be claimed unless a real test suite is added and run.

## Engineering work and reliability

The project has evolved through iterative debugging and feature hardening, including:

- Separating `Accepted` from `Offer` in application status handling.
- Making interview-stage counting consistent for `Interview` / `Interviewing`.
- Adding a dedicated `lastActivityAt` timestamp for application movement.
- Replacing static notifications with MongoDB-backed, user-specific notifications.
- Adding mark-one-read, mark-all-read, clear-all, and refresh persistence behavior.
- Improving resume file-size display for small files.
- Auditing analytics calculations and resume-analysis feedback for misleading output.

These are project development changes; always verify the current branch and deployed build before describing a fix as present in production.

## Future improvements

Potential next steps include automated backend tests, API documentation, stronger observability, and additional validation around analytics and AI-generated feedback.

## Author

**Priyamvada**  
B.Tech — Information Technology, KIET Group of Institutions

- GitHub: [@priyamvada7078](https://github.com/priyamvada7078)
- LinkedIn: [priyamvada7078](https://linkedin.com/in/priyamvada7078/)

---

<div align="center">

Built to make the internship search more organized, measurable, and less stressful.

**InternTrack-AI**

</div>
