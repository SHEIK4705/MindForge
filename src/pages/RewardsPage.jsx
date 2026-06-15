import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { getRewards } from '../services/rewardService';
import { BADGES, getXPProgress, UNLOCKABLE_REWARDS } from '../utils/gamificationEngine';
import { HiOutlineLightningBolt, HiOutlineFire, HiOutlineLockClosed } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function RewardsPage() {
  const { user } = useAuth();
  const [rewards, setRewards] = useState({
    xp: 0,
    level: 1,
    badges: [],
    currentStreak: 0,
    longestStreak: 0,
    weeklyStreak: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRewards() {
      if (!user) return;
      try {
        const fetchedRewards = await getRewards(user.uid);
        if (fetchedRewards) {
          setRewards(fetchedRewards);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load database rewards');
      } finally {
        setLoading(false);
      }
    }
    loadRewards();
  }, [user]);

  const progress = getXPProgress(rewards.xp || 0);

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
        <h1 className="text-2xl font-bold text-slate-900">Rewards & Gamification</h1>
        <p className="text-sm text-slate-500 mt-1">Your achievements, badges, and unlockable rewards.</p>
      </motion.div>

      {/* XP & Level Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card bg-gradient-to-r from-primary-600 to-accent-600 text-white border-0 mb-8"
      >
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="w-24 h-24 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <span className="text-4xl font-bold">{progress.currentLevel}</span>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-xl font-bold mb-1">Level {progress.currentLevel}</h2>
            <p className="text-primary-100 text-sm mb-3">
              {progress.xpInLevel} / {progress.xpNeeded} XP to Level {progress.currentLevel + 1}
            </p>
            <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-yellow-300 to-yellow-400 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress.progress}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </div>
          </div>
          <div className="text-center">
            <div className="flex items-center gap-2 mb-1">
              <HiOutlineLightningBolt className="w-5 h-5 text-yellow-300" />
              <span className="text-2xl font-bold">{(rewards.xp || 0).toLocaleString()}</span>
            </div>
            <p className="text-sm text-primary-100">Total XP</p>
          </div>
        </div>
      </motion.div>

      {/* Streak section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card mb-8"
      >
        <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <HiOutlineFire className="w-5 h-5 text-orange-500" /> Streak Tracker
        </h3>
        <div className="grid grid-cols-3 gap-6 text-center">
          {[
            { label: 'Current', value: rewards.currentStreak || 0, suffix: 'days', emoji: '🔥' },
            { label: 'Longest', value: rewards.longestStreak || 0, suffix: 'days', emoji: '🏅' },
            { label: 'Weekly', value: rewards.weeklyStreak || 0, suffix: 'weeks', emoji: '📅' },
          ].map((s) => (
            <div key={s.label}>
              <span className="text-2xl mb-1 block">{s.emoji}</span>
              <p className="text-2xl font-bold text-slate-800">{s.value}</p>
              <p className="text-xs text-slate-500">{s.suffix}</p>
              <p className="text-xs font-medium text-slate-400 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Badges */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card mb-8"
      >
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Badges</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {BADGES.map((badge) => {
            const earned = (rewards.badges || []).includes(badge.id);
            return (
              <motion.div
                key={badge.id}
                whileHover={{ scale: 1.05 }}
                className={`p-4 rounded-xl text-center border-2 transition-all ${
                  earned
                    ? 'border-primary-200 bg-primary-50/50'
                    : 'border-slate-100 bg-slate-50/50 opacity-50'
                }`}
              >
                <span className="text-3xl block mb-2">{badge.icon}</span>
                <p className={`text-sm font-semibold ${earned ? 'text-slate-800' : 'text-slate-400'}`}>
                  {badge.name}
                </p>
                <p className="text-xs text-slate-400 mt-1">{badge.description}</p>
                {earned && (
                  <span className="inline-block mt-2 px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                    Earned ✓
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Unlockable Rewards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card"
      >
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Unlockable Rewards</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {UNLOCKABLE_REWARDS.map((reward) => {
            const unlocked = progress.currentLevel >= reward.requiredLevel;
            return (
              <div
                key={reward.id}
                className={`flex items-center gap-4 p-4 rounded-xl border ${
                  unlocked ? 'border-primary-200 bg-primary-50/30' : 'border-slate-100 bg-slate-50/50'
                }`}
              >
                <span className="text-2xl">{reward.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${unlocked ? 'text-slate-800' : 'text-slate-400'}`}>
                    {reward.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {unlocked ? 'Unlocked!' : `Requires Level ${reward.requiredLevel}`}
                  </p>
                </div>
                {!unlocked && <HiOutlineLockClosed className="w-5 h-5 text-slate-300 flex-shrink-0" />}
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
