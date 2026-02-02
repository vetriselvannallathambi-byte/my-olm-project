// =====================================================
// ENHANCED XP BAR COMPONENT
// Modern animated XP progress bar with smooth transitions
// =====================================================

import React, { useEffect, useRef } from 'react';
import '../../styles/enhanced-dashboard.css';

function EnhancedXPBar({ currentXP, requiredXP, progress, level }) {
    const progressBarRef = useRef(null);
    const currentXPRef = useRef(currentXP);
    const progressRef = useRef(progress);

    // Animate XP changes
    useEffect(() => {
        if (!progressBarRef.current) return;

        const animateXPChange = () => {
            const startXP = currentXPRef.current;
            const endXP = currentXP;
            const startProgress = progressRef.current;
            const endProgress = progress;
            const duration = 1000;
            const startTime = performance.now();

            const animate = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progressRatio = Math.min(elapsed / duration, 1);
                
                // Ease out function
                const easeProgress = 1 - Math.pow(1 - progressRatio, 3);
                
                const currentXPValue = Math.floor(startXP + (endXP - startXP) * easeProgress);
                const currentProgressValue = startProgress + (endProgress - startProgress) * easeProgress;
                
                if (progressBarRef.current) {
                    progressBarRef.current.style.width = `${currentProgressValue}%`;
                    progressBarRef.current.setAttribute('data-xp', currentXPValue);
                }
                
                if (progressRatio < 1) {
                    requestAnimationFrame(animate);
                } else {
                    currentXPRef.current = endXP;
                    progressRef.current = endProgress;
                }
            };
            
            requestAnimationFrame(animate);
        };

        if (currentXP !== currentXPRef.current) {
            animateXPChange();
        }
    }, [currentXP, progress]);

    const percentage = Math.min(Math.max(progress, 0), 100);

    return (
        <div className="enhanced-xp-bar-container">
            <div className="xp-bar-header">
                <div className="xp-bar-title">
                    <span className="xp-icon">⚡</span>
                    <span>Level {level} Progress</span>
                </div>
                <div className="xp-bar-stats">
                    <span className="current-xp">{currentXP.toLocaleString()}</span>
                    <span className="xp-separator">/</span>
                    <span className="required-xp">{requiredXP.toLocaleString()} XP</span>
                </div>
            </div>
            
            <div className="enhanced-xp-bar-track">
                <div 
                    ref={progressBarRef}
                    className="enhanced-xp-bar-fill"
                    style={{ width: `${percentage}%` }}
                    data-xp={currentXP}
                >
                    <div className="xp-bar-glow"></div>
                    <div className="xp-bar-shine"></div>
                </div>
            </div>
            
            <div className="xp-bar-footer">
                <span className="progress-text">{Math.round(percentage)}% Complete</span>
                <span className="next-level-text">
                    {requiredXP - currentXP > 0 
                        ? `${(requiredXP - currentXP).toLocaleString()} XP to next level`
                        : 'Level up ready!'
                    }
                </span>
            </div>
        </div>
    );
}

export default EnhancedXPBar;