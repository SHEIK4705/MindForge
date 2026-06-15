import { motion } from 'framer-motion';
import { HiOutlineLightningBolt } from 'react-icons/hi';
import { getXPProgress, getBuilderTitle } from '../../utils/gamificationEngine';

export default function XPCard({ xp = 0 }) {
  const progress = getXPProgress(xp);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="card bg-gradient-to-br from-primary-600 to-accent-600 text-white border-0"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-sm font-medium text-primary-100">Experience Points</h3>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-3xl font-bold">{xp.toLocaleString()}</span>
            <span className="text-sm text-primary-200">XP</span>
          </div>
        </div>
        <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center backdrop-blur-sm">
          <HiOutlineLightningBolt className="w-6 h-6 text-yellow-300" />
        </div>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
          <span className="text-lg font-bold">{progress.currentLevel}</span>
        </div>
        <div className="flex-1">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-primary-100 flex items-center gap-1.5 font-bold">
              Level {progress.currentLevel}
              
            </span>
            <span className="text-primary-200">{progress.xpInLevel}/{progress.xpNeeded} XP</span>
          </div>
          
          <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-yellow-300 to-yellow-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress.progress}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>
          <span className="text-[12px] bg-white/20 px-1.5 py-0.5 rounded font-black uppercase text-yellow-200">
                {getBuilderTitle(progress.currentLevel)}
              </span>
    </motion.div>
  );
}
