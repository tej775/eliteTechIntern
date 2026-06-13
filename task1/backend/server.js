const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("./models/User");
const Message = require("./models/Message");


// Initialize application and servers
const app = express();
app.use(cors());
app.use(express.json()); // Essential to parse incoming JSON payloads in auth

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Matches your React local server port
    methods: ["GET", "POST"]
  }
});

// Secrets and Memory Storage
const SECRET_KEY = "nexus_chat_secure_jwt_token_key";

// 3. CONNECT TO MONGO REPOSITORY (Use a local string or MongoDB Atlas URL)
const MONGO_URI = "mongodb://127.0.0.1:27017/nexuschat"; 
mongoose.connect(MONGO_URI)
  .then(() => console.log("[DATABASE]: Connected permanently to MongoDB."))
  .catch((err) => console.error("Database connection failure:", err));


/* ==========================================================================
   CUSTOM AUTHENTICATION ROUTES (Phase 4 Foundation Built Today)
   ========================================================================== */

// 1. SIGNUP ROUTE
app.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validation: Check if inputs are missing
    if (!username || !email || !password) {
      return res.status(400).send("All fields are required.");
    }

    // Validation: Check if account credentials already exist in memory
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).send("Username or Email already registered.");
    }

    // Security: Securely Hash the raw text password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save user record configuration to database array
    const newUser = new User({
      username,
      email,
      password: hashedPassword
    });
    await newUser.save();

    console.log(`[DB AUTH]: Permanent Account Created - ${username}`);    res.status(201).send("Registration successful!");
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).send("Internal server error during account creation.");
  }
});

// 2. LOGIN ROUTE
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send("Please provide both email and password.");
    }

     // Query user profile from database collections
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).send("Invalid email or password match.");
    }

    // Validate if plaintext password maps accurately to encrypted database hash
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).send("Invalid email or password match.");
    }

    // Authorize & Issue stateless JSON Web Token credential
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      SECRET_KEY,
      { expiresIn: "24h" }
    );

    console.log(`[AUTH]: User logged in - ${user.username}`);
    res.json({
      token,
      username: user.username
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).send("Internal server error during session login.");
  }
});

// To fetch messages\\

app.get("/messages", async (req, res) => {
  try {
    // Fetch the last 50 messages sorted by time
    const history = await Message.find().sort({ createdAt: 1 }).limit(50);
    res.json(history);
  } catch (error) {
    res.status(500).send("Error fetching chat history.");
  }
});


/* ==========================================================================
   REAL-TIME SOCKET.IO ARCHITECTURE (Phase 1 MVP Architecture)
   ========================================================================== */

io.on("connection", (socket) => {
  console.log(`[SOCKET]: Client Connected -> Connection ID: ${socket.id}`);

  // System Event: Triggered when a user completes login access
  socket.on("join_public", (data) => {
    socket.join("public_group");
    console.log(`[SOCKET]: ${data.username} joined 'public_group' successfully.`);
  });

  // Communication Event: Intercepts and broadcasts message events instantly
  socket.on("send_msg", (data) => {
    // Expected payload data: { username, message, time, type: 'text' }
    
    // Using io.to().emit ensures every listener (including sender) gets the update stream sync
    io.to("public_group").emit("receive_msg", data);
  });

  socket.on("send_msg", async (data) => {
  try {
    const newMessage = new Message({
      username: data.username,
      message: data.message,
      time: data.time
    });
    await newMessage.save(); // Saves permanently to your laptop's MongoDB

    io.to("public_group").emit("receive_msg", data);
  } catch (err) {
    console.error("Failed to save message:", err);
  }
});

  // Disconnection System Cleanup Event
  socket.on("disconnect", () => {
    console.log(`[SOCKET]: Client Disconnected -> Connection ID: ${socket.id}`);
  });
});


// Initialize Listener
const PORT = 3001;
server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`  NexusChat Backend Engine Online Server `);
  console.log(`  Running smoothly on Port: ${PORT}      `);
  console.log(`=========================================`);
});