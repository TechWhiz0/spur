import { useState, useEffect, useRef } from "react";
import "./ChatInterface.css";

interface Message {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: Date;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  // Load conversation history if sessionId exists in localStorage
  useEffect(() => {
    const savedSessionId = localStorage.getItem("chatSessionId");
    if (savedSessionId) {
      setSessionId(savedSessionId);
      loadHistory(savedSessionId);
    }
  }, []);

  const loadHistory = async (sessionId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/chat/history/${sessionId}`);
      if (response.ok) {
        const contentType = response.headers.get("content-type");
        const hasJsonContent =
          contentType && contentType.includes("application/json");

        if (hasJsonContent) {
          const text = await response.text();
          if (text.trim()) {
            try {
              const data = JSON.parse(text);
              setMessages(
                data.messages.map((msg: any) => ({
                  id: msg.id,
                  sender: msg.sender,
                  text: msg.text,
                  timestamp: new Date(msg.timestamp),
                }))
              );
            } catch (parseError) {
              console.error("Failed to parse history JSON:", parseError);
            }
          }
        }
      } else if (response.status === 404) {
        // Session not found, clear it
        setSessionId(null);
        localStorage.removeItem("chatSessionId");
      }
    } catch (error) {
      console.error("Failed to load history:", error);
    }
  };

  // Helper function to make API request with retry logic
  const makeRequest = async (
    message: string,
    currentSessionId: string | null,
    retryAttempt: number = 0
  ): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/chat/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        sessionId: currentSessionId || undefined,
      }),
    });

    // Check if response has content before parsing
    const contentType = response.headers.get("content-type");
    const hasJsonContent =
      contentType && contentType.includes("application/json");

    let data: any = {};

    if (hasJsonContent) {
      const text = await response.text();
      if (text.trim()) {
        try {
          data = JSON.parse(text);
        } catch (parseError) {
          console.error("Failed to parse JSON response:", parseError);
          throw new Error("Invalid response from server. Please try again.");
        }
      }
    }

    if (!response.ok) {
      const errorMessage =
        data.message || data.error || `Server error (${response.status})`;
      const error: any = new Error(errorMessage);
      error.statusCode = response.status;
      error.isRateLimit = response.status === 429;
      throw error;
    }

    // Validate response data
    if (!data || !data.reply) {
      throw new Error("Invalid response from server. Missing reply data.");
    }

    return data;
  };

  const sendMessage = async (retryAttempt: number = 0) => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isLoading) return;

    // Validate message length
    if (trimmedInput.length > 5000) {
      setError("Message is too long. Please keep it under 5000 characters.");
      return;
    }

    // Only add user message on first attempt
    if (retryAttempt === 0) {
      setError(null);
      const userMessage: Message = {
        id: Date.now().toString(),
        sender: "user",
        text: trimmedInput,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setInput("");
    }

    setIsLoading(true);

    try {
      const data = await makeRequest(trimmedInput, sessionId, retryAttempt);

      // Clear any retry countdown
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
      setRetryCountdown(null);

      // Save session ID
      if (data.sessionId) {
        setSessionId(data.sessionId);
        localStorage.setItem("chatSessionId", data.sessionId);
      }

      // Add AI reply
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "ai",
        text: data.reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error: any) {
      console.error("Error sending message:", error);

      // Handle rate limit with automatic retry
      if (error.isRateLimit && retryAttempt < 3) {
        const waitTime = Math.min(1000 * Math.pow(2, retryAttempt), 10000); // Exponential backoff, max 10s
        const waitSeconds = Math.ceil(waitTime / 1000);

        setRetryCountdown(waitSeconds);
        setError(`Rate limit exceeded. Retrying in ${waitSeconds} seconds...`);

        // Start countdown
        let countdown = waitSeconds;
        const countdownInterval = setInterval(() => {
          countdown--;
          if (countdown > 0) {
            setRetryCountdown(countdown);
            setError(
              `Rate limit exceeded. Retrying in ${countdown} seconds...`
            );
          } else {
            clearInterval(countdownInterval);
            setRetryCountdown(null);
          }
        }, 1000);

        // Retry after wait time
        retryTimeoutRef.current = setTimeout(() => {
          clearInterval(countdownInterval);
          sendMessage(retryAttempt + 1);
        }, waitTime);

        setIsLoading(false);
        return;
      }

      // Handle different types of errors
      let errorMessage = "Failed to send message. Please try again.";

      if (error.name === "TypeError" && error.message.includes("fetch")) {
        errorMessage =
          "Network error. Please check your connection and try again.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      setError(errorMessage);
      setRetryCountdown(null);

      // For rate limit errors after max retries, keep the user message so they can retry manually
      // For other errors, remove the user message
      if (!error.isRateLimit) {
        setMessages((prev) => {
          // Remove the last user message if it exists
          const lastUserMsg = [...prev]
            .reverse()
            .find((msg) => msg.sender === "user");
          if (lastUserMsg) {
            return prev.filter((msg) => msg.id !== lastUserMsg.id);
          }
          return prev;
        });
      } else if (retryAttempt >= 3) {
        // After max retries, show final error message
        setError(
          "Rate limit exceeded. Please wait a moment and try again manually."
        );
      }
    } finally {
      if (retryTimeoutRef.current === null) {
        setIsLoading(false);
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setSessionId(null);
    localStorage.removeItem("chatSessionId");
    setError(null);
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-content">
          <div className="header-title">
            <div className="status-indicator"></div>
            <h1>ShopEasy Support</h1>
          </div>
          <button className="new-chat-btn" onClick={handleNewChat}>
            New Chat
          </button>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="welcome-message">
            <h2>👋 Welcome to ShopEasy Support!</h2>
            <p>I'm here to help you with any questions about:</p>
            <ul>
              <li>Shipping & Delivery</li>
              <li>Returns & Refunds</li>
              <li>Order Tracking</li>
              <li>Product Information</li>
            </ul>
            <p className="welcome-hint">
              Try asking: "What's your return policy?"
            </p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`message ${
              message.sender === "user" ? "user-message" : "ai-message"
            }`}
          >
            <div className="message-content">
              <div className="message-text">{message.text}</div>
              <div className="message-time">
                {message.timestamp.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="message ai-message">
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="error-message">
            <span>
              ⚠️ {error}
              {retryCountdown !== null && (
                <span className="retry-countdown"> ({retryCountdown}s)</span>
              )}
            </span>
            <button
              onClick={() => {
                setError(null);
                setRetryCountdown(null);
                if (retryTimeoutRef.current) {
                  clearTimeout(retryTimeoutRef.current);
                  retryTimeoutRef.current = null;
                }
              }}
            >
              ×
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <textarea
          ref={inputRef}
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
          rows={1}
          disabled={isLoading}
          maxLength={5000}
        />
        <button
          className="send-button"
          onClick={sendMessage}
          disabled={!input.trim() || isLoading}
        >
          {isLoading ? (
            <span className="spinner"></span>
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

export default ChatInterface;
