// =====================================================
// OLM - SUPABASE EDGE FUNCTION: AI MOTIVATION
// Analyzes learning patterns and generates motivation
// =====================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        // Get Supabase client
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        // Get user from request or process all users if cron
        const { user_id } = await req.json().catch(() => ({ user_id: null }));

        if (user_id) {
            // Process single user
            const insight = await generateInsightForUser(supabaseClient, user_id);
            return new Response(
                JSON.stringify(insight),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        } else {
            // Process all users (called by cron)
            const result = await processAllUsers(supabaseClient);
            return new Response(
                JSON.stringify(result),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }
    } catch (error) {
        console.error('Error:', error);
        return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});

// =====================================================
// MAIN PROCESSING FUNCTIONS
// =====================================================

async function processAllUsers(supabase) {
    // Get all students
    const { data: students, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'student');

    if (error) throw error;

    let processed = 0;
    let errors = 0;

    for (const student of students) {
        try {
            await generateInsightForUser(supabase, student.id);
            processed++;
        } catch (err) {
            console.error(`Error processing user ${student.id}:`, err);
            errors++;
        }
    }

    return { processed, errors, total: students.length };
}

async function generateInsightForUser(supabase, userId) {
    // Get user's activity data for the past 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: activities, error: activitiesError } = await supabase
        .from('activity_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', sevenDaysAgo.toISOString())
        .order('created_at', { ascending: false });

    if (activitiesError) throw activitiesError;

    // Get user's streak info
    const { data: streak, error: streakError } = await supabase
        .from('streaks')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (streakError && streakError.code !== 'PGRST116') throw streakError;

    // Get user's points
    const { data: points, error: pointsError } = await supabase
        .from('points')
        .select('*')
        .eq('user_id', userId)
        .single();

    if (pointsError && pointsError.code !== 'PGRST116') throw pointsError;

    // Analyze patterns
    const analysis = analyzePatterns(activities, streak, points);

    // Generate insight based on analysis
    const insight = await generateInsight(analysis);

    // Store insight in database
    const { data: savedInsight, error: insertError } = await supabase
        .from('ai_insights')
        .insert({
            user_id: userId,
            insight_type: insight.type,
            message: insight.message,
            risk_score: insight.riskScore,
            recommendations: insight.recommendations
        })
        .select()
        .single();

    if (insertError) throw insertError;

    return savedInsight;
}

// =====================================================
// PATTERN ANALYSIS
// =====================================================

function analyzePatterns(activities, streak, points) {
    const now = new Date();

    // Calculate metrics
    const totalDuration = activities.reduce((sum, a) => sum + a.duration_seconds, 0);
    const totalSessions = activities.length;
    const totalDistractions = activities.reduce((sum, a) => sum + a.distractions, 0);
    const avgSessionDuration = totalSessions > 0 ? totalDuration / totalSessions : 0;

    // Platform diversity
    const platforms = new Set(activities.map(a => a.platform));

    // Time of day analysis
    const hourCounts = {};
    activities.forEach(a => {
        const hour = new Date(a.created_at).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });
    const peakHour = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

    // Days since last activity
    const lastActivity = activities[0];
    const daysSinceActivity = lastActivity
        ? Math.floor((now - new Date(lastActivity.created_at)) / (1000 * 60 * 60 * 24))
        : 999;

    // Calculate dropout risk score (0-1)
    let riskScore = 0;

    // No activity in 3+ days = high risk
    if (daysSinceActivity >= 3) riskScore += 0.4;
    else if (daysSinceActivity >= 1) riskScore += 0.2;

    // Broken streak = medium risk
    if (streak?.current_streak === 0 && streak?.longest_streak > 3) riskScore += 0.2;

    // Decreasing session duration = risk
    if (avgSessionDuration < 300) riskScore += 0.15; // Less than 5 min avg

    // High distraction rate = risk
    const distractionRate = totalSessions > 0 ? totalDistractions / totalSessions : 0;
    if (distractionRate > 5) riskScore += 0.15;

    // Declining activity pattern
    const recentActivities = activities.filter(a => {
        const days = (now - new Date(a.created_at)) / (1000 * 60 * 60 * 24);
        return days <= 3;
    });
    const olderActivities = activities.filter(a => {
        const days = (now - new Date(a.created_at)) / (1000 * 60 * 60 * 24);
        return days > 3;
    });

    if (recentActivities.length < olderActivities.length / 2) riskScore += 0.1;

    // Cap at 1.0
    riskScore = Math.min(riskScore, 1.0);

    return {
        totalDuration,
        totalSessions,
        totalDistractions,
        avgSessionDuration,
        platforms: Array.from(platforms),
        peakHour: peakHour ? parseInt(peakHour) : null,
        daysSinceActivity,
        currentStreak: streak?.current_streak || 0,
        longestStreak: streak?.longest_streak || 0,
        totalXP: points?.xp_total || 0,
        level: points?.level || 1,
        riskScore,
        distractionRate
    };
}

