# Quick Start Guide

## Prerequisites

- Node.js v18+ installed
- npm or yarn installed

## Step-by-Step Setup

### 1. Backend Setup (Terminal 1)

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` folder with:

```env
PORT=3001
DATABASE_URL=your_DB
OPENAI_API_KEY=your_openai_api_key_here
```

Run database migration:

```bash
npm run migrate
```

Start the backend:

```bash
npm run dev
```

You should see: `🚀 Server running on http://localhost:3001`

### 2. Frontend Setup (Terminal 2)

```bash
cd frontend
npm install
npm run dev
```

You should see: `Local: http://localhost:5173`

### 3. Open in Browser

Navigate to: `http://localhost:5173`

### 4. Test the Chat

Try asking:

- "What's your return policy?"
- "Do you ship to USA?"
- "What are your support hours?"

## Troubleshooting

**Backend errors?**

- Check `.env` file exists in `backend/` folder
- Verify database connection string is correct
- Ensure OpenAI API key is valid

**Frontend can't connect?**

- Make sure backend is running on port 3001
- Check browser console for errors

**Database errors?**

- Run `npm run migrate` again in the backend folder
- Verify DATABASE_URL is correct
