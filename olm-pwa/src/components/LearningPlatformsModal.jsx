// =====================================================
// LEARNING PLATFORMS MODAL
// Shows educational platforms organized by category
// =====================================================

import React, { useState } from 'react';
import { getEducationalPlatforms } from '../services/aiService';

const CATEGORY_INFO = {
    video: { label: 'Video Learning', emoji: '🎬', color: '#ef4444' },
    courses: { label: 'Online Courses', emoji: '📚', color: '#3b82f6' },
    coding: { label: 'Coding Practice', emoji: '💻', color: '#22c55e' },
    indian: { label: 'Indian Platforms', emoji: '🇮🇳', color: '#f97316' },
    international: { label: 'International', emoji: '🌍', color: '#8b5cf6' },
    reference: { label: 'Reference', emoji: '📖', color: '#06b6d4' }
};

function LearningPlatformsModal({ isOpen, onClose }) {
    const [activeCategory, setActiveCategory] = useState('courses');
    const platforms = getEducationalPlatforms();

    if (!isOpen) return null;

    const handlePlatformClick = (url) => {
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content learning-platforms-modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="modal-header">
                    <div className="modal-title-group">
                        <span className="modal-icon">🎓</span>
                        <h2>Start Learning</h2>
                    </div>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>

                {/* Category Tabs */}
                <div className="category-tabs">
                    {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                        <button
                            key={key}
                            className={`category-tab ${activeCategory === key ? 'active' : ''}`}
                            onClick={() => setActiveCategory(key)}
                            style={{ '--tab-color': info.color }}
                        >
                            <span className="tab-emoji">{info.emoji}</span>
                            <span className="tab-label">{info.label}</span>
                        </button>
                    ))}
                </div>

                {/* Platforms Grid */}
                <div className="platforms-grid">
                    {platforms[activeCategory]?.map((platform, index) => (
                        <div
                            key={platform.name}
                            className="platform-card"
                            onClick={() => handlePlatformClick(platform.url)}
                            style={{ animationDelay: `${index * 0.05}s` }}
                        >
                            <div className="platform-icon">{platform.icon}</div>
                            <div className="platform-info">
                                <h3 className="platform-name">{platform.name}</h3>
                                <p className="platform-description">{platform.description}</p>
                            </div>
                            <div className="platform-arrow">→</div>
                        </div>
                    ))}
                </div>

                {/* Footer Tip */}
                <div className="modal-footer">
                    <div className="tip-icon">💡</div>
                    <p>Tip: Your learning time will be automatically tracked by the OLM extension!</p>
                </div>

                <style>{`
                    .modal-overlay {
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(0, 0, 0, 0.7);
                        backdrop-filter: blur(8px);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 1000;
                        animation: fadeIn 0.2s ease-out;
                    }

                    .learning-platforms-modal {
                        background: linear-gradient(145deg, var(--color-bg-secondary), var(--color-bg));
                        border: 1px solid var(--color-border);
                        border-radius: var(--radius-2xl);
                        width: 90%;
                        max-width: 800px;
                        max-height: 85vh;
                        overflow: hidden;
                        display: flex;
                        flex-direction: column;
                        animation: slideUp 0.3s ease-out;
                        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
                    }

                    .modal-header {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        padding: var(--space-6);
                        border-bottom: 1px solid var(--color-border);
                        background: linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.1));
                    }

                    .modal-title-group {
                        display: flex;
                        align-items: center;
                        gap: var(--space-3);
                    }

                    .modal-icon {
                        font-size: 2rem;
                        animation: bounce 2s infinite;
                    }

                    .modal-header h2 {
                        font-size: var(--font-size-2xl);
                        background: linear-gradient(135deg, #6366f1, #8b5cf6);
                        -webkit-background-clip: text;
                        -webkit-text-fill-color: transparent;
                        background-clip: text;
                    }

                    .modal-close {
                        width: 40px;
                        height: 40px;
                        border: none;
                        background: var(--color-bg-tertiary);
                        border-radius: var(--radius-full);
                        font-size: 1.5rem;
                        cursor: pointer;
                        color: var(--color-text-secondary);
                        transition: all 0.2s;
                    }

                    .modal-close:hover {
                        background: var(--color-danger);
                        color: white;
                        transform: rotate(90deg);
                    }

                    .category-tabs {
                        display: flex;
                        gap: var(--space-2);
                        padding: var(--space-4) var(--space-6);
                        overflow-x: auto;
                        scrollbar-width: none;
                        -ms-overflow-style: none;
                    }

                    .category-tabs::-webkit-scrollbar {
                        display: none;
                    }

                    .category-tab {
                        display: flex;
                        align-items: center;
                        gap: var(--space-2);
                        padding: var(--space-2) var(--space-4);
                        border: 1px solid var(--color-border);
                        border-radius: var(--radius-full);
                        background: var(--color-bg-tertiary);
                        cursor: pointer;
                        white-space: nowrap;
                        transition: all 0.2s;
                        color: var(--color-text-secondary);
                    }

                    .category-tab:hover {
                        border-color: var(--tab-color);
                        background: rgba(99, 102, 241, 0.1);
                    }

                    .category-tab.active {
                        background: var(--tab-color);
                        border-color: var(--tab-color);
                        color: white;
                        box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
                    }

                    .tab-emoji {
                        font-size: 1.1rem;
                    }

                    .tab-label {
                        font-size: var(--font-size-sm);
                        font-weight: 500;
                    }

                    .platforms-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
                        gap: var(--space-4);
                        padding: var(--space-4) var(--space-6);
                        overflow-y: auto;
                        flex: 1;
                    }

                    .platform-card {
                        display: flex;
                        align-items: center;
                        gap: var(--space-3);
                        padding: var(--space-4);
                        background: var(--color-bg-tertiary);
                        border: 1px solid var(--color-border);
                        border-radius: var(--radius-lg);
                        cursor: pointer;
                        transition: all 0.2s;
                        animation: fadeInUp 0.3s ease-out backwards;
                    }

                    .platform-card:hover {
                        border-color: var(--color-primary-500);
                        background: rgba(99, 102, 241, 0.1);
                        transform: translateY(-2px);
                        box-shadow: 0 8px 25px rgba(99, 102, 241, 0.2);
                    }

                    .platform-icon {
                        font-size: 1.8rem;
                        flex-shrink: 0;
                    }

                    .platform-info {
                        flex: 1;
                        min-width: 0;
                    }

                    .platform-name {
                        font-size: var(--font-size-base);
                        font-weight: 600;
                        color: var(--color-text);
                        margin-bottom: 2px;
                    }

                    .platform-description {
                        font-size: var(--font-size-xs);
                        color: var(--color-text-secondary);
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        margin: 0;
                    }

                    .platform-arrow {
                        font-size: 1.2rem;
                        color: var(--color-primary-400);
                        opacity: 0;
                        transform: translateX(-10px);
                        transition: all 0.2s;
                    }

                    .platform-card:hover .platform-arrow {
                        opacity: 1;
                        transform: translateX(0);
                    }

                    .modal-footer {
                        display: flex;
                        align-items: center;
                        gap: var(--space-3);
                        padding: var(--space-4) var(--space-6);
                        background: rgba(99, 102, 241, 0.1);
                        border-top: 1px solid var(--color-border);
                    }

                    .tip-icon {
                        font-size: 1.5rem;
                    }

                    .modal-footer p {
                        font-size: var(--font-size-sm);
                        color: var(--color-text-secondary);
                        margin: 0;
                    }

                    @keyframes fadeInUp {
                        from {
                            opacity: 0;
                            transform: translateY(10px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    @media (max-width: 600px) {
                        .learning-platforms-modal {
                            width: 95%;
                            max-height: 90vh;
                        }

                        .platforms-grid {
                            grid-template-columns: 1fr;
                        }

                        .category-tabs {
                            padding: var(--space-3);
                        }
                    }
                `}</style>
            </div>
        </div>
    );
}

export default LearningPlatformsModal;
