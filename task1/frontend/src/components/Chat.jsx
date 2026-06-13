import React, { useState, useEffect, useRef } from "react";

function Chat({ user, socket }) {
  const [message, setMessage] = useState("");
  const [chatLog, setChatLog] = useState([]);
  
  // Ref to automatically scroll the chat window to the bottom on new messages
  const messageEndRef = useRef(null);
  const handleLogout = () => {
  localStorage.removeItem("token"); // Clear token
  window.location.reload(); // Refresh app to kick them back to Login screen
};



  // 1. Listen for incoming messages from the Socket server
  useEffect(() => {
    socket.on("receive_msg", (data) => {
      // CRITICAL FIX: Only add the message if it's from someone else.
      // Since we append our own messages instantly below, this prevents duplicates!
      if (data.username !== user.username) {
        setChatLog((prev) => [...prev, data]);
      }
    });

    // Cleanup listener on unmount to prevent duplicate message logs
    return () => socket.off("receive_msg");
  }, [socket, user.username]);

  // 2. Automatically scroll down when chat log updates
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog]);
//Load History on Mount
  useEffect(() => {
  const fetchHistory = async () => {
    try {
      const response = await fetch("http://localhost:3001/messages");
      if (response.ok) {
        const data = await response.json();
        setChatLog(data);
      }
    } catch (err) {
      console.error("Could not load chat history:", err);
    }
  };
  fetchHistory();
}, []);

  // 3. Send Message Handler
  const sendMessage = (e) => {
    e.preventDefault(); // Prevents page reload on form submit

    if (message.trim()) {
      const msgData = {
        username: user.username,
        message: message,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'text' 
      };

      // FIX STEP 1: Push it onto your own screen immediately (Local Echo)
      setChatLog((prev) => [...prev, msgData]);

      // FIX STEP 2: Emit to the Socket server for everyone else
      socket.emit("send_msg", msgData);
      
      setMessage("");
    }
  };

  return (
    <div className="chat-window">
      {/* Upper Brand Header */}
      <header className="chat-header">
        
<button onClick={handleLogout} style={{ width: "auto", padding: "6px 12px", background: "#ef4444" }}>
  Logout
</button>
        <div>
          <h3># Public Group</h3>
          <p style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)" }}>
            Welcome to the main channel
          </p>
        </div>
        <span style={{ fontSize: "14px" }}>
          Logged in as: <strong>{user?.username}</strong>
        </span>
      </header>

      {/* Stream Area for Messages */}
      <div className="message-list">
        {chatLog.length === 0 ? (
          <div style={{ textAlign: "center", color: "var(--text-muted)", marginTop: "2rem" }}>
            No messages yet. Start the conversation!
          </div>
        ) : (
          chatLog.map((msg, idx) => {
            const isMe = msg.username === user.username;
            return (
              <div 
                key={idx} 
                className={`message-bubble ${isMe ? "mine" : "theirs"}`}
              >
                {/* Meta details wrapper */}
                <div style={{ fontSize: "11px", opacity: 0.7, marginBottom: "4px" }}>
                  <strong>{isMe ? "You" : msg.username}</strong> • {msg.time}
                </div>
                {/* Content Payload */}
                <div style={{ wordBreak: "break-word" }}>{msg.message}</div>
              </div>
            );
          })
        )}
        {/* Invisible anchor tag for auto-scrolling */}
        <div ref={messageEndRef} />
      </div>

      {/* Footer Interface Typing Field */}
      <form onSubmit={sendMessage} className="input-area">
        <input 
          type="text"
          value={message} 
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          required
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}

export default Chat;