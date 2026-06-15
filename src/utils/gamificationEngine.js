/**
 * Gamification Engine
 * Handles XP, progressive levels, builder titles, badges, daily challenges, and rewards
 */

// XP required to reach each level (progressive scaling)
// Level 1: 0 XP
// Level 2: 200 XP
// Level 3: 200 + 300 = 500 XP
// Level 4: 500 + 400 = 900 XP
// Level 5: 900 + 500 = 1400 XP
// Level 6: 1400 + 550 = 1950 XP
// Level 7: 1950 + 600 = 2550 XP, and +50 increment per level thereafter
export function xpForLevel(level) {
  if (level <= 1) return 0;
  let total = 0;
  for (let i = 2; i <= level; i++) {
    if (i === 2) total += 200;
    else if (i === 3) total += 300;
    else if (i === 4) total += 400;
    else {
      total += 500 + (i - 5) * 50;
    }
  }
  return total;
}

export function getLevelFromXP(xp) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) {
    level++;
  }
  return level;
}

export function getXPProgress(xp) {
  const currentLevel = getLevelFromXP(xp);
  const currentLevelXP = xpForLevel(currentLevel);
  const nextLevelXP = xpForLevel(currentLevel + 1);
  const progress = ((xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100;
  return {
    currentLevel,
    currentXP: xp,
    xpInLevel: xp - currentLevelXP,
    xpNeeded: nextLevelXP - currentLevelXP,
    progress: Math.min(100, Math.max(0, progress)),
  };
}

// Get Builder Title based on level
export function getBuilderTitle(level) {
  if (level >= 50) return "MindForge Master 👑";
  if (level >= 40) return "Visionary 🔮";
  if (level >= 30) return "Innovator 🚀";
  if (level >= 20) return "Architect 📐";
  if (level >= 10) return "Creator 🎨";
  if (level >= 5) return "Builder 🔨";
  return "Explorer 🏕️";
}

// XP rewards
export const XP_REWARDS = {
  FOCUS_SESSION_25: 50,
  CHALLENGE_COMPLETE: 100,
  DAILY_LOGIN: 10,
  STREAK_BONUS: 25,
};

// Custom Badge definitions
export const BADGES = [
  {
    id: 'first_focus',
    name: 'First Focus Session',
    description: 'Complete your first focus session',
    icon: '🌱',
    condition: (stats) => (stats.totalSessions || 0) >= 1,
  },
  {
    id: 'deep_work_master',
    name: 'Deep Work Master',
    description: 'Accumulate 10 hours of deep work',
    icon: '🧠',
    condition: (stats) => (stats.totalDeepWorkMinutes || 0) >= 600,
  },
  {
    id: 'knowledge_architect',
    name: 'Knowledge Architect',
    description: 'Save 10 resources or decisions in Project Brain',
    icon: '📐',
    condition: (stats) => (stats.totalBrainDocs || 0) >= 10,
  },
  {
    id: 'documentation_master',
    name: 'Documentation Master',
    description: 'Document 5 decisions in Project Brain',
    icon: '📝',
    condition: (stats) => (stats.totalDecisions || 0) >= 5,
  },
  {
    id: 'resource_collector',
    name: 'Resource Collector',
    description: 'Save 10 resources or bookmarks in Project Brain',
    icon: '📁',
    condition: (stats) => (stats.totalResources || 0) >= 10,
  },
  {
    id: 'research_ninja',
    name: 'Research Ninja',
    description: 'Spend 2 hours in Research category focus sessions',
    icon: '🥷',
    condition: (stats) => (stats.researchMinutes || 0) >= 120,
  },
  {
    id: 'workflow_wizard',
    name: 'Workflow Wizard',
    description: 'Accumulate 5 sessions with context stability above 90%',
    icon: '🧙‍♂️',
    condition: (stats) => (stats.highStabilitySessions || 0) >= 5,
  },
  {
    id: 'project_historian',
    name: 'Project Historian',
    description: 'Document 15 items in Project Brain',
    icon: '📚',
    condition: (stats) => (stats.totalBrainDocs || 0) >= 15,
  },
  {
    id: 'consistency_champion',
    name: 'Consistency Champion',
    description: 'Maintain focus streak >= 7 days',
    icon: '🏆',
    condition: (stats) => (stats.longestStreak || 0) >= 7,
  },
  {
    id: 'focus_guardian',
    name: 'Focus Guardian',
    description: 'Complete a focus session with 0 distracting switches',
    icon: '🛡️',
    condition: (stats) => (stats.perfectSessions || 0) >= 1,
  },
];

export function checkBadges(stats, currentBadges = []) {
  const newBadges = [];
  BADGES.forEach((badge) => {
    if (!currentBadges.includes(badge.id) && badge.condition(stats)) {
      newBadges.push(badge.id);
    }
  });
  return newBadges;
}

export function calculateStreak(lastActiveDate, currentStreak) {
  if (!lastActiveDate) return { currentStreak: 1, isNewDay: true };
  const last = lastActiveDate.toDate ? lastActiveDate.toDate() : new Date(lastActiveDate);
  const now = new Date();
  const lastDay = new Date(last.getFullYear(), last.getMonth(), last.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today - lastDay) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return { currentStreak, isNewDay: false };
  if (diffDays === 1) return { currentStreak: currentStreak + 1, isNewDay: true };
  return { currentStreak: 1, isNewDay: true };
}

// Unlockable rewards (including AI and Team rewards)
export const UNLOCKABLE_REWARDS = [
  { id: 'focus_theme_ocean', name: 'Ocean Focus Theme', requiredLevel: 3, icon: '🌊', type: 'theme', desc: 'Sleek ocean blue color theme' },
  { id: 'focus_theme_forest', name: 'Forest Focus Theme', requiredLevel: 5, icon: '🌲', type: 'theme', desc: 'Calming dark forest green theme' },
  { id: 'focus_music_lofi', name: 'Lo-Fi Focus Music', requiredLevel: 4, icon: '🎵', type: 'music', desc: 'Chill beats for coding and writing' },
  { id: 'focus_music_nature', name: 'Nature Sounds', requiredLevel: 6, icon: '🍃', type: 'music', desc: 'Background birds and rain soundtrack' },
  { id: 'advanced_analytics', name: 'Advanced Analytics', requiredLevel: 7, icon: '📊', type: 'feature', desc: 'Granular weekly category trends' },
  { id: 'website_blocker', name: 'Website Blocker', requiredLevel: 8, icon: '🚫', type: 'feature', desc: 'Custom domain blockers lists' },
  { id: 'productivity_insights', name: 'Deep Productivity Insights', requiredLevel: 10, icon: '🔮', type: 'feature', desc: 'Weekly category stability charts' },

  // AI Rewards (Unlocked after Level 20)
  { id: 'ai_project_summary', name: 'AI Project Summary', requiredLevel: 21, icon: '🧠', type: 'AI Reward', desc: 'Generates text summary of project goals and bookmarks' },
  { id: 'ai_timeline_summary', name: 'AI Timeline Summary', requiredLevel: 23, icon: '📅', type: 'AI Reward', desc: 'Synthesizes chronological timeline events' },
  { id: 'ai_decision_suggestions', name: 'AI Decision Suggestions', requiredLevel: 25, icon: '💡', type: 'AI Reward', desc: 'Suggests alternative design patterns for stack' },
  { id: 'ai_resource_recs', name: 'AI Resource Recommendations', requiredLevel: 27, icon: '🔗', type: 'AI Reward', desc: 'Recommends matching documentation links' },
  { id: 'ai_weekly_review', name: 'AI Weekly Progress Review', requiredLevel: 30, icon: '📈', type: 'AI Reward', desc: 'Weekly summary review of focus stability scores' },

  // Team Rewards (Unlocked for high levels)
  { id: 'team_streak', name: 'Team Streak Shield', requiredLevel: 12, icon: '🛡️', type: 'Team Reward', desc: 'Protects team streak from breaks' },
  { id: 'team_collab_badge', name: 'Co-Op Synergy Badge', requiredLevel: 15, icon: '🤝', type: 'Team Reward', desc: 'Unlocked after joint focus session' },
  { id: 'team_completion_trophy', name: 'Team Project Trophy', requiredLevel: 18, icon: '🏆', type: 'Team Reward', desc: 'Awarded on group goal milestones' }
];
