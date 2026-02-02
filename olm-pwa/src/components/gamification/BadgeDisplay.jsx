// =====================================================
// BADGE DISPLAY COMPONENT
// Grid of earned and locked badges
// =====================================================

import React from 'react';
import { BADGE_DEFINITIONS } from '../../services/gamification';

function BadgeDisplay({ badges = [] }) {
    // Get all badge types
    const allBadgeTypes = Object.keys(BADGE_DEFINITIONS);
    const earnedTypes = (badges || []).map(b => b.type);

    return (
        <div className="badges-grid">
            {allBadgeTypes.slice(0, 6).map((type) => {
                const badge = BADGE_DEFINITIONS[type];
                const isEarned = earnedTypes.includes(type);
                const earnedBadge = badges.find(b => b.type === type);

                return (
                    <div
                        key={type}
                        className={`badge-item ${!isEarned ? 'locked' : ''}`}
                        title={badge.description}
                    >
                        <div className="badge-icon">{badge.icon}</div>
                        <div className="badge-name">{badge.name}</div>
                        {isEarned && earnedBadge && (
                            <div className="badge-date">
                                {new Date(earnedBadge.earnedAt).toLocaleDateString()}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export default BadgeDisplay;
