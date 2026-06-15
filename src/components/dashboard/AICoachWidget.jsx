import { motion } from 'framer-motion';
import { HiOutlineLightBulb } from 'react-icons/hi';

const typeStyles = {
  tip: 'border-l-primary-500 bg-primary-50/50',
  warning: 'border-l-amber-500 bg-amber-50/50',
  success: 'border-l-emerald-500 bg-emerald-50/50',
  info: 'border-l-slate-400 bg-slate-50/50',
};

export default function AICoachWidget({ insights = [] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="card"
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-accent-400 rounded-lg flex items-center justify-center">
          <HiOutlineLightBulb className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-700">AI Coach</h3>
          <p className="text-xs text-slate-400">Personalized insights</p>
        </div>
      </div>
      <div className="space-y-2.5 max-h-64 overflow-y-auto">
        {insights.map((insight, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 * i }}
            className={`flex items-start gap-2.5 p-3 rounded-lg border-l-3 ${typeStyles[insight.type] || typeStyles.info}`}
          >
            <span className="text-lg flex-shrink-0">{insight.icon}</span>
            <p className="text-sm text-slate-700 leading-relaxed">{insight.message}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
