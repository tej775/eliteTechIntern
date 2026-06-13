import React, { useState } from 'react';
import City from './City';

export default function WeatherDashboard() {
  const [cityInput, setCityInput] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!cityInput.trim()) return;

    setLoading(true);
    setError('');
    setWeatherData(null);

    try {
      const response = await fetch(`http://localhost:5000/api/weather?city=${encodeURIComponent(cityInput)}`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Something went wrong.');
      
      setWeatherData({
        location: `${data.name}, ${data.sys.country}`,
        temperature: data.main.temp,
        condition: data.weather[0].description
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <div className="glass-card p-4 p-sm-5">
        
        {/* Title Elements */}
        <div className="text-center mb-4">
          <h2 className="fw-extrabold text-white mb-1" style={{ letterSpacing: '-0.5px' }}>SkyInsight</h2>
          <p className="text-muted small text-uppercase tracking-wider mb-0" style={{ fontSize: '0.72rem' }}>
            MERN Weather Analytics Platform
          </p>
        </div>
        
        {/* Custom Input Wrapper */}
        <form onSubmit={handleSearch} className="search-box-container mb-4">
          <input
            type="text"
            className="custom-input"
            placeholder="Search city (e.g., London, Tokyo)"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
          />
          <button className="custom-btn" type="submit" disabled={loading}>
            {loading ? '...' : 'Search'}
          </button>
        </form>

        {/* Error Messaging Layout */}
        {error && (
          <div className="alert alert-danger bg-danger bg-opacity-10 border-0 text-danger text-center py-2.5 rounded-3 small animate-fade-in mb-0">
            ⚠️ {error}
          </div>
        )}

        {/* Loaded Results Content */}
        {weatherData && (
          <div className="mt-4 animate-fade-in">
            <div className="row text-center fw-bold text-uppercase tracking-widest text-muted small mb-2 px-1" style={{ fontSize: '0.7rem' }}>
              <div className="col-4 text-start">Location</div>
              <div className="col-4">Metrics</div>
              <div className="col-4 text-end">Sky</div>
            </div>
            
            <City 
              location={weatherData.location}
              temperature={weatherData.temperature}
              condition={weatherData.condition}
            />
          </div>
        )}
      </div>
    </div>
  );
}