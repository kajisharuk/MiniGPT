
import { useState, useEffect, useRef } from "react";
import {
  Plus, MessageSquare, PanelLeftClose, Send, Copy,
  Check, Menu, Trash2, Sparkles, Mic, User, Bot
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./App.css";

const API_URL = "http://localhost:5000/api/chat";

const suggestions = [
  "Explain Artificial Intelligence",
  "What is Machine Learning?",
  "Explain Python programming",
  "How does the Internet work?"
];

function App() {
  const [chats, setChats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("minigpt_chats")) || [];
    } catch {
      return [];
    }
  });

  const [activeChatId, setActiveChatId] = useState(null);
  const [message, setMessage] = useState("");
  const [listening, setListening] = useState(false);

const startVoiceRecognition = () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice recognition is not supported. Please use Google Chrome.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => setListening(true);

  recognition.onresult = (event) => {
  const transcript = event.results[0][0].transcript.trim();

  setMessage(transcript);

  handleSubmit(null, transcript);
};

  recognition.onerror = () => setListening(false);
  recognition.onend = () => setListening(false);

  recognition.start();
};
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const activeChat = chats.find(chat => chat.id === activeChatId);
  const messages = activeChat?.messages || [];

  useEffect(() => {
    localStorage.setItem("minigpt_chats", JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function newChat() {
    setActiveChatId(null);
    setMessage("");
    inputRef.current?.focus();
  }

  function updateChat(id, updatedMessages) {
    setChats(previous =>
      previous.map(chat =>
        chat.id === id ? { ...chat, messages: updatedMessages } : chat
      )
    );
  }

  async function sendMessage(text = message) {
    const content = text.trim();
    if (!content || loading) return;

    const chatId = activeChatId || crypto.randomUUID();
    const userMessage = { role: "user", content };

    const existingMessages = activeChat?.messages || [];
    const updatedMessages = [...existingMessages, userMessage];

    if (!activeChatId) {
      setActiveChatId(chatId);
      setChats(previous => [
        {
          id: chatId,
          title: content.slice(0, 35),
          messages: updatedMessages
        },
        ...previous
      ]);
    } else {
      updateChat(chatId, updatedMessages);
    }

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      const finalMessages = [
        ...updatedMessages,
        { role: "assistant", content: data.answer }
      ];

      updateChat(chatId, finalMessages);
    } catch (error) {
      updateChat(chatId, [
        ...updatedMessages,
        {
          role: "assistant",
          content: `**Error:** ${error.message}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  function deleteChat(id) {
    setChats(previous => previous.filter(chat => chat.id !== id));
    if (activeChatId === id) setActiveChatId(null);
  }

  async function copyMessage(content, id) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      alert("Unable to copy this message.");
    }
  }

  function handleSubmit(event, voiceText = null) {
    if (event) event.preventDefault();

    if (voiceText) {
      sendMessage(voiceText);
    } else {
      sendMessage();
    }
}

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "" : "closed"}`}>
        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-icon"><Sparkles size={20} /></div>
            <span>MiniGPT</span>
          </div>

          <button className="icon-button" onClick={() => setSidebarOpen(false)} title="Close sidebar">
            <PanelLeftClose size={19} />
          </button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <Plus size={19} />
          <span>New chat</span>
        </button>

        <div className="history-heading">YOUR CHATS</div>

        <div className="chat-history">
          {chats.map(chat => (
            <div
              className={`history-item ${activeChatId === chat.id ? "active" : ""}`}
              key={chat.id}
            >
              <button onClick={() => setActiveChatId(chat.id)}>
                <MessageSquare size={16} />
                <span>{chat.title}</span>
              </button>
              <button
                className="delete-chat"
                onClick={() => deleteChat(chat.id)}
                title="Delete chat"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="footer-logo"><Bot size={19} /></div>
          <span>MiniGPT AI Assistant</span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          {!sidebarOpen && (
            <button className="icon-button" onClick={() => setSidebarOpen(true)}>
              <Menu size={20} />
            </button>
          )}
          <span>MiniGPT</span>
          <span className="model-label">AI Assistant</span>
        </header>

        <section className="chat-area">
          {messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-icon"><Sparkles size={28} /></div>
              <h1>What can I help with?</h1>
              <p>Ask me anything. Let's explore ideas together.</p>

              <div className="suggestion-grid">
                {suggestions.map(item => (
                  <button
                    key={item}
                    className="suggestion-card"
                    onClick={() => sendMessage(item)}
                  >
                    <span>{item}</span>
                    <MessageSquare size={17} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages-list">
              {messages.map((item, index) => (
                <div className={`message-row ${item.role}`} key={index}>
                  <div className="message-avatar">
                    {item.role === "user" ? <User size={19} /> : <Bot size={19} />}
                  </div>

                  <div className="message-content">
                    <div className="message-author">
                      {item.role === "user" ? "You" : "MiniGPT"}
                    </div>

                    <div className="message-text">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {item.content}
                      </ReactMarkdown>
                    </div>

                    {item.role === "assistant" && (
                      <button
                        className="copy-button"
                        onClick={() => copyMessage(item.content, index)}
                      >
                        {copiedId === index ? <Check size={15} /> : <Copy size={15} />}
                        {copiedId === index ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="loading-message">
                  <Bot size={20} />
                  <span>MiniGPT is thinking...</span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </section>

        <footer className="input-area">
          <form className="message-form" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              value={message}
              onChange={event => setMessage(event.target.value)}
              placeholder="Message MiniGPT..."
              rows={1}
              disabled={loading}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleSubmit(event);
                }
              }}
            />

            <button
  type="button"
  className="send-button"
  onClick={startVoiceRecognition}
  disabled={loading}
  title="Voice input"
>
  <Mic size={19} />
</button>

<button
  type="submit"
  className="send-button"
  disabled={!message.trim() || loading}
  title="Send message"
>
  <Send size={19} />
</button>
          </form>

          <p className="disclaimer">
            MiniGPT can make mistakes. Check important information.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;
