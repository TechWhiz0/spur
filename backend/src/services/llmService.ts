import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const openaiApiKey = process.env.OPENAI_API_KEY;

if (!openaiApiKey) {
  // Fail fast on startup if the API key is missing
  // This will surface clearly in server logs
  console.warn(
    "OPENAI_API_KEY is not set. LLM replies will fail until it is configured."
  );
}

const openai = new OpenAI({
  apiKey: openaiApiKey,
});

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

const SYSTEM_PROMPT = `You are a helpful and friendly customer support agent for a small e-commerce store called "ShopEasy". 

Here's some important information about the store:

**Shipping Policy:**
- We ship worldwide, including the USA
- Standard shipping: 5-7 business days
- Express shipping: 2-3 business days (available for orders over $50)
- Free shipping on orders over $75

**Return/Refund Policy:**
- 30-day return window from date of delivery
- Items must be in original condition with tags attached
- Refunds are processed within 5-7 business days after we receive the returned item
- Return shipping is free for defective or incorrect items

**Support Hours:**
- Monday to Friday: 9 AM - 6 PM EST
- Saturday: 10 AM - 4 PM EST
- Sunday: Closed

**General Information:**
- We accept all major credit cards and PayPal
- Orders typically process within 1-2 business days
- You can track your order using the tracking number sent via email

Answer customer questions clearly, concisely, and in a friendly tone. If you don't know something specific, acknowledge it and offer to help them find the information they need.`;

export async function generateReply(
  conversationHistory: Message[],
  userMessage: string
): Promise<string> {
  try {
    if (!openaiApiKey) {
      const err: any = new Error(
        "OPENAI_API_KEY is not configured on the server."
      );
      err.statusCode = 500;
      throw err;
    }

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...conversationHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: "user", content: userMessage },
    ];

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      max_tokens: 500,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content;

    if (!reply) {
      throw new Error("No reply generated from OpenAI");
    }

    return reply.trim();
  } catch (error: any) {
    console.error("OpenAI API error:", error);

    // Handle specific error cases - check both status and statusCode
    const statusCode =
      error.status || error.statusCode || error.response?.status;

    if (statusCode === 401) {
      const customError: any = new Error(
        "Invalid API key. Please check your OpenAI API key configuration."
      );
      customError.statusCode = 401;
      throw customError;
    }
    if (statusCode === 429) {
      const customError: any = new Error(
        "Rate limit exceeded. Please try again in a moment."
      );
      customError.statusCode = 429;
      throw customError;
    }
    if (statusCode === 500 || statusCode === 503) {
      const customError: any = new Error(
        "OpenAI service is temporarily unavailable. Please try again later."
      );
      customError.statusCode = statusCode;
      throw customError;
    }
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      const customError: any = new Error(
        "Request timed out. Please try again."
      );
      customError.statusCode = 408;
      throw customError;
    }

    const customError: any = new Error(
      error.message || "Failed to generate reply. Please try again later."
    );
    customError.statusCode = 500;
    throw customError;
  }
}
