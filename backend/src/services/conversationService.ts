import pool from '../db/connection';

export interface Conversation {
  id: string;
  createdAt: Date;
  metadata?: Record<string, any>;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export async function createConversation(
  metadata?: Record<string, any>
): Promise<Conversation> {
  const result = await pool.query(
    `INSERT INTO conversations (metadata) VALUES ($1) RETURNING id, created_at, metadata`,
    [metadata ? JSON.stringify(metadata) : '{}']
  );

  return {
    id: result.rows[0].id,
    createdAt: result.rows[0].created_at,
    metadata: result.rows[0].metadata,
  };
}

export async function getConversation(
  conversationId: string
): Promise<Conversation | null> {
  const result = await pool.query(
    `SELECT id, created_at, metadata FROM conversations WHERE id = $1`,
    [conversationId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return {
    id: result.rows[0].id,
    createdAt: result.rows[0].created_at,
    metadata: result.rows[0].metadata,
  };
}

export async function addMessage(
  conversationId: string,
  sender: 'user' | 'ai',
  text: string
): Promise<Message> {
  const result = await pool.query(
    `INSERT INTO messages (conversation_id, sender, text) 
     VALUES ($1, $2, $3) 
     RETURNING id, conversation_id, sender, text, timestamp`,
    [conversationId, sender, text]
  );

  return {
    id: result.rows[0].id,
    conversationId: result.rows[0].conversation_id,
    sender: result.rows[0].sender,
    text: result.rows[0].text,
    timestamp: result.rows[0].timestamp,
  };
}

export async function getMessages(
  conversationId: string
): Promise<Message[]> {
  const result = await pool.query(
    `SELECT id, conversation_id, sender, text, timestamp 
     FROM messages 
     WHERE conversation_id = $1 
     ORDER BY timestamp ASC`,
    [conversationId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    sender: row.sender,
    text: row.text,
    timestamp: row.timestamp,
  }));
}

