// =====================================================
// STREAK COUNTER COMPONENT
// Displays current streak with flame animation
// =====================================================

import React from 'react';

function StreakCounter({ currentStreak, longestStreak, lastActiveDate }) {
    const isActive = currentStreak > 0;
    const today = new Date().toISOString().split('T')[0];
    const isActiveToday = lastActiveDate === today;

    return (
        <div className={`streak-container ${!isActive ? 'inactive' : ''}`}>
            <div className="streak-icon">
                {isActive ? '🔥' : '❄️'}
            </div>
            <div className="streak-info">
                <div className="streak-count">{currentStreak}</div>
                <div className="streak-label">
                    {currentStreak === 1 ? 'Day Streak' : 'Day Streak'}
                </div>
                <div className="streak-best">
                    Best: <strong>{longestStreak} days</strong>
                </div>
            </div>
            {isActive && !isActiveToday && (
                <div className="streak-warning" title="Keep your streak alive!">
                    ⚠️
                </div>
            )}

            <style>{`
        .streak-warning {
          font-size: 1.5rem;
          animation: pulse 1s infinite;
        }
      `}</style>
        </div>
    );
}

export default StreakCounter;
