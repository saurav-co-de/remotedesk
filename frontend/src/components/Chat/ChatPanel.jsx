import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Send } from 'lucide-react';
import { useChatStore, useDeviceStore } from '@/store';
import { getSocket } from '@/services/socket';

export default function ChatPanel({ sessionId, dataChannels, onClose }) {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const { messages, addMessage } = useChatStore();
  const { deviceId } = useDeviceStore();
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen for chat messages via data channel
  useEffect(() => {
    const channel = dataChannels?.chat;
    if (!channel) return;

    const onMessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'chat') {
          addMessage({ id: Date.now(), fromDeviceId: 'remote', message: data.message, timestamp: data.timestamp });
        } else if (data.type === 'typing') {
          setIsTyping(data.isTyping);
          if (data.isTyping) {
            clearTimeout(typingTimerRef.current);
            typingTimerRef.current = setTimeout(() => setIsTyping(false), 3000);
          }
        }
      } catch {}
    };

    channel.addEventListener('message', onMessage);
    return () => channel.removeEventListener('message', onMessage);
  }, [dataChannels?.chat]);

  const sendMessage = () => {
    if (!message.trim()) return;

    const msg = { id: Date.now(), fromDeviceId: deviceId, message: message.trim(), timestamp: Date.now() };
    addMessage(msg);

    // Send via data channel if available, else socket
    const channel = dataChannels?.chat;
    if (channel?.readyState === 'open') {
      channel.send(JSON.stringify({ type: 'chat', message: message.trim(), timestamp: Date.now() }));
    } else {
      getSocket()?.emit('chat:message', { sessionId, message: message.trim(), timestamp: Date.now() });
    }
    setMessage('');
  };

  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', damping: 25 }}
      className="w-80 flex flex-col border-l"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
        <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Chat</span>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5" style={{ color: 'var(--text-muted)' }}>
          <X size={15} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-xs text-center mt-8" style={{ color: 'var(--text-muted)' }}>
            No messages yet
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.fromDeviceId === deviceId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[80%] rounded-2xl px-3 py-2 text-sm"
                style={{
                  background: isMe ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: isMe ? 'white' : 'var(--text-primary)',
                  borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                }}
              >
                {msg.message}
              </div>
            </div>
          );
        })}
        {isTyping && (
          <div className="flex justify-start">
            <div className="px-3 py-2 rounded-2xl text-xs" style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
              typing...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t flex gap-2" style={{ borderColor: 'var(--border)' }}>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type a message..."
          className="flex-1 input-field text-sm py-2"
        />
        <button
          onClick={sendMessage}
          disabled={!message.trim()}
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all flex-shrink-0"
          style={{ background: message.trim() ? 'var(--accent)' : 'var(--bg-elevated)', color: 'white' }}
        >
          <Send size={14} />
        </button>
      </div>
    </motion.div>
  );
}
