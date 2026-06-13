import { useState, useEffect } from "react";
import io from "socket.io-client";
import Signup from "./components/Signup"; // Fixed your typo from "componets"
import Login from "./components/Login";
import Chat from "./components/Chat"; 
import "./App.css";

// Connect to your custom Node.js backend
const socket = io.connect("http://localhost:3001");

function App() {
  const [user, setUser] = useState(null); // Tracks if a user is logged in
  const [authMode, setAuthMode] = useState("login"); // Toggles between 'login' and 'signup'

  // Long-term alignment check: Check localStorage for token on page reload
  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    // For Phase 1, we let the user manually log in. 
    // In Phase 4, you can send this token to the backend to auto-login.
  }, []);

  // VIEW 1: If user is NOT logged in, show Auth Pages
  if (!user) {
    return (
      <div className="auth-container">
        {authMode === "login" ? (
          <Login 
            setAuthMode={setAuthMode} 
            setUser={setUser} 
            socket={socket} 
          />
        ) : (
          <Signup 
            setAuthMode={setAuthMode} 
          />
        )}
      </div>
    );
  }

  // VIEW 2: Once authenticated, load the main public application
  return (
    <div className="app-chat-wrapper">
      <Chat user={user} socket={socket} />
    </div>
  );
}

export default App;