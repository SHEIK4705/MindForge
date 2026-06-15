import { motion } from 'framer-motion';
import { IoTrophyOutline, IoCheckmarkCircle, IoEllipseOutline } from 'react-icons/io5';

export default function DailyChallengesCard({ challenges = [] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.28 }}
      className="card flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-500">Daily Challenges</h3>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Earn bonus XP every day</p>
          </div>
          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
            <IoTrophyOutline className="w-6 h-6 text-indigo-500" />
          </div>
        </div>

        <div className="space-y-2.5">
          {challenges.map((ch) => (
            <div key={ch.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50/50 border border-slate-100 hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-2">
                {ch.completed ? (
                  <IoCheckmarkCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 animate-scale-in" />
                ) : (
                  <IoEllipseOutline className="w-5 h-5 text-slate-300 flex-shrink-0" />
                )}
                <div>
                  <p className={`text-xs font-bold ${ch.completed ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                    {ch.name}
                  </p>
                  <p className="text-[9px] text-slate-400">{ch.desc}</p>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                  +{ch.xpReward} XP
                </span>
                <p className="text-[9px] text-slate-400 mt-0.5 font-mono">
                  {Math.min(ch.target, ch.current)}/{ch.target}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
