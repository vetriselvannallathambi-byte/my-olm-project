// =====================================================
// ACTIVITY HEATMAP COMPONENT
// Displays activity intensity over the last 28 days
// =====================================================

import React from 'react';

function ActivityHeatmap({ dailySummaries = [], currentStreak = 0 }) {
    // Generate last 28 days (4 weeks)
    const days = Array.from({ length: 28 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (27 - i));
        return {
            dateStr: d.toISOString().split('T')[0],
            dayName: d.toLocaleDateString('en-US', { weekday: 'short' }).charAt(0)
        };
    });

    const getIntensity = (dateStr) => {
        const summary = dailySummaries.find(s => s.summary_date === dateStr);
        if (!summary) return 0;

        // Intensity based on minutes
        const minutes = (summary.total_duration || 0) / 60;
        if (minutes > 60) return 4; // > 1 hour
        if (minutes > 30) return 3; // > 30 mins
        if (minutes > 10) return 2; // > 10 mins
        if (minutes > 0) return 1;  // Any activity
        return 0;
    };

    const getColor = (intensity) => {
        switch (intensity) {
            case 4: return '#db2777'; // Pink 600
            case 3: return '#ec4899'; // Pink 500
            case 2: return '#f472b6'; // Pink 400
            case 1: return '#fbcfe8'; // Pink 200
            default: return 'var(--color-bg-tertiary)';
        }
    };

    return (
        <div className="card">
            <div className="card-header" style={{ marginBottom: '1rem' }}>
                <h3 className="card-title">🔥 Activity Heatmap</h3>
                <div style={{
                    background: 'linear-gradient(135deg, #f97316, #fbbf24)',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    fontWeight: 'bold',
                    boxShadow: '0 2px 5px rgba(249, 115, 22, 0.3)'
                }}>
                    {currentStreak} Day Streak
                </div>
            </div>

            <div className="heatmap-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: '8px'
            }}>
                {days.map(({ dateStr, dayName }) => {
                    const intensity = getIntensity(dateStr);
                    return (
                        <div key={dateStr} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                            <div
                                title={`${dateStr}: Level ${intensity}`}
                                style={{
                                    width: '100%',
                                    aspectRatio: '1',
                                    borderRadius: '8px',
                                    background: getColor(intensity),
                                    transition: 'transform 0.2s',
                                    cursor: 'help'
                                }}
                                onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
                                onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                            />
                        </div>
                    );
                })}
            </div>

            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '1rem',
                fontSize: '0.75rem',
                color: 'var(--text-secondary)'
            }}>
                <span>Last 4 Weeks</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span>Less</span>
                    <div style={{ width: 10, height: 10, background: '#fbcfe8', borderRadius: 2 }}></div>
                    <div style={{ width: 10, height: 10, background: '#ec4899', borderRadius: 2 }}></div>
                    <div style={{ width: 10, height: 10, background: '#db2777', borderRadius: 2 }}></div>
                    <span>More</span>
                </div>
            </div>
        </div>
    );
}

export default ActivityHeatmap;
