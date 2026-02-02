// =====================================================
// TEACHER SERVICE
// AI-powered recommendations and notification management
// =====================================================

import { supabase } from './supabase';

const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY;

// =====================================================
// NOTIFICATION SETTINGS
// =====================================================

export async function getNotificationSettings(teacherId) {
    const { data, error } = await supabase
        .from('teacher_settings')
        .select('*')
        .eq('teacher_id', teacherId)
        .single();

    if (error && error.code === 'PGRST116') {
        // No settings yet, return defaults
        return {
            email_at_risk: true,
            weekly_summary: true,
            milestone_notifications: false,
            daily_digest: false
        };
    }

    return data?.settings || {};
}

export async function saveNotificationSettings(teacherId, settings) {
    const { data, error } = await supabase
        .from('teacher_settings')
        .upsert({
            teacher_id: teacherId,
            settings,
            updated_at: new Date().toISOString()
        }, { onConflict: 'teacher_id' })
        .select()
        .single();

    if (error) throw error;
    return data;
}

// =====================================================
// AI-POWERED RECOMMENDATIONS
// =====================================================

export async function getAIRecommendation(studentData, type = 'motivation') {
    if (!GEMINI_API_KEY) {
        return getDefaultRecommendation(type);
    }

    const prompts = {
        motivation: `Generate a short, encouraging message (max 2 sentences) for a student named ${studentData.name} who has a ${studentData.streak}-day streak and ${studentData.xp} XP. Be warm and motivating.`,
        goals: `Suggest 3 small, achievable learning goals for a student with ${studentData.streak}-day streak. Format as a numbered list. Keep each goal under 15 words.`,
        celebration: `Write a short celebration message (1 sentence) for a student who achieved: ${studentData.achievement}. Be enthusiastic!`,
        pairing: `Suggest why pairing an at-risk student with an active learner could help. Give 1 specific benefit in 1 sentence.`
    };

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompts[type] }] }],
                    generationConfig: { maxOutputTokens: 150, temperature: 0.8 }
                })
            }
        );

        const result = await response.json();
        return result.candidates?.[0]?.content?.parts?.[0]?.text || getDefaultRecommendation(type);
    } catch (error) {
        console.error('AI Error:', error);
        return getDefaultRecommendation(type);
    }
}

function getDefaultRecommendation(type) {
    const defaults = {
        motivation: "Keep going! Every small step counts towards your learning journey.",
        goals: "1. Complete one lesson today\n2. Review yesterday's notes\n3. Practice for 15 minutes",
        celebration: "Amazing work! Your dedication is truly inspiring! 🎉",
        pairing: "Active learners can share study strategies and provide encouragement."
    };
    return defaults[type] || defaults.motivation;
}

// =====================================================
// STUDENT ACTIONS
// =====================================================

export async function sendMessage(teacherId, studentId, message) {
    const { data, error } = await supabase
        .from('teacher_messages')
        .insert({
            teacher_id: teacherId,
            student_id: studentId,
            message,
            type: 'check_in'
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function setStudentGoals(teacherId, studentId, goals) {
    const { data, error } = await supabase
        .from('student_goals')
        .insert({
            teacher_id: teacherId,
            student_id: studentId,
            goals,
            status: 'active'
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function sendCelebration(teacherId, studentId, achievement) {
    const { data, error } = await supabase
        .from('teacher_messages')
        .insert({
            teacher_id: teacherId,
            student_id: studentId,
            message: achievement,
            type: 'celebration'
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function pairStudents(teacherId, atRiskId, activeId) {
    const { data, error } = await supabase
        .from('student_pairs')
        .insert({
            teacher_id: teacherId,
            at_risk_student_id: atRiskId,
            active_student_id: activeId,
            status: 'active'
        })
        .select()
        .single();

    if (error) throw error;
    return data;
}

export default {
    getNotificationSettings,
    saveNotificationSettings,
    getAIRecommendation,
    sendMessage,
    setStudentGoals,
    sendCelebration,
    pairStudents
};
