const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  username: { type: String, required: true },
  message: { type: String, required: true },
  time: { type: String, required: true },
  createdAt: { type: Date, default: Date.now } // Helps sort messages chronologically
});

module.exports = mongoose.model("Message", MessageSchema);