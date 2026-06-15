import { motion } from "framer-motion";
import { HiOutlineSwitchHorizontal } from "react-icons/hi";
import { getDistractionLevel } from "../../utils/scoringEngine";

export default function DistractionCard({
  tabSwitches = 0,
  productiveContextSwitches = 0,
  distractingContextSwitches = 0,
  contextStabilityScore = 100,
}) {
  const level = getDistractionLevel(contextStabilityScore);
  const color =
    level === "Low"
      ? "text-emerald-500"
      : level === "Medium"
        ? "text-amber-500"
        : "text-red-500";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="card flex flex-col justify-between"
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-500 mb-1">
            Context Stability
          </h3>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-indigo-600">
              {contextStabilityScore}%
            </span>
          </div>
        </div>
        <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
          <HiOutlineSwitchHorizontal className="w-5 h-5 text-indigo-500" />
        </div>
      </div>

      <div className="mt-4 gap-1 border-t space-y-2 border-slate-100 pt-1 text-[8px]">
        <div className="text-start flex  items-center justify-between">
          <p className="text-slate-400 text-xs font-semibold uppercase">
            Productive
          </p>
          <p className="text-emerald-600 font-bold text-sm">
            {productiveContextSwitches}
          </p>
        </div>
        <div className="text-start flex items-center justify-between border-x border-slate-100">
          <p className="text-slate-400 text-xs font-semibold uppercase">
            Distracting
          </p>
          <p className="text-amber-600 font-bold text-sm">
            {distractingContextSwitches}
          </p>
        </div>
        <div className="text-start flex items-center justify-between">
          <p className="text-slate-400 text-xs font-semibold uppercase font-mono">
             Tabs
          </p>
          <p className="text-slate-600 font-bold text-sm">{tabSwitches}</p>
        </div>
      </div>
    </motion.div>
  );
}
