# Horizon Audit System

![Next.js](https://img.shields.io/badge/Next.js-15.1.4-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-18.3.1-61DAFB?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-2.80.0-3ECF8E?style=flat-square&logo=supabase)
![Tauri](https://img.shields.io/badge/Tauri-2.9.1-FFC131?style=flat-square&logo=tauri)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1.9-38B2AC?style=flat-square&logo=tailwind-css)

A comprehensive audit management system built with Next.js, React, TypeScript, Supabase, and Tauri.

## Features

- 📊 Dashboard with analytics and charts
- ✅ Task management
- 📅 Meeting scheduling
- 💼 Client management
- 📄 Quotation management
- 🧾 Invoice tracking
- 📋 SOP (Standard Operating Procedures) management
- ⚙️ Settings and configuration

## Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm/yarn

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

Or if you're using npm:
```bash
npm install
```

### 2. Run Development Server

```bash
pnpm dev
```

Or with npm:
```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

### 3. Build for Production

```bash
pnpm build
pnpm start
```

## Supabase Setup

### Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be fully set up

### Step 2: Get Your Supabase Credentials

1. In your Supabase project dashboard, go to **Settings** → **API**
2. Copy the following:
   - **Project URL** (under "Project URL")
   - **anon/public key** (under "Project API keys")

### Step 3: Create Environment File

1. Create a `.env.local` file in the project root (copy from `env.example` if needed)
2. Add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**Important:** Replace `your-project-id` and `your-anon-key-here` with your actual values from Step 2.

### Step 4: Set Up Database Tables

1. In your Supabase dashboard, go to **SQL Editor**
2. Copy the entire contents of `supabase.sql` file
3. Paste it into the SQL Editor and click **Run**
4. This will create all necessary tables and set up Row Level Security policies

### Step 5: Restart Development Server

After creating `.env.local`, restart your development server:

```bash
# Stop the current server (Ctrl+C)
# Then start it again
npm run dev
```

The app now reads/writes real data for Tasks, Meetings, Clients, Quotations, Invoices and SOPs using Supabase. Realtime updates are enabled.

## Authentication

### User Authentication

The application uses **username and password** authentication (no email required).

### User Roles

- **Founder**: Full access to all features
- **Staff**: Standard user access

### Creating Your First User

1. Go to the login page
2. Click "Don't have an account? Sign up"
3. Enter your:
   - Full Name
   - Username (must be unique)
   - Password (minimum 6 characters)
   - Role (Founder or Staff)
4. Click "Sign Up"
5. You'll be automatically logged in and redirected to the dashboard

### Changing Password

You can change your password in the Settings page under "Change Password" section.

```bash
pnpm build
pnpm start
```

## Project Structure

```
├── app/                 # Next.js app directory
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Main page
│   └── globals.css     # Global styles
├── components/          # React components
│   ├── ui/             # UI components (shadcn/ui)
│   └── *-view.tsx      # Feature views
├── lib/                # Utilities and store
│   ├── store.ts        # State management
│   └── utils.ts        # Helper functions
└── hooks/              # Custom React hooks
```

## Technology Stack

- **Framework**: Next.js 16
- **UI Library**: React 19
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (Radix UI)
- **State Management**: React Hooks + LocalStorage
- **TypeScript**: Full type safety

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint

## Notes

- Data is stored in Supabase PostgreSQL database
- Realtime updates are enabled for all data changes
- All data persists across page refreshes and devices

## License

Private project

