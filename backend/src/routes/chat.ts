import express, { Request, Response } from 'express';
import { z } from 'zod';
import {
  createConversation,
  getConversation,
  addMessage,
  getMessages,
} from '../services/conversationService';
import { generateReply } from '../services/llmService';

const router = express.Router();

const messageSchema = z.object({
  message: z.string().min(1).max(5000),
  sessionId: z.string().uuid().optional(),
});

router.post('/message', async (req: Request, res: Response) => {
  try {
    // Validate input
    const validationResult = messageSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid input',
        details: validationResult.error.errors,
      });
    }

    const { message, sessionId } = validationResult.data;

    // Truncate message if too long (safety measure)
    const truncatedMessage = message.slice(0, 5000);

    // Get or create conversation
    let conversationId = sessionId;
    if (!conversationId) {
      const conversation = await createConversation();
      conversationId = conversation.id;
    } else {
      const conversation = await getConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({
          error: 'Conversation not found',
        });
      }
    }

    // Save user message
    await addMessage(conversationId, 'user', truncatedMessage);

    // Get conversation history for context
    const history = await getMessages(conversationId);
    const conversationHistory = history.map((msg) => ({
      role: msg.sender === 'user' ? ('user' as const) : ('assistant' as const),
      content: msg.text,
    }));

    // Generate AI reply
    let aiReply: string;
    try {
      aiReply = await generateReply(conversationHistory, truncatedMessage);
    } catch (error: any) {
      console.error('LLM error:', error);
      const statusCode = error.statusCode || 500;
      return res.status(statusCode).json({
        error: 'Failed to generate reply',
        message: error.message || 'An error occurred while generating the AI response',
        sessionId: conversationId,
      });
    }

    // Save AI reply
    await addMessage(conversationId, 'ai', aiReply);

    // Return response
    res.json({
      reply: aiReply,
      sessionId: conversationId,
    });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message || 'An unexpected error occurred',
    });
  }
});

router.get('/history/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const conversation = await getConversation(sessionId);
    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
      });
    }

    const messages = await getMessages(sessionId);

    res.json({
      sessionId,
      messages: messages.map((msg) => ({
        id: msg.id,
        sender: msg.sender,
        text: msg.text,
        timestamp: msg.timestamp,
      })),
    });
  } catch (error: any) {
    console.error('History endpoint error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message || 'An unexpected error occurred',
    });
  }
});

export default router;

