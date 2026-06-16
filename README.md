# 🎓 College ERP — Integrated Academic Management System

A **production-ready, full-stack College ERP** built with pure HTML5, CSS3, Vanilla JavaScript, and Firebase. No frameworks, no build tools — just open and deploy.

![College ERP](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
![Firebase](https://img.shields.io/badge/Backend-Firebase-orange)
![License](https://img.shields.io/badge/License-MIT-blue)
![HTML5](https://img.shields.io/badge/HTML5-✓-red)
![CSS3](https://img.shields.io/badge/CSS3-✓-blue)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## 📸 Screenshots

| Landing Page | Admin Dashboard | Student Dashboard |
|---|---|---|
| Modern hero with portal cards | Stats, student management, project approval | Project submission, status tracking |

---

## ✨ Features

### 🔐 Authentication
- Firebase Email/Password Authentication
- Role-based access: **Admin** and **Student** portals
- Auto-redirect based on role
- Secure route guards on every dashboard

### 👨‍💼 Admin Portal
| Module | Features |
|---|---|
| **Dashboard** | Live stats (students, internships, FYPs, notifications), recent activity feed, quick actions |
| **Student Management** | Add / Edit / Delete / Search students, view full profiles |
| **Internship Projects** | Review submissions, Approve / Reject, filter by status, view PDF reports |
| **Final Year Projects** | Review FYPs, Approve / Reject, download documentation |
| **Notifications** | Broadcast messages to students or all users, view history |

### 👩‍🎓 Student Portal
| Module | Features |
|---|---|
| **Dashboard** | Personal stats overview, quick action cards |
| **My Profile** | View complete academic profile |
| **Internship Submission** | Submit project with PDF upload, drag-and-drop |
| **FYP Submission** | Submit final year project with documentation |
| **Status Tracking** | Real-time approval status (Pending / Approved / Rejected) |
| **Notifications** | Receive college announcements |
| **Download Documents** | Download uploaded reports from Firebase Storage |

### 🎨 Design
- Pure **white background** SaaS-style dashboard
- **Blue accent** (#2563eb) color system
- Responsive: Mobile, Tablet, Desktop
- Sidebar navigation with smooth transitions
- Modal dialogs, toast notifications, loading states
- Animated stat cards and hover effects

---

## 🗂️ Project Structure

```
college-erp/
├── index.html              # Landing page
├── login.html              # Auth page (Admin + Student tabs)
├── admin-dashboard.html    # Full admin panel
├── student-dashboard.html  # Student portal
├── setup.html              # One-time database seeder (delete after use)
│
├── css/
│   └── styles.css          # Complete design system (2000+ lines)
│
├── js/
│   ├── utils.js            # Shared utilities (toast, modal, file upload, auth guard)
│   ├── admin.js            # All admin dashboard logic
│   └── student.js          # All student dashboard logic
│
├── firebase/
│   └── config.js           # 🔧 YOUR FIREBASE CONFIG GOES HERE
│
├── firestore.rules         # Firestore security rules
├── storage.rules           # Storage security rules
├── firebase.json           # Firebase Hosting configuration
└── README.md
```

---

## 🚀 Quick Start

### Step 1 — Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/college-erp.git
cd college-erp
```

### Step 2 — Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **"Add Project"** → name it (e.g., `college-erp`)
3. Disable Google Analytics (optional) → **Create Project**

### Step 3 — Enable Firebase Services

In your Firebase project:

#### Authentication
1. Go to **Authentication → Sign-in method**
2. Enable **Email/Password**
3. Click Save

#### Firestore Database
1. Go to **Firestore Database → Create database**
2. Choose **Production mode** (rules will be applied)
3. Select your region → Done

#### Storage
1. Go to **Storage → Get started**
2. Choose **Production mode**
3. Select your region → Done

### Step 4 — Get Firebase Config

1. Go to **Project Settings** (gear icon)
2. Under **"Your apps"**, click **Web app** (`</>`)
3. Register the app → Copy the `firebaseConfig` object

### Step 5 — Add Your Config

Open `firebase/config.js` and replace the placeholder values:

```javascript
const firebaseConfig = {
  apiKey:            "AIzaSy...",
  authDomain:        "your-project.firebaseapp.com",
  projectId:         "your-project-id",
  storageBucket:     "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId:             "1:123456789:web:abcdef"
};
```

### Step 6 — Deploy Firestore & Storage Rules

Install Firebase CLI (if not installed):
```bash
npm install -g firebase-tools
firebase login
firebase init
```

Select:
- ✅ Firestore
- ✅ Hosting
- ✅ Storage

Then deploy rules and indexes:
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

### Step 7 — Seed Demo Data

1. Open `setup.html` in your browser (or visit `yoursite.com/setup.html`)
2. Click **"Run Database Setup"**
3. Wait for all green checkmarks
4. **Delete `setup.html`** from your project after seeding!

### Step 8 — Deploy to GitHub Pages or Firebase Hosting

#### Option A: GitHub Pages
1. Push to GitHub
2. Go to **Settings → Pages**
3. Set Source: `main` branch, root `/`
4. Visit: `https://YOUR_USERNAME.github.io/college-erp/`

#### Option B: Firebase Hosting
```bash
firebase deploy --only hosting
```
Visit: `https://your-project.web.app`

---

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@college.edu | admin123 |
| Student | student@college.edu | student123 |

> ⚠️ Change these in production!

---

## 🗃️ Firestore Collections

```
users/           {uid, name, email, role, createdAt}
students/        {uid, name, email, rollNo, department, year, phone, address, status, createdAt}
internships/     {title, company, domain, duration, description, reportURL, studentId, studentName, rollNo, status, createdAt}
finalProjects/   {title, guide, domain, teamSize, description, docURL, studentId, studentName, rollNo, status, createdAt}
notifications/   {title, message, targetRole, sentBy, createdAt}
admins/          {uid, name, email, department, createdAt}
```

---

## 🛡️ Security

- **Firestore Rules**: Students can only read/write their own data. Admins have full access.
- **Storage Rules**: Files are scoped to the uploading user's UID path.
- **Auth Guards**: Every dashboard checks role before rendering. Wrong-role access → auto logout.
- **Input Sanitization**: All user content is HTML-escaped before rendering.

---

## 🌐 GitHub Pages Notes

Since this is a static site with no build step:
- All Firebase SDK scripts are loaded via CDN
- No `npm install` required
- Works directly from GitHub Pages
- Make sure `firebase/config.js` has your real Firebase credentials committed

For production, consider using **Firebase Hosting** instead of GitHub Pages, as it supports:
- Custom domains
- SSL certificates
- CDN caching
- Firebase rules deployment

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES2020+) |
| Auth | Firebase Authentication |
| Database | Firebase Firestore |
| File Storage | Firebase Storage |
| Hosting | Firebase Hosting / GitHub Pages |
| Fonts | Google Fonts (Inter + Plus Jakarta Sans) |
| Icons | Heroicons (inline SVG) |

---

## 📦 Adding More Students

After setup, use the **Admin Dashboard → Student Management → Add Student** form. Each new student automatically gets:
- A Firebase Auth account (email + password)
- A `users/` document (role: student)
- A `students/` document (full profile)

---

## 🤝 Contributing

Pull requests are welcome! For major changes, open an issue first.

1. Fork the repo
2. Create your branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'Add my feature'`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

## 💬 Support

- Open a GitHub Issue for bugs
- Star ⭐ the repo if this helped you!

---

*Built with ❤️ using Firebase + Vanilla JS — no frameworks required.*
