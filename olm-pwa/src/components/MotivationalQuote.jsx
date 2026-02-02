// =====================================================
// MOTIVATIONAL QUOTE COMPONENT
// Displays daily inspirational quotes from famous people
// =====================================================

import React, { useState, useEffect } from 'react';
import { getDailyQuote, getRandomQuote } from '../services/aiService';

function MotivationalQuote({ variant = 'card' }) {
    const [quote, setQuote] = useState(getDailyQuote());
    const [isAnimating, setIsAnimating] = useState(false);

    const refreshQuote = () => {
        setIsAnimating(true);
        setTimeout(() => {
            setQuote(getRandomQuote());
            setIsAnimating(false);
        }, 300);
    };

    if (variant === 'compact') {
        return (
            <div className="quote-compact">
                <span className="quote-text">"{quote.quote}"</span>
                <span className="quote-author">— {quote.author}</span>
                <style>{`
                    .quote-compact {
                        display: flex;
                        flex-wrap: wrap;
                        align-items: center;
                        gap: var(--space-2);
                        font-size: var(--font-size-sm);
                        color: var(--color-text-secondary);
                        font-style: italic;
                    }
                    .quote-compact .quote-author {
                        color: var(--color-primary-400);
                        font-style: normal;
                        font-weight: 500;
                    }
                `}</style>
            </div>
        );
    }

    return (
        <div className={`quote-card ${isAnimating ? 'animating' : ''}`}>
            <div className="quote-icon">💭</div>
            <div className="quote-content">
                <blockquote className="quote-text">
                    "{quote.quote}"
                </blockquote>
                <cite className="quote-author">— {quote.author}</cite>
            </div>
            <button className="quote-refresh" onClick={refreshQuote} title="Get new quote">
                🔄
            </button>

            <style>{`
                .quote-card {
                    position: relative;
                    background: linear-gradient(135deg, 
                        rgba(99, 102, 241, 0.15), 
                        rgba(139, 92, 246, 0.1),
                        rgba(236, 72, 153, 0.1)
                    );
                    border: 1px solid rgba(99, 102, 241, 0.3);
                    border-radius: var(--radius-xl);
                    padding: var(--space-6);
                    display: flex;
                    gap: var(--space-4);
                    align-items: flex-start;
                    overflow: hidden;
                    transition: all 0.3s ease;
                }

                .quote-card::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 3px;
                    background: linear-gradient(90deg, #6366f1, #8b5cf6, #ec4899);
                }

                .quote-card:hover {
                    border-color: rgba(99, 102, 241, 0.5);
                    box-shadow: 0 8px 32px rgba(99, 102, 241, 0.15);
                }

                .quote-card.animating {
                    opacity: 0.5;
                    transform: scale(0.98);
                }

                .quote-icon {
                    font-size: 2.5rem;
                    flex-shrink: 0;
                    animation: float 3s ease-in-out infinite;
                }

                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-5px); }
                }

                .quote-content {
                    flex: 1;
                }

                .quote-text {
                    font-size: var(--font-size-lg);
                    font-style: italic;
                    color: var(--color-text);
                    line-height: 1.6;
                    margin: 0 0 var(--space-3) 0;
                    padding: 0;
                    border: none;
                }

                .quote-author {
                    display: block;
                    font-size: var(--font-size-sm);
                    font-weight: 600;
                    color: var(--color-primary-400);
                    font-style: normal;
                }

                .quote-refresh {
                    position: absolute;
                    top: var(--space-4);
                    right: var(--space-4);
                    width: 36px;
                    height: 36px;
                    border: none;
                    background: var(--color-bg-tertiary);
                    border-radius: var(--radius-full);
                    font-size: 1rem;
                    cursor: pointer;
                    opacity: 0;
                    transition: all 0.2s;
                }

                .quote-card:hover .quote-refresh {
                    opacity: 1;
                }

                .quote-refresh:hover {
                    background: var(--color-primary-500);
                    transform: rotate(180deg);
                }
            `}</style>
        </div>
    );
}

export default MotivationalQuote;