// =====================================================
// INSIGHT GENERATION
// =====================================================

async function generateInsight(analysis) {
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

    // Try OpenAI if available
    if (OPENAI_API_KEY) {
        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'system',
                            content: `You are a supportive AI learning coach. Generate a brief, personalized motivational message based on the student's learning data. Be encouraging but honest. Keep it under 100 words.`
                        },
                        {
                            role: 'user',
                            content: `Student data:
- Total study time this week: ${Math.round(analysis.totalDuration / 60)} minutes
- Sessions: ${analysis.totalSessions}
- Current streak: ${analysis.currentStreak} days
- Longest streak: ${analysis.longestStreak} days
- Days since last activity: ${analysis.daysSinceActivity}
- Risk score: ${(analysis.riskScore * 100).toFixed(0)}%
- Level: ${analysis.level}
- Distraction rate: ${analysis.distractionRate.toFixed(1)} per session
- Peak learning hour: ${analysis.peakHour !== null ? analysis.peakHour + ':00' : 'N/A'}
- Platforms used: ${analysis.platforms.join(', ') || 'None'}

Generate a personalized motivational message.`
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 150
                })
            });

            const result = await response.json();
            const message = result.choices?.[0]?.message?.content;

            if (message) {
                return {
                    type: getInsightType(analysis.riskScore),
                    message: message.trim(),
                    riskScore: analysis.riskScore,
                    recommendations: generateRecommendations(analysis)
                };
            }
        } catch (error) {
            console.error('OpenAI error, falling back to rules:', error);
        }
    }

    // Fallback to rule-based generation
    return generateRuleBasedInsight(analysis);
}

function generateRuleBasedInsight(analysis) {
    let message = '';
    let type = 'motivation';

    // High risk - urgent message
    if (analysis.riskScore >= 0.7) {
        type = 'warning';
        if (analysis.daysSinceActivity >= 3) {
            message = `Hey! We miss you! It's been ${analysis.daysSinceActivity} days since your last learning session. Your ${analysis.longestStreak}-day streak record is waiting to be broken. Just 10 minutes today can restart your journey! 🚀`;
        } else {
            message = `Your learning momentum is slowing down. Remember why you started! Take a quick 15-minute session today to get back on track. You've got ${analysis.totalXP.toLocaleString()} XP - let's add more! 💪`;
        }
    }
    // Medium risk - encouragement
    else if (analysis.riskScore >= 0.4) {
        type = 'recommendation';
        if (analysis.currentStreak > 0) {
            message = `Great job keeping your ${analysis.currentStreak}-day streak alive! To reach the next level, try extending your sessions by just 5 more minutes. Small steps lead to big achievements! 🌟`;
        } else {
            message = `Time to start a new streak! Your best was ${analysis.longestStreak} days. Today is the perfect day to begin again. Even 10 minutes counts! 📚`;
        }
    }
    // Low risk - celebration
    else {
        type = analysis.currentStreak >= 7 ? 'celebration' : 'motivation';
        if (analysis.currentStreak >= 7) {
            message = `Incredible! 🔥 ${analysis.currentStreak}-day streak! You're in the top performers. At this rate, you'll reach Level ${analysis.level + 1} in no time. Keep crushing it! 🏆`;
        } else if (analysis.totalSessions >= 5) {
            message = `Strong week! You've completed ${analysis.totalSessions} learning sessions. Your consistency is paying off. Ready to unlock the next achievement? 🎯`;
        } else {
            message = `Welcome back! You're at Level ${analysis.level} with ${analysis.totalXP.toLocaleString()} XP. Every session brings you closer to mastery. What will you learn today? 🧠`;
        }
    }

    return {
        type,
        message,
        riskScore: analysis.riskScore,
        recommendations: generateRecommendations(analysis)
    };
}

function getInsightType(riskScore) {
    if (riskScore >= 0.7) return 'warning';
    if (riskScore >= 0.4) return 'recommendation';
    if (riskScore <= 0.1) return 'celebration';
    return 'motivation';
}

function generateRecommendations(analysis) {
    const recommendations = [];

    if (analysis.daysSinceActivity >= 2) {
        recommendations.push('Start with a short 10-minute session to rebuild momentum');
    }

    if (analysis.peakHour !== null) {
        const hourStr = analysis.peakHour < 12 ? `${analysis.peakHour} AM` : `${analysis.peakHour - 12 || 12} PM`;
        recommendations.push(`Schedule your study time around ${hourStr} - that's when you focus best`);
    }

    if (analysis.distractionRate > 3) {
        recommendations.push('Try closing extra browser tabs to minimize distractions');
    }

    if (analysis.platforms.length === 1) {
        recommendations.push('Explore a new learning platform to keep things fresh');
    }

    if (analysis.avgSessionDuration < 600 && analysis.totalSessions > 3) {
        recommendations.push('Challenge yourself with longer 20-minute focused sessions');
    }

    return recommendations.slice(0, 3);
}
