import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import { getUserSessions } from "../services/sessionService";
import { getRewards } from "../services/rewardService";
import { updateUserProfile } from "../services/userService";
import {
  BADGES,
  getLevelFromXP,
  getBuilderTitle,
  UNLOCKABLE_REWARDS,
  getXPProgress,
} from "../utils/gamificationEngine";
import {
  HiOutlinePencil,
  HiOutlineCamera,
  HiOutlineLockOpen,
  HiOutlineLockClosed,
} from "react-icons/hi";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [currentLevel, setCurrentLevel] = useState(1);
  const [xpProgress, setXpProgress] = useState({
    progress: 0,
    xpInLevel: 0,
    xpNeeded: 200,
  });
  const [stats, setStats] = useState([
    { label: "Total Sessions", value: 0 },
    { label: "Total XP", value: "0" },
    { label: "Badges Earned", value: 0 },
    { label: "Current Streak", value: "0 days" },
  ]);
  const [earnedBadgeIds, setEarnedBadgeIds] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfileData() {
      if (!user) return;
      try {
        const fetchedSessions = await getUserSessions(user.uid);
        const fetchedRewards = await getRewards(user.uid);

        const xp = fetchedRewards?.xp || 0;
        const badges = fetchedRewards?.badges || [];
        const streak = fetchedRewards?.currentStreak || 0;

        const lvlProgress = getXPProgress(xp);
        setCurrentLevel(lvlProgress.currentLevel);
        setXpProgress(lvlProgress);
        setEarnedBadgeIds(badges);

        setStats([
          { label: "Total Sessions", value: fetchedSessions.length },
          { label: "Total XP", value: xp.toLocaleString() },
          { label: "Badges Earned", value: badges.length },
          { label: "Current Streak", value: `${streak} days` },
        ]);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load profile data");
      } finally {
        setLoading(false);
      }
    }
    loadProfileData();
  }, [user]);

  async function handleSave() {
    if (!name.trim()) return;
    try {
      await updateUserProfile(user.uid, { name });
      toast.success("Profile updated successfully! Refresh to sync.");
      setEditing(false);
    } catch (e) {
      console.error(e);
      toast.error("Failed to update profile name");
    }
  }

  const builderTitle = getBuilderTitle(currentLevel);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your account and track your builder tier progress.
        </p>
      </motion.div>

      {/* Profile Card & Level Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card mb-8 p-6 bg-white border border-slate-100 shadow-sm"
      >
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative group">
            <div className="w-24 h-24 bg-gradient-to-br from-primary-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-md">
              <span className="text-white text-3xl font-bold">
                {(name || "U")[0].toUpperCase()}
              </span>
            </div>
            <button className="absolute inset-0 bg-black/30 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <HiOutlineCamera className="w-6 h-6 text-white" />
            </button>
          </div>

          <div className="flex-1 text-center md:text-left space-y-3 w-full">
            <div>
              {editing ? (
                <div className="flex items-center gap-3 justify-center md:justify-start">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-field max-w-xs text-sm"
                  />
                  <button
                    onClick={handleSave}
                    className="btn-primary py-2 px-4 text-xs font-semibold"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="btn-ghost py-2 px-4 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 justify-center md:justify-start">
                  <h2 className="text-xl font-bold text-slate-900">
                    {name || "User"}
                  </h2>
                  <button
                    onClick={() => setEditing(true)}
                    className="p-1 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <HiOutlinePencil className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
              )}
              <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
            </div>

            {/* Builder title indicator */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              <span className="px-3 py-1 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-lg border border-indigo-100">
                Level {currentLevel}
              </span>
              <span className="px-3 py-1 bg-amber-50 text-amber-700 font-extrabold text-xs rounded-lg border border-amber-100 uppercase tracking-wide">
                Title: {builderTitle}
              </span>
            </div>

            {/* Level progress bar */}
            <div className="w-full max-w-md mx-auto md:mx-0">
              <div className="flex justify-between text-3xs text-slate-400 uppercase font-semibold mb-1">
                <span>XP Progress</span>
                <span>
                  {xpProgress.xpInLevel} / {xpProgress.xpNeeded} XP
                </span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary-500 to-indigo-600 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${xpProgress.progress}%` }}
                  transition={{ duration: 1 }}
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="card text-center py-4 bg-slate-50/50 border border-slate-100"
          >
            <p className="text-2xl font-black text-indigo-600">{stat.value}</p>
            <p className="text-xs text-slate-400 font-semibold uppercase mt-1 tracking-wider text-[10px]">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Badges showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* Achievements list (left side) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card lg:col-span-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider text-xs">
              Achievement Badges
            </h3>
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold self-start sm:self-auto">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-3 py-1 rounded-md transition-all ${activeTab === "all" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-850"}`}
              >
                All ({BADGES.length})
              </button>
              <button
                onClick={() => setActiveTab("unlocked")}
                className={`px-3 py-1 rounded-md transition-all ${activeTab === "unlocked" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-slate-850"}`}
              >
                Unlocked ({earnedBadgeIds.length})
              </button>
              <button
                onClick={() => setActiveTab("locked")}
                className={`px-3 py-1 rounded-md transition-all ${activeTab === "locked" ? "bg-white text-amber-600 shadow-sm" : "text-slate-500 hover:text-slate-850"}`}
              >
                Locked ({BADGES.length - earnedBadgeIds.length})
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BADGES.filter((badge) => {
              const isEarned = earnedBadgeIds.includes(badge.id);
              if (activeTab === "unlocked") return isEarned;
              if (activeTab === "locked") return !isEarned;
              return true;
            }).map((badge) => {
              const isEarned = earnedBadgeIds.includes(badge.id);
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  key={badge.id}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
                    isEarned
                      ? "bg-gradient-to-br from-indigo-50/60 to-purple-50/60 border-indigo-100 shadow-sm"
                      : "bg-slate-50 border-slate-200/60 opacity-60 filter grayscale"
                  }`}
                >
                  <span className="text-2xl">{badge.icon}</span>
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      {badge.name}
                      {!isEarned && (
                        <HiOutlineLockClosed className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {badge.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
            {BADGES.filter((badge) => {
              const isEarned = earnedBadgeIds.includes(badge.id);
              if (activeTab === "unlocked") return isEarned;
              if (activeTab === "locked") return !isEarned;
              return true;
            }).length === 0 && (
              <div className="sm:col-span-2 text-center py-12 text-xs text-slate-400">
                No badges found in this category.
              </div>
            )}
          </div>
        </motion.div>

        {/* Level Rewards unlocked status (right side) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="card lg:col-span-4"
        >
          <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider text-xs">
            Level Milestone Rewards
          </h3>
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {UNLOCKABLE_REWARDS.map((reward) => {
              const isUnlocked = currentLevel >= reward.requiredLevel;
              return (
                <div
                  key={reward.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border transition-all text-xs ${
                    isUnlocked
                      ? "bg-emerald-50/40 border-emerald-100 text-slate-700"
                      : "bg-slate-50 border-slate-100 text-slate-400"
                  }`}
                >
                  <span className="text-lg">{reward.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <p className="font-bold truncate">{reward.name}</p>
                      <span
                        className={`text-3xs font-extrabold px-1.5 py-0.5 rounded uppercase ${
                          isUnlocked
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {reward.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {reward.desc}
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      {isUnlocked ? (
                        <span className="text-3xs text-emerald-600 font-bold flex items-center gap-0.5">
                          <HiOutlineLockOpen className="w-3 h-3" /> Unlocked
                        </span>
                      ) : (
                        <span className="text-3xs text-slate-400 font-semibold flex items-center gap-0.5">
                          <HiOutlineLockClosed className="w-3 h-3" /> Level{" "}
                          {reward.requiredLevel} Required
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
