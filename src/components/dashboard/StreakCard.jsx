import { motion } from 'framer-motion';
import { HiOutlineFire } from 'react-icons/hi';

export default function StreakCard({ currentStreak = 0, longestStreak = 0, weeklyStreak = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
      className="card"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-500">Streaks</h3>
        <motion.div
          animate={currentStreak > 0 ? { scale: [1, 1.15, 1] } : {}}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center"
        >
          <HiOutlineFire className={`w-6 h-6 ${currentStreak > 0 ? 'text-orange-500' : 'text-slate-300'}`} />
        </motion.div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600">Current Streak</span>
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-bold text-orange-500">{currentStreak}</span>
            <span className="text-xs text-slate-400">days</span>
            {currentStreak >= 3 && <span className="text-sm">🔥</span>}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600">Longest Streak</span>
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-semibold text-slate-700">{longestStreak}</span>
            <span className="text-xs text-slate-400">days</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600">Weekly Streak</span>
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-semibold text-slate-700">{weeklyStreak}</span>
            <span className="text-xs text-slate-400">weeks</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
