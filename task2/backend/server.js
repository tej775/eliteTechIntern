// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config(); // Protects secrets

const app = express();
app.use(cors());
app.use(express.json());

// 1. Connect to MongoDB (Justifies the "M" in MERN)
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully'))
  .catch(err => console.error('MongoDB Connection Error:', err));

// Define a Schema for Search History
const SearchHistorySchema = new mongoose.Schema({
  city: { type: String, required: true },
  searchedAt: { type: Date, default: Date.now }
});
const SearchHistory = mongoose.model('SearchHistory', SearchHistorySchema);

// 2. Weather Proxy Route (Protects API Key)
app.get('/api/weather', async (req, res) => {
  const { city } = req.query;
  if (!city) return res.status(400).json({ error: 'City parameter is required' });

  try {
    const API_KEY = process.env.WEATHER_API_KEY;
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${API_KEY}`;
    
    const response = await axios.get(url);

    // Save search to database asynchronously (don't block the user's response)
    await SearchHistory.create({ city: city.toLowerCase() });

    // Send data back to React
    res.json(response.data);
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return res.status(404).json({ error: 'City not found. Please check spelling!' });
    }
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// 3. Optional: Route to fetch recent searches for dashboard
app.get('/api/history', async (req, res) => {
  try {
    const recent = await SearchHistory.find().sort({ searchedAt: -1 }).limit(5);
    res.json(recent);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));