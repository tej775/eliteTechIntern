import React, { useState } from "react";
import '../App.css'

export default function Signup({ setAuthMode }) {
  const [formData, setFormData] = useState({
    username: "",
    email: "", // Added email
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) return setError("Passwords match error");

    try {
      const response = await fetch("http://localhost:3001/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email, // Sending email to backend
          password: formData.password,
        }),
      });

      if (response.ok) {
        alert("Account created!");
        setAuthMode("login");
      } else {
        const msg = await response.text();
        setError(msg);
      }
    } catch (err) {
      setError("Server connection failed.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Join NexusChat</h2>
        {error && <p style={{ color: "red", textAlign: "center" }}>{error}</p>}
        
        <form onSubmit={handleSignup}>
          <input
            type="text"
            placeholder="Username"
            onChange={(e) => setFormData({...formData, username: e.target.value})}
            required
          />
          <input
            type="email" // Email type provides basic browser validation
            placeholder="Email Address"
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            required
          />
          <input
            type="password"
            placeholder="Password"
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            required
          />
          <input
            type="password"
            placeholder="Confirm Password"
            onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
            required
          />
          <button type="submit">Sign Up</button>
        </form>
        <p style={{ textAlign: "center", marginTop: "1rem" }}>
          Already have an account? <span onClick={() => setAuthMode("login")} style={{color: "var(--primary)", cursor: "pointer"}}>Login</span>
        </p>
      </div>
    </div>
  );
}