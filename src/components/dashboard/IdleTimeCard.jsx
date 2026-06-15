import { motion } from 'framer-motion';
import { HiOutlineMoon } from 'react-icons/hi';

export default function IdleTimeCard({ idleMinutes = 0, deepWorkMinutes = 0 }) {
  const hours = Math.floor(idleMinutes / 60);
  const mins = idleMinutes % 60;

  const totalMinutes = deepWorkMinutes + idleMinutes;
  const activeRate = totalMinutes > 0 ? Math.round((deepWorkMinutes / totalMinutes) * 100) : 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="card"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-500 mb-1">Idle Time</h3>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-slate-800">{hours}h</span>
            <span className="text-xl font-semibold text-slate-500">{mins}m</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Today's inactive focus periods</p>
        </div>
        <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
          <HiOutlineMoon className="w-6 h-6 text-amber-500" />
        </div>
      </div>
      
      {/* Active vs Idle Rate bar */}
      <div className="mt-4">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>Active Rate</span>
          <span>{activeRate}% focused</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-amber-400 to-amber-600 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${activeRate}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>
      </div>
    </motion.div>
  );
}
