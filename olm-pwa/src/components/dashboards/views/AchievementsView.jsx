// =====================================================
// ACHIEVEMENTS VIEW COMPONENT
// Shows badges and level progress
// =====================================================

import React from 'react';
import BadgeDisplay from '../../gamification/BadgeDisplay';
import LevelProgress from '../../gamification/LevelProgress';
import '../../../styles/gamification.css';

function AchievementsView({ stats }) {
    return (
        <div className="view-container animate-fade-in">
            <div className="view-header">
                <h2>🏆 Achievements & Progress</h2>
                <p className="text-secondary">Track your learning milestones</p>
            </div>

            <div className="achievements-grid">
                {/* Level Card */}
                <div className="card level-overview">
                    <div className="card-header">
                        <h3>Current Level</h3>
                    </div>
                    <div className="level-details">
                        <LevelProgress
                            level={stats?.level || 1}
                            levelInfo={stats?.levelInfo}
                            xpTotal={stats?.xpTotal || 0}
                        />
                        <div className="xp-breakdown">
                            <div className="xp-stat">
                                <span className="label">Total XP</span>
                                <span className="value">{stats?.xpTotal?.toLocaleString()}</span>
                            </div>
                            <div className="xp-stat">
                                <span className="label">Next Level</span>
                                <span className="value">{stats?.levelInfo?.xpNeeded?.toLocaleString()} XP</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Streak Card */}
                <div className="card streak-overview">
                    <div className="card-header">
                        <h3>Daily Streak</h3>
                    </div>
                    <div className="streak-content">
                        <div className="streak-number">{stats?.currentStreak || 0}</div>
                        <div className="streak-label">Days</div>
                        <div className="streak-best">Best: {stats?.longestStreak || 0} days</div>
                    </div>
                </div>
            </div>

            {/* Badges Collection */}
            <div className="card badges-collection">
                <div className="card-header">
                    <h3>Badge Collection ({stats?.badges?.length || 0}/12)</h3>
                </div>
                <BadgeDisplay badges={stats?.badges || []} />
            </div>

            <style>{`
                .achievements-grid {
                    display: grid;
                    grid-template-columns: 2fr 1fr;
                    gap: var(--space-4);
                    margin-bottom: var(--space-6);
                }
                .level-overview .xp-breakdown {
                    display: flex;
                    justify-content: space-around;
                    margin-top: var(--space-4);
                    padding-top: var(--space-4);
                    border-top: 1px solid var(--color-border);
                }
                .xp-stat {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }
                .xp-stat .label {
                    color: var(--color-text-secondary);
                    font-size: 0.9em;
                }
                .xp-stat .value {
                    font-weight: 600;
                    font-size: 1.1em;
                    color: var(--color-primary);
                }
                .streak-content {
                    text-align: center;
                    padding: var(--space-4);
                }
                .streak-number {
                    font-size: 3rem;
                    font-weight: 800;
                    background: linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                .streak-best {
                    margin-top: var(--space-2);
                    color: var(--color-text-secondary);
                    font-size: 0.9em;
                }
                @media (max-width: 768px) {
                    .achievements-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}

export default AchievementsView;
