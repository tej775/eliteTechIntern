const mongoose = require('mongoose');

const UserDataSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true }, // Chrome sync storage ID or generated UUID
  blockedSites: [{ type: String }],
  timeLogs: [
    {
      domain: { type: String, required: true },
      date: { type: String, required: true }, // Format: YYYY-MM-DD
      duration: { type: Number, default: 0 } // Time in seconds
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('UserData', UserDataSchema);