# Dreamland College Management System

A comprehensive school management system built with React, Express, and SQLite/PostgreSQL.

## Features

- **Student Management** — Registration, profile editing, course enrollment
- **Grade Entry** — Track and manage student grades
- **Course Registration** — Semester-based course enrollment with credit hour tracking
- **Payment Integration** — Chapa and CBE payment gateway integration
- **AI Assistant** — Gemini-powered help for admins and students
- **Analytics Dashboard** — Visual insights with charts and statistics
- **Notifications** — In-app notification system
- **Backup System** — Database backup and restore
- **PWA Support** — Works offline with installable app
- **Bilingual** — English and Amharic (አማርኛ) support

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS, Framer Motion
- **Backend:** Express.js, Node.js
- **Database:** SQLite (dev), PostgreSQL (production)
- **Auth:** JWT with role-based access control
- **AI:** Google Gemini API
- **Payments:** Chapa, CBE

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The app runs at `http://localhost:5000`

### Production Build

```bash
npm run build
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
JWT_SECRET=your-secret-key
DATABASE_URL=your-database-url
GEMINI_API_KEY=your-gemini-key
CHAPA_SECRET_KEY=your-chapa-key
```

## Project Structure

```
├── src/
│   ├── components/     # UI components
│   ├── pages/          # Page components
│   ├── context/        # React contexts
│   ├── services/       # API services
│   ├── hooks/          # Custom hooks
│   └── lib/            # Utilities
├── server.ts           # Express server
└── public/            # Static assets
```

## License

ISC