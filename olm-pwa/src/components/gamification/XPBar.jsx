// =====================================================
// XP BAR COMPONENT
// Visual progress bar for XP with animations
// =====================================================

import React from 'react';

function XPBar({ currentXP = 0, requiredXP = 500, progress = 0 }) {
    const radius = 80;
    const stroke = 12;
    const normalizedRadius = radius - stroke * 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const strokeDashoffset = circumference - ((progress || 0) / 100) * circumference;

    return (
        <div className="xp-circular-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem' }}>
            <div style={{ position: 'relative', width: radius * 2, height: radius * 2 }}>
                <svg
                    height={radius * 2}
                    width={radius * 2}
                    style={{ transform: 'rotate(-90deg)' }}
                >
                    <circle
                        stroke="var(--surface-border-bright)"
                        strokeWidth={stroke}
                        fill="transparent"
                        r={normalizedRadius}
                        cx={radius}
                        cy={radius}
                    />
                    <circle
                        stroke="url(#gradient)"
                        strokeWidth={stroke}
                        strokeDasharray={circumference + ' ' + circumference}
                        style={{
                            strokeDashoffset,
                            transition: 'stroke-dashoffset 1s ease-in-out'
                        }}
                        strokeLinecap="round"
                        fill="transparent"
                        r={normalizedRadius}
                        cx={radius}
                        cy={radius}
                    />
                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#ec4899" />
                            <stop offset="100%" stopColor="#f97316" />
                        </linearGradient>
                    </defs>
                </svg>
                <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center'
                }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--color-primary-600)' }}>
                        {Math.round(progress)}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Goal
                    </div>
                </div>
            </div>

            <div className="xp-text" style={{ textAlign: 'center', marginTop: '1rem' }}>
                <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{(currentXP || 0).toLocaleString()} XP</div>
                <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                    / {(requiredXP || 0).toLocaleString()} XP to next level
                </div>
            </div>
        </div>
    );
}

export default XPBar;
