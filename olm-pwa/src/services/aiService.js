// =====================================================
// AI SERVICE - GEMINI AI INTEGRATION
// Provides AI-powered features: quotes, insights, gamification
// =====================================================

const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

// =====================================================
// MOTIVATIONAL QUOTES
// =====================================================

const FAMOUS_QUOTES = [
    { quote: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { quote: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
    { quote: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King" },
    { quote: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi" },
    { quote: "The more that you read, the more things you will know. The more that you learn, the more places you'll go.", author: "Dr. Seuss" },
    { quote: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
    { quote: "The mind is not a vessel to be filled, but a fire to be kindled.", author: "Plutarch" },
    { quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { quote: "The expert in anything was once a beginner.", author: "Helen Hayes" },
    { quote: "Learning never exhausts the mind.", author: "Leonardo da Vinci" },
    { quote: "The only person who is educated is the one who has learned how to learn and change.", author: "Carl Rogers" },
    { quote: "Education is not preparation for life; education is life itself.", author: "John Dewey" },
    { quote: "The roots of education are bitter, but the fruit is sweet.", author: "Aristotle" },
    { quote: "Knowledge is power. Information is liberating.", author: "Kofi Annan" },
    { quote: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
    { quote: "The capacity to learn is a gift; the ability to learn is a skill; the willingness to learn is a choice.", author: "Brian Herbert" },
    { quote: "Tell me and I forget. Teach me and I remember. Involve me and I learn.", author: "Benjamin Franklin" },
    { quote: "In learning you will teach, and in teaching you will learn.", author: "Phil Collins" },
    { quote: "Anyone who stops learning is old, whether at twenty or eighty.", author: "Henry Ford" },
    { quote: "The only true wisdom is in knowing you know nothing.", author: "Socrates" },
    { quote: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
    { quote: "Dream big and dare to fail.", author: "Norman Vaughan" },
    { quote: "What we learn with pleasure we never forget.", author: "Alfred Mercier" },
    { quote: "The important thing is not to stop questioning.", author: "Albert Einstein" },
    { quote: "Self-education is, I firmly believe, the only kind of education there is.", author: "Isaac Asimov" },
    { quote: "Develop a passion for learning. If you do, you will never cease to grow.", author: "Anthony J. D'Angelo" },
    { quote: "Learning is a treasure that will follow its owner everywhere.", author: "Chinese Proverb" },
    { quote: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { quote: "I am still learning.", author: "Michelangelo" },
    { quote: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" }
];

/**
 * Get a motivational quote for today (changes daily)
 */
export function getDailyQuote() {
    const today = new Date();
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
    const index = dayOfYear % FAMOUS_QUOTES.length;
    return FAMOUS_QUOTES[index];
}

/**
 * Get a random motivational quote
 */
export function getRandomQuote() {
    return FAMOUS_QUOTES[Math.floor(Math.random() * FAMOUS_QUOTES.length)];
}

// =====================================================
// AI-POWERED INSIGHTS WITH GEMINI
// =====================================================

/**
 * Generate personalized learning insight using Gemini AI
 */
export async function generateLearningInsight(userStats) {
    if (!GEMINI_API_KEY) {
        return getFallbackInsight(userStats);
    }

    try {
        const prompt = `You are an AI learning coach. Based on this student's stats, provide a short, personalized motivational message (max 2 sentences):
        - Current streak: ${userStats.currentStreak || 0} days
        - Total XP: ${userStats.xpTotal || 0}
        - Level: ${userStats.level || 1}
        - XP earned today: ${userStats.xpToday || 0}
        - Last active: ${userStats.lastActiveDate || 'unknown'}
        
        Be encouraging and specific. Focus on their progress and next steps.`;

        const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 100
                }
            })
        });

        if (!response.ok) {
            throw new Error('Gemini API error');
        }

        const data = await response.json();
        const message = data.candidates?.[0]?.content?.parts?.[0]?.text || getFallbackInsight(userStats).message;

        return {
            message: message.trim(),
            type: 'ai_generated',
            riskScore: calculateDropoutRisk(userStats)
        };
    } catch (error) {
        console.error('Error generating AI insight:', error);
        return getFallbackInsight(userStats);
    }
}

/**
 * Calculate dropout risk based on user behavior
 */
function calculateDropoutRisk(stats) {
    let risk = 0;

    // No activity today increases risk
    if (!stats.xpToday || stats.xpToday === 0) {
        risk += 0.2;
    }

    // Broken streak increases risk
    if (stats.currentStreak === 0 && stats.longestStreak > 3) {
        risk += 0.3;
    }

    // Low total XP indicates new user who might drop out
    if (stats.xpTotal < 500) {
        risk += 0.1;
    }

    // Long time since last activity
    if (stats.lastActiveDate) {
        const daysSinceActive = Math.floor(
            (new Date() - new Date(stats.lastActiveDate)) / (1000 * 60 * 60 * 24)
        );
        if (daysSinceActive > 3) risk += 0.2;
        if (daysSinceActive > 7) risk += 0.2;
    }

    return Math.min(risk, 1);
}

/**
 * Fallback insight when AI is unavailable
 */
function getFallbackInsight(stats) {
    const messages = [];

    if (stats.currentStreak >= 7) {
        messages.push(`🔥 Incredible! You're on a ${stats.currentStreak}-day streak! Your consistency is paying off.`);
    } else if (stats.currentStreak >= 3) {
        messages.push(`🌟 Great job maintaining your ${stats.currentStreak}-day streak! Keep the momentum going!`);
    } else if (stats.currentStreak === 0 && stats.longestStreak > 0) {
        messages.push(`💪 Time to restart your streak! You've done ${stats.longestStreak} days before, you can do it again!`);
    } else {
        messages.push(`🚀 Every expert was once a beginner. Start your learning journey today!`);
    }

    if (stats.xpToday > 100) {
        messages.push(`⚡ You've earned ${stats.xpToday} XP today! Amazing progress!`);
    }

    return {
        message: messages[0],
        type: 'fallback',
        riskScore: calculateDropoutRisk(stats)
    };
}

// =====================================================
// AI-POWERED SITE CLASSIFICATION
// =====================================================

const EDUCATIONAL_DOMAINS = [
    // Video Learning
    'youtube.com', 'vimeo.com',
    // MOOCs & Courses
    'coursera.org', 'udemy.com', 'edx.org', 'skillshare.com', 'pluralsight.com',
    'linkedin.com/learning', 'masterclass.com', 'udacity.com',
    // Coding Platforms
    'leetcode.com', 'hackerrank.com', 'codecademy.com', 'freecodecamp.org',
    'codewars.com', 'exercism.org', 'kaggle.com', 'replit.com',
    // Indian Platforms
    'nptel.ac.in', 'swayam.gov.in', 'unacademy.com', 'byjus.com',
    'vedantu.com', 'toppr.com', 'meritnation.com', 'gradeup.co',
    'studyiq.com', 'testbook.com', 'oliveboard.in',
    // International Education
    'khanacademy.org', 'brilliant.org', 'mit.edu', 'ocw.mit.edu',
    'stanford.edu', 'harvardx.org', 'duolingo.com', 'memrise.com',
    // Documentation & Reference
    'docs.google.com', 'notion.so', 'wikipedia.org', 'stackoverflow.com',
    'developer.mozilla.org', 'w3schools.com', 'geeksforgeeks.org',
    // Research & Academic
    'scholar.google.com', 'researchgate.net', 'academia.edu', 'arxiv.org',
    'jstor.org', 'pubmed.ncbi.nlm.nih.gov'
];

const BLOCKED_DOMAINS = [
    // Social Media
    'facebook.com', 'instagram.com', 'twitter.com', 'x.com', 'tiktok.com',
    'snapchat.com', 'reddit.com', 'tumblr.com', 'pinterest.com',
    // Entertainment
    'netflix.com', 'primevideo.com', 'hotstar.com', 'hulu.com',
    'twitch.tv', 'discord.com', '9gag.com',
    // Gaming
    'store.steampowered.com', 'epicgames.com', 'roblox.com',
    // Shopping
    'amazon.in', 'flipkart.com', 'myntra.com', 'ajio.com',
    // News/Distraction
    'buzzfeed.com', 'dailymail.co.uk'
];

/**
 * Check if a URL is an educational site
 */
export function isEducationalSite(url) {
    try {
        const hostname = new URL(url).hostname.toLowerCase();
        return EDUCATIONAL_DOMAINS.some(domain =>
            hostname.includes(domain.replace('www.', ''))
        );
    } catch {
        return false;
    }
}

/**
 * Check if a URL should be blocked
 */
export function shouldBlockSite(url) {
    try {
        const hostname = new URL(url).hostname.toLowerCase();
        return BLOCKED_DOMAINS.some(domain =>
            hostname.includes(domain.replace('www.', ''))
        );
    } catch {
        return false;
    }
}

/**
 * Get list of educational platforms by category
 */
export function getEducationalPlatforms() {
    return {
        video: [
            { name: 'YouTube', url: 'https://youtube.com', icon: '▶️', description: 'Educational channels & tutorials' },
            { name: 'Khan Academy', url: 'https://khanacademy.org', icon: '🧠', description: 'Free courses on math, science & more' }
        ],
        courses: [
            { name: 'Coursera', url: 'https://coursera.org', icon: '📘', description: 'University courses & certificates' },
            { name: 'Udemy', url: 'https://udemy.com', icon: '🎓', description: 'Thousands of courses on any topic' },
            { name: 'edX', url: 'https://edx.org', icon: '🏛️', description: 'Harvard, MIT & top university courses' },
            { name: 'Skillshare', url: 'https://skillshare.com', icon: '🎨', description: 'Creative & business skills' },
            { name: 'Pluralsight', url: 'https://pluralsight.com', icon: '💻', description: 'Tech & IT skills' },
            { name: 'LinkedIn Learning', url: 'https://linkedin.com/learning', icon: '💼', description: 'Professional development' },
            { name: 'Udacity', url: 'https://udacity.com', icon: '🚀', description: 'Tech nanodegrees' }
        ],
        coding: [
            { name: 'LeetCode', url: 'https://leetcode.com', icon: '⚡', description: 'Coding interview prep' },
            { name: 'HackerRank', url: 'https://hackerrank.com', icon: '💡', description: 'Coding challenges' },
            { name: 'Codecademy', url: 'https://codecademy.com', icon: '📝', description: 'Interactive coding lessons' },
            { name: 'freeCodeCamp', url: 'https://freecodecamp.org', icon: '🆓', description: 'Free coding bootcamp' },
            { name: 'Codewars', url: 'https://codewars.com', icon: '⚔️', description: 'Code kata challenges' },
            { name: 'Kaggle', url: 'https://kaggle.com', icon: '📊', description: 'Data science & ML' }
        ],
        indian: [
            { name: 'NPTEL', url: 'https://nptel.ac.in', icon: '🇮🇳', description: 'IIT & IISc courses' },
            { name: 'SWAYAM', url: 'https://swayam.gov.in', icon: '🏛️', description: 'Government MOOCs' },
            { name: 'Unacademy', url: 'https://unacademy.com', icon: '📚', description: 'Competitive exam prep' },
            { name: 'BYJU\'S', url: 'https://byjus.com', icon: '🎯', description: 'K-12 learning' },
            { name: 'Vedantu', url: 'https://vedantu.com', icon: '👨‍🏫', description: 'Live tutoring' },
            { name: 'Toppr', url: 'https://toppr.com', icon: '📱', description: 'Personalized learning' },
            { name: 'Study IQ', url: 'https://studyiq.com', icon: '🧪', description: 'Government exams' },
            { name: 'Testbook', url: 'https://testbook.com', icon: '📋', description: 'Test series & mock tests' }
        ],
        international: [
            { name: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu', icon: '🏫', description: 'Free MIT courses' },
            { name: 'Brilliant', url: 'https://brilliant.org', icon: '✨', description: 'Problem-solving skills' },
            { name: 'Duolingo', url: 'https://duolingo.com', icon: '🦉', description: 'Language learning' },
            { name: 'Memrise', url: 'https://memrise.com', icon: '🌍', description: 'Language & vocabulary' }
        ],
        reference: [
            { name: 'Stack Overflow', url: 'https://stackoverflow.com', icon: '📋', description: 'Developer Q&A' },
            { name: 'GeeksforGeeks', url: 'https://geeksforgeeks.org', icon: '🖥️', description: 'CS tutorials & practice' },
            { name: 'MDN Web Docs', url: 'https://developer.mozilla.org', icon: '📖', description: 'Web development docs' },
            { name: 'W3Schools', url: 'https://w3schools.com', icon: '🌐', description: 'Web tutorials' }
        ]
    };
}

export default {
    getDailyQuote,
    getRandomQuote,
    generateLearningInsight,
    isEducationalSite,
    shouldBlockSite,
    getEducationalPlatforms,
    EDUCATIONAL_DOMAINS,
    BLOCKED_DOMAINS
};
