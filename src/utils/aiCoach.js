/**
 * AI Productivity Coach — Rule-based insight generator
 * Analyzes recent sessions and produces actionable workflow-based advice
 */

export function generateInsights(sessions, rewards) {
  const insights = [];
  if (!sessions || sessions.length === 0) {
    insights.push({
      type: 'info',
      icon: '🚀',
      message: 'Start your first focus session to get personalized insights!',
    });
    return insights;
  }

  const today = sessions.filter((s) => {
    const d = s.createdAt?.toDate?.() || 
              (s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date(s.createdAt));
    return new Date() - d < 24 * 60 * 60 * 1000;
  });

  // 1. Longest Focus Session
  const longestSession = sessions.reduce((max, s) => {
    const dur = (s.deepWorkTime || 0) + (s.idleTime || 0);
    const maxDur = (max.deepWorkTime || 0) + (max.idleTime || 0);
    return dur > maxDur ? s : max;
  }, sessions[0]);

  const longestMins = (longestSession.deepWorkTime || 0) + (longestSession.idleTime || 0);
  if (longestMins > 0) {
    insights.push({
      type: 'success',
      icon: '🏆',
      message: `Longest focus session: A ${longestMins}-minute ${longestSession.category} deep-work session.`,
    });
  }

  // 2. Productivity Improvement compared to previous session
  if (sessions.length >= 2) {
    const latest = sessions[sessions.length - 1];
    const prev = sessions[sessions.length - 2];
    const scoreDiff = (latest.focusScore || 0) - (prev.focusScore || 0);
    if (scoreDiff > 0) {
      insights.push({
        type: 'success',
        icon: '📈',
        message: `Productivity increase: Your latest focus score improved by +${scoreDiff}% compared to the previous session!`,
      });
    } else if (scoreDiff < -5) {
      insights.push({
        type: 'tip',
        icon: '💡',
        message: `Focus quality declined by ${Math.abs(scoreDiff)}%. Try creating a shorter, isolated session.`,
      });
    }
  }

  // 3. Most Used Development and Learning resources
  const devTimes = {};
  const learningTimes = {};
  
  const devSites = [
    'github.com', 'chatgpt.com', 'chat.openai.com', 'claude.ai', 'gemini.google.com',
    'stackoverflow.com', 'stackexchange.com', 'firebase.google.com', 'react.dev', 'npmjs.com'
  ];
  
  const learnSites = [
    'geeksforgeeks.org', 'developer.mozilla.org', 'w3schools.com', 'leetcode.com',
    'hackerrank.com', 'coursera.org', 'udemy.com'
  ];

  sessions.forEach(s => {
    if (s.domainTimes) {
      Object.entries(s.domainTimes).forEach(([domain, duration]) => {
        const d = domain.toLowerCase();
        if (devSites.some(site => d === site || d.endsWith('.' + site))) {
          devTimes[domain] = (devTimes[domain] || 0) + duration;
        } else if (learnSites.some(site => d === site || d.endsWith('.' + site))) {
          learningTimes[domain] = (learningTimes[domain] || 0) + duration;
        }
      });
    }
  });

  const topDev = Object.entries(devTimes).sort((a, b) => b[1] - a[1])[0];
  if (topDev) {
    insights.push({
      type: 'tip',
      icon: '💻',
      message: `Most used development resource: ${topDev[0]} was active for ${Math.round(topDev[1])} minutes.`,
    });
  }

  const topLearn = Object.entries(learningTimes).sort((a, b) => b[1] - a[1])[0];
  if (topLearn) {
    insights.push({
      type: 'tip',
      icon: '📚',
      message: `Most used learning resource: ${topLearn[0]} was active for ${Math.round(topLearn[1])} minutes.`,
    });
  }

  // 4. Most productive workflow today (highest focus score today)
  if (today.length > 0) {
    const topToday = today.reduce((max, s) => (s.focusScore || 0) > (max.focusScore || 0) ? s : max, today[0]);
    if (topToday.focusScore > 75) {
      insights.push({
        type: 'success',
        icon: '🎯',
        message: `Most productive workflow today: ${topToday.category} session (${topToday.focusScore} points) with high context stability.`,
      });
    }
  }

  // 5. Total deep work rest warning
  const todayWork = today.reduce((sum, s) => sum + (s.deepWorkTime || 0), 0);
  if (todayWork > 180) {
    insights.push({
      type: 'warning',
      icon: '☕',
      message: "You've done over 3 hours of deep work today. Take a break to recharge!",
    });
  }

  if (insights.length === 0) {
    insights.push({
      type: 'success',
      icon: '✨',
      message: 'Great job! Maintain a stable, Category-consistent work context to hit higher scores.',
    });
  }

  return insights;
}
