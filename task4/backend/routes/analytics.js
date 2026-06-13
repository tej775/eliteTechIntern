const express = require('express');
const router = express.Router();
const UserData = require('../models/UserData');

// Sync extension data to backend
router.post('/sync', async (req, res) => {
  const { userId, blockedSites, timeLogs } = req.body;
  
  try {
    let user = await UserData.findOne({ userId });
    
    if (!user) {
      user = new UserData({ userId, blockedSites, timeLogs });
    } else {
      if (blockedSites) user.blockedSites = blockedSites;
      
      // Merge time logs intelligently
      timeLogs.forEach(newLog => {
        const existingLog = user.timeLogs.find(
          log => log.domain === newLog.domain && log.date === newLog.date
        );
        if (existingLog) {
          existingLog.duration += newLog.duration; // Append new tracked time
        } else {
          user.timeLogs.push(newLog);
        }
      });
    }
    
    await user.save();
   res.status(200).json({ success: true, message: "Data synced successfully", data: user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get productivity report
router.get('/report/:userId', async (req, res) => {
  try {
    const user = await UserData.findOne({ userId: req.params.userId });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    
    res.status(200).json({ success: true, timeLogs: user.timeLogs, blockedSites: user.blockedSites });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;