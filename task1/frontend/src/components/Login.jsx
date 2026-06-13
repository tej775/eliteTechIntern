import React, { useState } from "react";

function Login({ setAuthMode, setUser, socket }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:3001/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        const data = await response.json();
        
        // 1. Save the token securely in the browser
        localStorage.setItem("token", data.token);
        
        // 2. Update the user state in App.js to instantly open up the chat view
        setUser({ username: data.username });

        // 3. Tell the Socket server this user has arrived
        socket.emit("join_public", { username: data.username });
      } else {
        const errorMsg = await response.text();
        setError(errorMsg);
      }
    } catch (err) {
      setError("Cannot connect to server. Is your backend running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Welcome to NexusChat</h2>
        {error && <p style={{ color: "red", textAlign: "center", fontSize: "14px" }}>{error}</p>}
        
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: "1.5rem", fontSize: "14px" }}>
          Don't have an account?{" "}
          <span 
            onClick={() => setAuthMode("signup")} 
            style={{ color: "var(--primary)", cursor: "pointer", fontWeight: "600" }}
          >
            Sign up
          </span>
        </p>
      </div>
    </div>
  );
}

export default Login;