import { motion } from 'framer-motion';
import { HiOutlineClock } from 'react-icons/hi';

export default function DeepWorkCard({ minutes = 0, dailyGoalHours = 4 }) {
  const goalMinutes = dailyGoalHours * 60;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="card"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-500 mb-1">Deep Work Time</h3>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-slate-800">{hours}h</span>
            <span className="text-xl font-semibold text-slate-500">{mins}m</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Today's focused sessions</p>
        </div>
        <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center">
          <HiOutlineClock className="w-6 h-6 text-primary-500" />
        </div>
      </div>
      {/* Mini progress bar */}
      <div className="mt-4">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>Progress</span>
          <span>{Math.min(100, Math.round((minutes / goalMinutes) * 100))}% of {dailyGoalHours}h goal</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, (minutes / goalMinutes) * 100)}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>
      </div>
    </motion.div>
  );
}
