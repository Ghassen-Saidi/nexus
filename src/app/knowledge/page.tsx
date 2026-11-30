'use client';

import { useState, useRef } from 'react';
import AppLayout from '@/components/layout/app-layout';

interface Message {
  id: string;
  role: string;
  content: string;
  timestamp: string;
}

export default function KnowledgePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Auto-scroll when messages change or loading
  scrollToBottom();
  if (typeof window !== 'undefined') {
    setTimeout(() => scrollToBottom(), 100);
  }

  // Simple connect function - sends "hi" to test connection
  const connectToAI = async () => {
    if (isConnecting || isLoading) return;

    setIsConnecting(true);
    setIsLoading(true);

    // Add a system message about connecting
    const connectMessage: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content: '🔄 Connecting to Hugging Face Space... This may take 20-30 seconds if the space is sleeping.',
      timestamp: new Date().toISOString(),
    };
    setMessages([connectMessage]);

    try {
      const response = await fetch('/api/proxy/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'hi' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      // Connection successful - update message with AI response
      setMessages([{
        id: Date.now().toString(),
        role: 'assistant',
        content: data.response || 'Connected! How can I help you today?',
        timestamp: new Date().toISOString(),
      }]);

      setIsConnected(true);
    } catch (error) {
      console.error('Failed to connect:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setMessages([{
        id: Date.now().toString(),
        role: 'assistant',
        content: `❌ Connection failed: ${errorMessage}\n\nPlease try clicking "Connect to AI" again.`,
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setIsConnecting(false);
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    setIsLoading(true);

    // Add user message immediately
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    }]);

    try {
      const response = await fetch('/api/proxy/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: data.response || 'Sorry, I could not generate a response.',
        timestamp: new Date().toISOString(),
      }]);
    } catch (error) {
      console.error('Failed to send message:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: `❌ Error: ${errorMessage}`,
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const createMessageBubble = (message: Message) => {
    const isUser = message.role === 'user';
    return (
      <div key={message.id} className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
        <div className={`size-8 rounded-full flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-[#135bec]/20' : 'bg-[#ff00ff]/20'}`}>
          <span className={`material-symbols-outlined text-sm ${isUser ? 'text-[#135bec]' : 'text-[#ff00ff]'}`}>
            {isUser ? 'person' : 'smart_toy'}
          </span>
        </div>
        <div className={`flex-1 max-w-[80%] ${isUser ? 'flex flex-col items-end' : ''}`}>
          <div className={`bg-black/40 border border-white/10 rounded-lg p-4 ${isUser ? 'bg-[#135bec]/10 border-[#135bec]/20' : ''}`}>
            <p className="font-mono text-sm text-slate-300 whitespace-pre-wrap">{message.content}</p>
          </div>
          <span className="text-[10px] font-mono text-slate-600 mt-1">{new Date(message.timestamp).toLocaleTimeString()}</span>
        </div>
      </div>
    );
  };

  return (
    <AppLayout title="Knowledge Base" subtitle="AI_POWERED_QA">
      <div className="flex flex-col h-full overflow-hidden p-8 space-y-6">
        {/* Connection Status */}
        {!isConnected && messages.length === 0 && (
          <div className="card p-6">
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-full bg-[#ff00ff]/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-[#ff00ff] text-2xl">smart_toy</span>
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-white text-lg mb-1">Connect to Nexus AI</h3>
                <p className="text-slate-400 text-sm">
                  Click the button below to connect to the Hugging Face Space. First connection may take 20-30 seconds if the space is sleeping.
                </p>
              </div>
              <button
                onClick={connectToAI}
                disabled={isConnecting}
                className="bg-[#00f5ff] hover:bg-[#00f5ff]/80 text-black font-mono px-6 py-3 rounded-lg font-medium disabled:opacity-50"
              >
                {isConnecting ? 'Connecting...' : 'Connect to AI'}
              </button>
            </div>
          </div>
        )}

        {/* Chat Container */}
        <div className="card flex-1 flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-4xl mx-auto">
            {messages.map(createMessageBubble)}
            {isLoading && (
              <div className="flex items-start gap-3">
                <div className="size-8 rounded-full bg-[#ff00ff]/20 flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-sm text-[#ff00ff]">smart_toy</span>
                </div>
                <div className="flex-1 bg-black/40 border border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <div className="size-2 rounded-full bg-[#ff00ff] animate-bounce"></div>
                    <div className="size-2 rounded-full bg-[#ff00ff] animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="size-2 rounded-full bg-[#ff00ff] animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input - only show when connected or has messages */}
          {isConnected || messages.length > 0 ? (
            <div className="border-t border-white/10 p-4 bg-black/40">
              <div className="flex gap-3 max-w-4xl mx-auto">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  className="input flex-1"
                  placeholder="Ask me anything... (Press Enter to send)"
                  disabled={isLoading}
                />
                <button
                  onClick={sendMessage}
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-[#ff00ff] hover:bg-[#ff00ff]/80 text-white font-mono px-6 py-2 rounded-lg font-medium disabled:opacity-50"
                >
                  <span className="material-symbols-outlined">send</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Info Card */}
        {isConnected && (
          <div className="card p-4">
            <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500">
              <span className="material-symbols-outlined text-[#10b981]">check_circle</span>
              <span>Connected to Hugging Face Space. You can now chat with Nexus AI.</span>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
