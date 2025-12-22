# AI Live Chat Agent

A modern web application featuring an AI-powered customer support chat interface. Built with Node.js, TypeScript, React, and PostgreSQL, integrated with OpenAI GPT API.

## 🚀 Features

- **Real-time AI Chat**: Interactive chat interface powered by OpenAI GPT-4o-mini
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
- OpenAI API key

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
OPENAI_API_KEY=your_openai_api_key_here
```

**Note**:

- The database URL should be your PostgreSQL connection string
- Get your OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)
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
│   │   │   ├── llmService.ts      # OpenAI API integration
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

     - Encapsulates OpenAI API integration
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

- **OpenAI GPT-4o-mini** (faster, cheaper, better rate limits)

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
- Max tokens: 500 (for cost control)
- Temperature: 0.7 (balanced creativity)
- Uses `gpt-4o-mini` model (better rate limits and performance)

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


### OpenAI API errors

- Verify OPENAI_API_KEY is correct
- Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
- Check API key has sufficient credits
- Verify network connectivity
- For rate limit errors, wait a moment and try again

### Frontend can't connect to backend

- Ensure backend is running on port 3001
- Check CORS configuration
- Verify API_BASE_URL in frontend
