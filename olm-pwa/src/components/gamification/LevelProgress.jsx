// =====================================================
// LEVEL PROGRESS COMPONENT
// Displays current level with title and progress
// =====================================================

import React from 'react';

function LevelProgress({ level, levelInfo, xpTotal }) {
    return (
        <>
            <div className="level-card-header">
                <div className="level-card-icon">{level}</div>
                <div className="level-card-info">
                    <h2>Level {level}</h2>
                    <h3>{levelInfo?.title || 'Novice Learner'}</h3>
                </div>
            </div>

            <div className="level-card-progress">
                <div className="level-card-progress-bar">
                    <div
                        className="level-card-progress-fill"
                        style={{ width: `${levelInfo?.progress || 0}%` }}
                    />
                </div>
                <div className="level-card-progress-text">
                    <span>{xpTotal?.toLocaleString() || 0} XP total</span>
                    {levelInfo?.nextLevel && (
                        <span>
                            {levelInfo.xpNeeded - levelInfo.xpInLevel} XP to Level {levelInfo.nextLevel.level}
                        </span>
                    )}
                </div>
            </div>
        </>
    );
}

export default LevelProgress;
