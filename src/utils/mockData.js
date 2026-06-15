/**
 * Mock data for development and demo purposes
 * Simulates realistic productivity data before Firebase is connected
 */

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(9 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60));
  return d;
}

export const mockSessions = Array.from({ length: 14 }, (_, i) => ({
  id: `session-${i}`,
  uid: 'demo-user',
  focusScore: Math.floor(55 + Math.random() * 40),
  deepWorkTime: Math.floor(20 + Math.random() * 120),
  tabSwitches: Math.floor(2 + Math.random() * 25),
  idleTime: Math.floor(5 + Math.random() * 40),
  productivityScore: Math.floor(50 + Math.random() * 45),
  createdAt: daysAgo(13 - i),
}));

export const mockRewards = {
  uid: 'demo-user',
  xp: 1450,
  level: 5,
  badges: ['focus_beginner', 'deep_work_master', 'streak_7'],
  currentStreak: 8,
  longestStreak: 12,
  weeklyStreak: 2,
  lastActiveDate: new Date(),
};

export const mockUser = {
  uid: 'demo-user',
  name: 'Mohamed Hasan',
  email: 'demo@mindforgeai.com',
  photoURL: '',
  createdAt: daysAgo(45),
};

export function getDailyData() {
  return mockSessions.slice(-7).map((s) => {
    const d = s.createdAt instanceof Date ? s.createdAt : new Date(s.createdAt);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      focusScore: s.focusScore,
      productivity: s.productivityScore,
      deepWork: s.deepWorkTime,
      distractions: s.tabSwitches,
    };
  });
}

export function getWeeklyData() {
  const weeks = [];
  for (let w = 3; w >= 0; w--) {
    const weekSessions = mockSessions.filter((s) => {
      const d = s.createdAt instanceof Date ? s.createdAt : new Date(s.createdAt);
      const now = new Date();
      const diff = Math.floor((now - d) / (1000 * 60 * 60 * 24));
      return diff >= w * 7 && diff < (w + 1) * 7;
    });
    const avgScore = weekSessions.length
      ? Math.round(weekSessions.reduce((a, s) => a + s.focusScore, 0) / weekSessions.length)
      : 0;
    const avgProd = weekSessions.length
      ? Math.round(weekSessions.reduce((a, s) => a + s.productivityScore, 0) / weekSessions.length)
      : 0;
    weeks.push({
      week: `Week ${4 - w}`,
      focusScore: avgScore,
      productivity: avgProd,
      deepWork: weekSessions.reduce((a, s) => a + s.deepWorkTime, 0),
    });
  }
  return weeks;
}

export const mockTopSites = [
  { name: 'stackoverflow.com', time: 45, category: 'productive' },
  { name: 'github.com', time: 62, category: 'productive' },
  { name: 'youtube.com', time: 28, category: 'distraction' },
  { name: 'twitter.com', time: 15, category: 'distraction' },
  { name: 'docs.google.com', time: 38, category: 'productive' },
  { name: 'reddit.com', time: 12, category: 'distraction' },
];
