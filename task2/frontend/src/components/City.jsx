import React from 'react';

export default function City({ location, temperature, condition }) {
  // Production Design Upgrade: Glass morphic tint layers based on temperature metrics
  const getWeatherTheme = () => {
    if (temperature === undefined) return { bg: 'rgba(255, 255, 255, 0.05)', text: '#38bdf8', pulse: '#e2e8f0' };
    if (temperature > 28) return { 
      bg: 'linear-gradient(135deg, rgba(251, 146, 60, 0.15) 0%, rgba(251, 113, 133, 0.05) 100%)', 
      text: '#fb923c' 
    }; // Soft Warm Sun Glow
    if (temperature < 15) return { 
      bg: 'linear-gradient(135deg, rgba(56, 189, 248, 0.15) 0%, rgba(45, 212, 191, 0.05) 100%)', 
      text: '#38bdf8' 
    }; // Crispy Cool Winter Glow
    return { 
      bg: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%)', 
      text: '#f8fafc' 
    }; // Perfect Overcast/Mild Weather
  };

  const theme = getWeatherTheme();

  return (
    <div 
      className='row text-center align-items-center py-4 px-2 my-2 border rounded-4 shadow-sm mx-0'
      style={{ 
        background: theme.bg, 
        borderColor: 'rgba(255, 255, 255, 0.08)',
        backdropFilter: 'blur(4px)',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)' 
      }}
    >
      {/* City & Country */}
      <div className='col-4 m-0 text-start fw-bold text-white text-truncate ps-2' title={location}>
        {location}
      </div>

      {/* Temperature Display */}
      <div className='col-4 m-0 fs-3 fw-extrabold' style={{ color: theme.text, letterSpacing: '-1px' }}>
        {temperature !== undefined ? `${Math.round(temperature)}°` : 'N/A'}
      </div>

      {/* Description */}
      <div className='col-4 m-0 text-end text-light text-opacity-75 text-capitalize small fw-medium pe-2 text-truncate'>
        {condition}
      </div>
    </div>
  );
}