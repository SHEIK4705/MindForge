import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { getUserSessions } from '../services/sessionService';
import { calculateFocusScore, calculateProductivityScore, calculateFocusHealth } from '../utils/scoringEngine';
import { mockTopSites } from '../utils/mockData';
import toast from 'react-hot-toast';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-lg shadow-lg border border-slate-100 px-4 py-3">
      <p className="text-sm font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-xs" style={{ color: entry.color }}>
          {entry.name}: <span className="font-semibold">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [topSites, setTopSites] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        const fetchedSessions = await getUserSessions(user.uid);
        setSessions([...fetchedSessions].reverse());
      } catch (err) {
        console.error(err);
        toast.error(err.message || 'Failed to load database analytics');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  // Load custom user classifications settings
  useEffect(() => {
    if (user?.settings) {
      setSettings(user.settings);
    } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['settings'], (result) => {
        if (result.settings) {
          setSettings(result.settings);
        }
      });
    }
  }, [user]);

  const getDomainType = (domain) => {
    const d = domain.toLowerCase();
    
    if (settings) {
      const prodList = (settings.productiveSites || '').split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean);
      const distractingList = (settings.distractingSites || '').split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean);
      
      if (prodList.some(site => d === site || d.endsWith('.' + site))) return 'productive';
      if (distractingList.some(site => d === site || d.endsWith('.' + site))) return 'distraction';
    }

    // Default fallback rules
    const isProductive = 
      d.includes('github') || 
      d.includes('stackoverflow') || 
      d.includes('mdn') || 
      d.includes('google') || 
      d.includes('docs') || 
      d.includes('chatgpt') || 
      d.includes('npm') ||
      d.includes('vercel') ||
      d.includes('firebase');
      
    const isDistracting = 
      d.includes('youtube') || 
      d.includes('facebook') || 
      d.includes('instagram') || 
      d.includes('twitter') || 
      d.includes('x.com') || 
      d.includes('reddit');

    if (isProductive) return 'productive';
    if (isDistracting) return 'distraction';
    return 'neutral';
  };

  // Load extension's top sites if available
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['syncedData'], (result) => {
        if (result.syncedData?.topSites?.length) {
          const mapped = result.syncedData.topSites.map((s) => {
            return {
              name: s.domain,
              time: s.time,
              category: getDomainType(s.domain)
            };
          });
          setTopSites(mapped);
        }
      });
    }
  }, [settings]);

  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return {
        avgFocus: 0,
        avgProd: 0,
        focusHealthScore: 0,
        totalSessions: 0,
        dailyData: [],
        weeklyData: [],
        focusTrend: [],
        deepWorkDist: [{ name: 'No Work Tracked Yet', value: 100 }],
      };
    }

    const avgFocus = Math.round(sessions.reduce((a, s) => a + (s.focusScore || calculateFocusScore(s)), 0) / sessions.length);
    const avgProd = Math.round(sessions.reduce((a, s) => a + (s.productivityScore || calculateProductivityScore(s)), 0) / sessions.length);
    const health = calculateFocusHealth(sessions);
    const focusHealthScore = health.score;
    const totalSessions = sessions.length;

    // Computed Daily trend (last 7 sessions)
    const dailyData = sessions.slice(-7).map(s => {
      const d = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date(s.createdAt);
      return {
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        focusScore: s.focusScore || calculateFocusScore(s),
        productivity: s.productivityScore || 75,
      };
    });

    // Computed Weekly Overview (last 4 weeks)
    const weeklyData = [];
    for (let w = 3; w >= 0; w--) {
      const weekSessions = sessions.filter((s) => {
        const d = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date(s.createdAt);
        const now = new Date();
        const diff = Math.floor((now - d) / (1000 * 60 * 60 * 24));
        return diff >= w * 7 && diff < (w + 1) * 7;
      });
      const avgScore = weekSessions.length
        ? Math.round(weekSessions.reduce((a, s) => a + (s.focusScore || calculateFocusScore(s)), 0) / weekSessions.length)
        : 0;
      const avgProd = weekSessions.length
        ? Math.round(weekSessions.reduce((a, s) => a + (s.productivityScore || calculateProductivityScore(s)), 0) / weekSessions.length)
        : 0;
      weeklyData.push({
        week: `Week ${4 - w}`,
        focusScore: avgScore,
        productivity: avgProd,
      });
    }

    // Computed Focus trend (last 7 sessions)
    const focusTrend = sessions.slice(-7).map(s => {
      const d = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date(s.createdAt);
      return {
        day: d.toLocaleDateString('en-US', { weekday: 'short' }),
        score: s.focusScore || calculateFocusScore(s),
      };
    });

    // Compute dynamic deep work hourly distribution
    const hourBuckets = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    sessions.forEach((s) => {
      const d = s.createdAt?.seconds ? new Date(s.createdAt.seconds * 1000) : new Date(s.createdAt);
      const hour = d.getHours();
      if (hour >= 6 && hour < 12) hourBuckets.morning += s.deepWorkTime || 0;
      else if (hour >= 12 && hour < 18) hourBuckets.afternoon += s.deepWorkTime || 0;
      else if (hour >= 18 && hour < 24) hourBuckets.evening += s.deepWorkTime || 0;
      else hourBuckets.night += s.deepWorkTime || 0;
    });

    const totalDW = (hourBuckets.morning + hourBuckets.afternoon + hourBuckets.evening + hourBuckets.night) || 1;
    const deepWorkDist = [
      { name: 'Morning (6-12)', value: Math.round((hourBuckets.morning / totalDW) * 100) },
      { name: 'Afternoon (12-18)', value: Math.round((hourBuckets.afternoon / totalDW) * 100) },
      { name: 'Evening (18-24)', value: Math.round((hourBuckets.evening / totalDW) * 100) },
      { name: 'Night (0-6)', value: Math.round((hourBuckets.night / totalDW) * 100) },
    ].filter(item => item.value > 0);

    if (deepWorkDist.length === 0) {
      deepWorkDist.push({ name: 'No Work Logged', value: 100 });
    }

    return {
      avgFocus,
      avgProd,
      focusHealthScore,
      totalSessions,
      dailyData,
      weeklyData,
      focusTrend,
      deepWorkDist,
    };
  }, [sessions]);

  // Aggregate dynamic top sites from user's Firebase sessions if local extension is not connected
  const topSitesList = useMemo(() => {
    if (topSites && topSites.length > 0) {
      return topSites;
    }

    const aggregatedDomainTimes = {};
    sessions.forEach((s) => {
      if (s.domainTimes) {
        Object.entries(s.domainTimes).forEach(([domain, duration]) => {
          aggregatedDomainTimes[domain] = (aggregatedDomainTimes[domain] || 0) + duration;
        });
      }
    });

    const list = Object.entries(aggregatedDomainTimes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([domain, duration]) => {
        return {
          name: domain,
          time: Math.round(duration),
          category: getDomainType(domain),
        };
      });

    return list.length > 0 ? list : mockTopSites;
  }, [sessions, topSites, settings]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">Deep dive into your productivity metrics.</p>
      </motion.div>

      {/* Prominent warning banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mb-6 px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-center text-xs text-indigo-700 font-semibold"
      >
        ℹ️ Analytics are generated from tracked browser activity only.
      </motion.div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Avg Focus Score', value: stats.avgFocus, suffix: '/100', color: 'text-primary-600' },
          { label: 'Avg Productivity', value: stats.avgProd, suffix: '%', color: 'text-emerald-600' },
          { label: 'Focus Health', value: stats.focusHealthScore, suffix: '%', color: 'text-indigo-600' },
          { label: 'Total Sessions', value: stats.totalSessions, suffix: '', color: 'text-amber-600' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="card"
          >
            <p className="text-xs font-semibold text-slate-500 mb-1">{stat.label}</p>
            <p className={`text-2xl font-bold ${stat.color}`}>
              {stat.value}<span className="text-lg text-slate-400">{stat.suffix}</span>
            </p>
          </motion.div>
        ))}
      </div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Daily Productivity */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card">
          <h3 className="text-sm font-semibold text-slate-500 mb-4">Daily Productivity (7 days)</h3>
          <div className="h-64 w-full relative min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="focusScore" name="Focus" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 4, fill: '#3b82f6', stroke: '#fff', strokeWidth: 2 }} />
                <Line type="monotone" dataKey="productivity" name="Productivity" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Weekly Productivity */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="card">
          <h3 className="text-sm font-semibold text-slate-500 mb-4">Weekly Overview (4 weeks)</h3>
          <div className="h-64 w-full relative min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="focusScore" name="Focus Score" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="productivity" name="Productivity" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Focus Score Trend */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card">
          <h3 className="text-sm font-semibold text-slate-500 mb-4">Focus Score Trend</h3>
          <div className="h-64 w-full relative min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.focusTrend}>
                <defs>
                  <linearGradient id="focusGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="score" name="Focus Score" stroke="#6366f1" strokeWidth={2.5} fill="url(#focusGrad)" dot={{ r: 4, fill: '#6366f1', stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Deep Work Distribution */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card">
          <h3 className="text-sm font-semibold text-slate-500 mb-4">Deep Work Distribution</h3>
          <div className="h-64 w-full relative min-w-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.deepWorkDist} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {stats.deepWorkDist.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Top Sites */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="card">
        <h3 className="text-sm font-semibold text-slate-500 mb-4">Top Sites by Time Spent</h3>
        <div className="space-y-3">
          {topSitesList.map((site) => (
            <div key={site.name} className="flex items-center gap-4">
              <span className="text-sm text-slate-700 w-40 truncate font-medium">{site.name}</span>
              <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${site.category === 'productive' ? 'bg-primary-500' : 'bg-red-400'}`}
                  style={{ width: `${Math.min(100, (site.time / 60) * 100)}%` }}
                />
              </div>
              <span className="text-sm text-slate-500 w-16 text-right">{site.time}m</span>
              <span className={`badge text-xs capitalize ${site.category === 'productive' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {site.category}
              </span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Bottom limitation warning */}
      <div className="mt-8 text-center text-xs text-slate-400">
        Analytics are generated from tracked browser activity only.
      </div>
    </div>
  );
}
