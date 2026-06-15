import { motion } from 'framer-motion';
import { HiOutlineHeart, HiOutlineShieldCheck, HiOutlineExclamationCircle } from 'react-icons/hi';

const config = {
  Excellent: {
    icon: HiOutlineShieldCheck,
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
    label: 'Excellent',
    message: "Fantastic focus stability and habits! You're performing at your peak.",
  },
  Good: {
    icon: HiOutlineShieldCheck,
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    border: 'border-blue-100',
    label: 'Good',
    message: "You're keeping a stable work environment. Keep maintaining these focus habits.",
  },
  Fair: {
    icon: HiOutlineExclamationCircle,
    color: 'text-amber-500',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
    label: 'Fair',
    message: "Focus health is moderate. Try reducing category transitions and idle periods.",
  },
  'Attention Needed': {
    icon: HiOutlineHeart,
    color: 'text-red-500',
    bg: 'bg-red-50',
    border: 'border-red-100',
    label: 'Needs Attention',
    message: "High distraction transitions and idle times detected. Try planning shorter, isolated deep work blocks.",
  },
};

export default function BurnoutRiskCard({ level = 'Good', message }) {
  // Map legacy risks if they come from Firestore
  let healthLevel = level;
  if (level === 'Low') healthLevel = 'Good';
  else if (level === 'Medium') healthLevel = 'Fair';
  else if (level === 'High') healthLevel = 'Attention Needed';

  const cfg = config[healthLevel] || config.Good;
  const Icon = cfg.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className={`card border ${cfg.border}`}
    >
      <div className="flex items-start justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-500">Focus Health</h3>
        <div className={`w-10 h-10 ${cfg.bg} rounded-xl flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${cfg.color}`} />
        </div>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className={`text-lg font-bold ${cfg.color}`}>{cfg.label}</span>
        {healthLevel === 'Attention Needed' && (
          <motion.span
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="w-2.5 h-2.5 bg-red-500 rounded-full"
          />
        )}
      </div>
      <p className="text-xs text-slate-500">{message || cfg.message}</p>
    </motion.div>
  );
}
