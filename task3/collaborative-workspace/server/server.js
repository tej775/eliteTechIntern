const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();
const connectDB = require('./config/db');
const Document = require('./models/Document');

const app = express();
app.use(cors());
app.use(express.json());

connectDB();

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", //  New Vite port
        methods: ["GET", "POST"]
    }
});

// Helper function to find or create a document in MongoDB
async function findOrCreateDocument(id) {
    if (id == null) return;
    const document = await Document.findById(id);
    if (document) return document;
    return await Document.create({ _id: id, content: "" });
}

io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    socket.on('get-document', async (documentId) => {
        const document = await findOrCreateDocument(documentId);
        socket.join(documentId);
        
        // Send the initial database content back to the single user who just joined
        socket.emit('load-document', document.content);

        // Handle structural document changes
        socket.on('send-changes', (changes) => {
            socket.to(documentId).emit('receive-changes', changes);
        });

        // Auto-save: Triggered periodically from backend or controlled cleanly
        socket.on('save-document', async (data) => {
            await Document.findByIdAndUpdate(documentId, { content: data });
        });
    });

    // Whiteboard handling setup
    socket.on('join-whiteboard', (whiteboardId) => {
        socket.join(whiteboardId);
        
        socket.on('drawing-data', (drawingData) => {
            socket.to(whiteboardId).emit('receive-drawing', drawingData);
        });
    });

    socket.on('disconnect', () => {
        console.log(`❌ Client disconnected: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`💻 Server running on port ${PORT}`));