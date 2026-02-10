'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, UIMessage } from 'ai';
import { useState, useEffect, useRef } from 'react';

const STORAGE_KEY_PREFIX = 'chat-history-';

function loadMessagesFromStorage(sandboxName: string): UIMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(`${STORAGE_KEY_PREFIX}${sandboxName}`);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load chat history:', e);
  }
  return [];
}

function saveMessagesToStorage(sandboxName: string, messages: UIMessage[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${sandboxName}`, JSON.stringify(messages));
  } catch (e) {
    console.error('Failed to save chat history:', e);
  }
}

export function Chatbot({ sandboxName, className }: { sandboxName: string; className?: string }) {
  const [input, setInput] = useState('');
  const initializedRef = useRef(false);

  const { messages, sendMessage, status, error, setMessages } = useChat({
    transport: new DefaultChatTransport({ api: `/api/sandboxes/${sandboxName}/chat` }),
  });

  // Load messages from localStorage on mount
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      const storedMessages = loadMessagesFromStorage(sandboxName);
      if (storedMessages.length > 0) {
        setMessages(storedMessages);
      }
    }
  }, [sandboxName, setMessages]);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (initializedRef.current && messages.length > 0) {
      saveMessagesToStorage(sandboxName, messages);
    }
  }, [messages, sandboxName]);

  // Handle clearing chat history
  const clearHistory = () => {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${sandboxName}`);
    setMessages([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage({ text: input });
    setInput('');
  };

  return (
    <div
      className={`flex flex-col rounded-xl h-full ${className || ''}`}
      style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
    >
      <div
        className="px-4 py-3 rounded-t-xl flex justify-between items-center"
        style={{
          background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
          color: 'white',
        }}
      >
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <span>🤖</span> AI Assistant
        </h3>
        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            className="text-xs opacity-70 hover:opacity-100 transition-opacity"
            title="Clear chat history"
          >
            🗑️ Clear
          </button>
        )}
      </div>

      <div className="flex-grow overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">Ask me to help you build your app!</p>
            <p className="text-xs mt-2 opacity-70">I can write code, create components, and more.</p>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className="max-w-[85%] rounded-xl px-4 py-2"
              style={
                message.role === 'user'
                  ? {
                      background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                      color: 'white',
                    }
                  : { background: 'var(--secondary)', color: 'var(--foreground)' }
              }
            >
              {message.parts.map((part, index) => {
                if (part.type === 'text') {
                  return (
                    <div key={index} className="text-sm whitespace-pre-wrap">
                      {part.text}
                    </div>
                  );
                }
                if (part.type.startsWith('tool-')) {
                  const toolName = part.type.replace('tool-', '');
                  return (
                    <div
                      key={index}
                      className="mt-2 p-2 rounded-lg text-xs font-mono flex items-center gap-2"
                      style={{
                        background: 'rgba(99, 102, 241, 0.1)',
                        color: 'var(--primary)',
                        border: '1px solid var(--primary)',
                      }}
                    >
                      <span>⚡</span>
                      <span>{toolName}</span>
                    </div>
                  );
                }
                if (part.type === 'reasoning') {
                  return (
                    <div
                      key={index}
                      className="mt-2 p-2 rounded-lg text-xs italic"
                      style={{
                        background: 'rgba(34, 211, 238, 0.1)',
                        color: 'var(--accent)',
                      }}
                    >
                      💭 {(part as { type: 'reasoning'; text: string }).text}
                    </div>
                  );
                }
                return null;
              })}
            </div>
          </div>
        ))}

        {(status === 'submitted' || status === 'streaming') && (
          <div className="flex justify-start">
            <div className="rounded-xl px-4 py-3" style={{ background: 'var(--secondary)' }}>
              <div className="flex space-x-2">
                <div
                  className="w-2 h-2 rounded-full animate-bounce"
                  style={{ background: 'var(--primary)', animationDelay: '0ms' }}
                />
                <div
                  className="w-2 h-2 rounded-full animate-bounce"
                  style={{ background: 'var(--accent)', animationDelay: '150ms' }}
                />
                <div
                  className="w-2 h-2 rounded-full animate-bounce"
                  style={{ background: 'var(--primary)', animationDelay: '300ms' }}
                />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            className="px-3 py-2 rounded-xl text-sm"
            style={{ background: 'rgba(244, 63, 94, 0.1)', color: 'var(--error)', border: '1px solid var(--error)' }}
          >
            Error: {error.toString()}
          </div>
        )}
      </div>

      <div className="p-3" style={{ borderTop: '1px solid var(--border)' }}>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the AI to help..."
            className="flex-grow px-4 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-sm"
            style={{ background: 'var(--secondary)', color: 'var(--foreground)', border: '1px solid var(--border)' }}
            disabled={status === 'submitted'}
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl font-medium transition-all disabled:opacity-50"
            style={{
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
              color: 'white',
            }}
            disabled={status === 'submitted'}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

