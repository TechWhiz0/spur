# AI Live Chat Agent

A modern web application featuring an AI-powered customer support chat interface. Built with Node.js, TypeScript, React, and PostgreSQL, integrated with Google Gemini API.

## 🚀 Features

- **Real-time AI Chat**: Interactive chat interface powered by Google Gemini 2.0 Flash
- **Conversation Persistence**: All conversations and messages are stored in PostgreSQL
- **Session Management**: Conversations persist across page reloads using session IDs
- **Modern UI**: Beautiful, responsive chat interface with smooth animations
- **Error Handling**: Robust error handling for API failures, network issues, and invalid input
- **Input Validation**: Message length limits and input sanitization
- **Typing Indicators**: Visual feedback when the AI is generating a response

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- PostgreSQL database (or use the provided Neon connection string)
- Google Gemini API key (free tier available)

## 🛠️ Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd assignment
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the `backend` directory:

```env
PORT=3001
DATABASE_URL=your_DB
GEMINI_API_KEY=your_gemini_api_key_here
```

**Note**:

- The database URL is provided above
- Get your free Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- Make sure to keep your `.env` file secure and never commit it to version control

Run database migrations:

```bash
npm run migrate
```

This will create the necessary tables (`conversations` and `messages`) in your PostgreSQL database.

Start the backend server:

```bash
npm run dev
```

The backend will run on `http://localhost:3001`

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

### 4. Access the Application

Open your browser and navigate to `http://localhost:5173`

## 📁 Project Structure

```
assignment/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── connection.ts      # PostgreSQL connection pool
│   │   │   └── migrate.ts          # Database migration script
│   │   ├── routes/
│   │   │   └── chat.ts             # Chat API routes
│   │   ├── services/
│   │   │   ├── llmService.ts      # Gemini API integration
│   │   │   └── conversationService.ts  # Database operations
│   │   └── index.ts               # Express server entry point
│   ├── package.json
│   ├── tsconfig.json
│   └── .env                       # Environment variables (create this)
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── ChatInterface.tsx   # Main chat component
    │   │   └── ChatInterface.css   # Chat styles
    │   ├── App.tsx
    │   ├── main.tsx
    │   └── index.css
    ├── package.json
    ├── vite.config.ts
    └── index.html
```

## 🏗️ Architecture Overview

### Backend Architecture

The backend follows a layered architecture:

1. **Routes Layer** (`src/routes/chat.ts`):

   - Handles HTTP requests and responses
   - Input validation using Zod
   - Error handling middleware

2. **Services Layer**:

   - **LLM Service** (`src/services/llmService.ts`):

     - Encapsulates Google Gemini API integration
     - Handles prompt engineering with system context
     - Comprehensive error handling for API failures

   - **Conversation Service** (`src/services/conversationService.ts`):
     - Database operations for conversations and messages
     - CRUD operations with proper error handling

3. **Database Layer** (`src/db/`):
   - PostgreSQL connection pooling
   - Migration scripts for schema setup

### Frontend Architecture

- **Component-Based**: React functional components with hooks
- **State Management**: Local state with React hooks (useState, useEffect)
- **API Communication**: Fetch API for backend communication
- **Session Persistence**: localStorage for session ID persistence

### Database Schema

**conversations**:

- `id` (UUID, Primary Key)
- `created_at` (Timestamp)
- `metadata` (JSONB)

**messages**:

- `id` (UUID, Primary Key)
- `conversation_id` (UUID, Foreign Key)
- `sender` (VARCHAR: 'user' | 'ai')
- `text` (TEXT)
- `timestamp` (Timestamp)

## 🤖 LLM Integration

### Provider

- **Google Gemini (gemini-2.0-flash-exp, free tier compatible)**

### Prompt Design

The system prompt includes:

- Role definition (helpful customer support agent)
- Store information (ShopEasy e-commerce store)
- FAQ knowledge:
  - Shipping policy (worldwide, free shipping over $75)
  - Return/refund policy (30-day window)
  - Support hours (Mon-Fri 9 AM - 6 PM EST)
  - Payment methods

### Context Management

- Full conversation history is sent to the LLM for context-aware responses
- System prompt is prepended to every request
- Max output tokens: 500 (for cost control)
- Temperature: 0.7 (balanced creativity)
- Uses `gemini-2.0-flash-exp` model (free tier compatible)

### Error Handling

The LLM service handles:

