# ⚡ TaskFlow — Team Task Manager

A full-stack team task management app with role-based access, project boards, and real-time task tracking. Built with **Node.js + Express** on the backend and **React + Vite** on the frontend.

---

## 🚀 Live Demo

> Deploy to Railway and update this link.

---

## ✨ Features

- **Authentication** — Signup/Login with JWT, persistent sessions
- **Role-Based Access** — Admin vs Member with different permissions
- **Projects** — Create, edit, delete projects with custom colors
- **Team Management** — Add/remove members per project, assign admin/member roles
- **Kanban Board** — Drag-free board view with 4 columns (To Do / In Progress / Review / Done)
- **Task Management** — Create tasks with title, description, priority, status, assignee, due date
- **My Tasks** — Personal view with filtering by status/priority
- **Dashboard** — Stats, progress bars, recent tasks, project overview
- **Admin Panel** — System-wide view of all users, projects, and tasks
- **Overdue Detection** — Tasks past due date are flagged in red

---

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, React Router v6 |
| Styling | Pure CSS with CSS variables (dark theme) |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Database | LowDB (JSON file-based, zero-config) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Deployment | Railway |

---

## 📁 Project Structure

```
taskflow/
├── backend/
│   ├── src/
│   │   ├── db/database.js        # LowDB setup
│   │   ├── middleware/auth.js    # JWT + RBAC middleware
│   │   └── routes/
│   │       ├── auth.js           # POST /api/auth/signup|login|me
│   │       ├── projects.js       # CRUD + member management
│   │       ├── tasks.js          # CRUD with access control
│   │       └── users.js          # User search + dashboard stats
│   └── server.js                 # Express app entry point
├── frontend/
│   └── src/
│       ├── api/client.js         # Axios API client
│       ├── context/              # Auth + Toast providers
│       ├── components/           # Layout, Modal, TaskCard, TaskForm
│       └── pages/                # Dashboard, Projects, Tasks, Admin
├── railway.toml                  # Railway deployment config
└── README.md
```

---

## ⚙️ Local Development

### Prerequisites
- Node.js 18+

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd taskflow

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### 2. Configure Environment

```bash
cp backend/.env.example backend/.env
# Edit JWT_SECRET to a strong random value
```

### 3. Run

```bash
# Terminal 1 — Backend (port 5000)
cd backend && node server.js

# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 🌐 Deploy to Railway

1. Push this repo to GitHub
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub Repo**
3. Select your repo
4. Railway auto-detects `railway.toml` and sets build + start commands
5. Add environment variables in Railway dashboard:
   - `JWT_SECRET` = a strong random string (e.g. `openssl rand -base64 32`)
   - `NODE_ENV` = `production`
6. Done — Railway gives you a live URL

---

## 🔑 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | No | Register new user |
| POST | `/api/auth/login` | No | Login, returns JWT |
| GET | `/api/auth/me` | Yes | Get current user |

### Projects
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | Yes | List accessible projects |
| POST | `/api/projects` | Yes | Create project |
| GET | `/api/projects/:id` | Yes | Project details + members + tasks |
| PUT | `/api/projects/:id` | Admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project + tasks |
| POST | `/api/projects/:id/members` | Admin | Add member by email |
| DELETE | `/api/projects/:id/members/:uid` | Admin | Remove member |

### Tasks
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/tasks?projectId=` | Yes | List tasks (project or personal) |
| POST | `/api/tasks` | Yes | Create task |
| PUT | `/api/tasks/:id` | Member/Admin | Update task |
| DELETE | `/api/tasks/:id` | Creator/Admin | Delete task |

### Users
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/users` | Admin | List all users |
| GET | `/api/users/search?q=` | Yes | Search users by email/name |
| GET | `/api/users/dashboard` | Yes | Personal dashboard stats |

---

## 🔐 Role-Based Access

| Action | Member | Project Admin | App Admin |
|--------|--------|---------------|-----------|
| View own tasks | ✅ | ✅ | ✅ |
| Create tasks | ✅ | ✅ | ✅ |
| Edit assigned tasks | ✅ | ✅ | ✅ |
| Edit any task in project | ❌ | ✅ | ✅ |
| Add/remove members | ❌ | ✅ | ✅ |
| Delete projects | ❌ | ✅ | ✅ |
| View admin panel | ❌ | ❌ | ✅ |
| View all users | ❌ | ❌ | ✅ |

---

## 🎥 Demo Video

> Record a 2-5 minute walkthrough covering:
> 1. Sign up as Admin
> 2. Create a project, add tasks
> 3. Add a Member user
> 4. Show kanban board + status changes
> 5. Dashboard overview
> 6. Admin panel

---

## 📄 License

MIT