- Invalid API keys / permission issues (401 / 403)
- Rate limiting (429)
- Service unavailability (500, 503)
- Network timeouts
- Generic API errors

All errors are caught and returned as user-friendly messages.

## 🔒 Security & Validation

- **Input Validation**:
  - Message length limits (max 5000 characters)
  - Empty message rejection
  - UUID validation for session IDs
- **Error Handling**:

  - Graceful degradation on API failures
  - User-friendly error messages
  - No sensitive information in error responses

- **Environment Variables**:
  - All secrets stored in `.env` files
  - `.env` files are gitignored

## 🧪 Testing the Application

### Test Scenarios

1. **Basic Chat Flow**:

   - Send a message: "What's your return policy?"
   - Verify AI response includes return policy information

2. **Session Persistence**:

   - Send a few messages
   - Reload the page
   - Verify conversation history is restored

3. **Error Handling**:

   - Disconnect internet and send a message
   - Verify error message is displayed
   - Reconnect and verify recovery

4. **Input Validation**:

   - Try sending an empty message (should be disabled)
   - Try sending a very long message (should be truncated)

5. **FAQ Knowledge**:
   - Ask about shipping: "Do you ship to USA?"
   - Ask about returns: "What's your return policy?"
   - Ask about support hours: "When are you available?"

## 📝 API Endpoints

### POST `/chat/message`

Send a message and receive an AI reply.

**Request Body**:

```json
{
  "message": "What's your return policy?",
  "sessionId": "optional-uuid"
}
```

**Response**:

```json
{
  "reply": "We offer a 30-day return window...",
  "sessionId": "uuid-of-conversation"
}
```

### GET `/chat/history/:sessionId`

Retrieve conversation history.

**Response**:

```json
{
  "sessionId": "uuid",
  "messages": [
    {
      "id": "uuid",
      "sender": "user",
      "text": "Hello",
      "timestamp": "2024-01-01T00:00:00Z"
    }
  ]
}
```

## 🎨 Design Decisions

1. **Separate Backend/Frontend**: Clear separation of concerns, easier to scale and deploy independently

2. **TypeScript**: Type safety across the stack reduces bugs and improves developer experience

3. **PostgreSQL**: Robust relational database for conversation persistence with proper indexing

4. **Vite**: Fast development server and build tool for React

5. **Zod**: Runtime type validation for API inputs

6. **Connection Pooling**: Efficient database connection management

7. **LocalStorage**: Simple session persistence without requiring authentication

## ⚖️ Trade-offs & Future Improvements

### Trade-offs Made

1. **No Authentication**: Simplified for the assignment, but would be needed in production
2. **LocalStorage for Sessions**: Works for single-user scenarios, but not scalable
3. **No Rate Limiting**: Would need per-user rate limiting in production
4. **Simple Error Handling**: Basic error messages, could be more sophisticated
5. **No Message Editing/Deletion**: Basic CRUD, could add more features

### If I Had More Time...

1. **Testing**:

   - Unit tests for services
   - Integration tests for API endpoints
   - E2E tests for chat flow

2. **Performance**:

   - Redis caching for frequently asked questions
   - Message pagination for long conversations
   - Optimistic UI updates

3. **Features**:

   - Message search
   - Export conversation history
   - Multiple conversation threads
   - File attachments
   - Rich text formatting

4. **Monitoring**:

   - Logging service (Winston/Pino)
   - Error tracking (Sentry)
   - Analytics for conversation metrics

5. **Security**:

   - Rate limiting per IP/session
   - Input sanitization (XSS prevention)
   - CORS configuration
   - API authentication

6. **UX Enhancements**:
   - Dark mode
   - Message reactions
   - Typing indicators with better animation
   - Sound notifications

## 🐛 Troubleshooting

### Backend won't start

- Check that PostgreSQL is accessible
- Verify `.env` file exists and has correct values
- Ensure port 3001 is not in use

### Database connection errors

- Verify DATABASE_URL is correct
- Check network connectivity to Neon database
- Ensure SSL mode is properly configured

### Gemini API errors

- Verify GEMINI_API_KEY is correct
- Get your free API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- Check API key has sufficient quota (free tier has generous limits)
- Verify network connectivity
- For rate limit errors, wait a moment and try again

### Frontend can't connect to backend

- Ensure backend is running on port 3001
- Check CORS configuration
- Verify API_BASE_URL in frontend

