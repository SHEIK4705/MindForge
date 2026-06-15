import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { HiOutlineBell, HiOutlineClock, HiOutlineShieldCheck, HiOutlineDownload, HiOutlineSparkles, HiOutlineBookOpen } from 'react-icons/hi';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile } from '../services/userService';

const defaultProd = "github.com\nchatgpt.com\nchat.openai.com\nclaude.ai\ngemini.google.com\nstackoverflow.com\ndeveloper.mozilla.org\nfirebase.google.com\nreact.dev\nw3schools.com\nleetcode.com\nhackerrank.com\ngeeksforgeeks.org\nnpmjs.com\ngitlab.com\nnotion.so\nfigma.com";
const defaultNeutral = "google.com\nbing.com\nduckduckgo.com\nwikipedia.org";
const defaultDistracting = "youtube.com\ninstagram.com\nfacebook.com\ntwitter.com\nx.com\nreddit.com\nnetflix.com\ntwitch.tv\ntiktok.com";

export default function SettingsPage() {
  const { user } = useAuth();
  const [focusDuration, setFocusDuration] = useState(25);
  const [notifications, setNotifications] = useState({
    burnoutAlerts: true,
    dailyReport: true,
    streakReminder: true,
    weeklyInsights: false,
  });

  const [productiveSites, setProductiveSites] = useState(defaultProd);
  const [neutralSites, setNeutralSites] = useState(defaultNeutral);
  const [distractingSites, setDistractingSites] = useState(defaultDistracting);

  // New Workspace Customization and Daily Focus Goal Settings
  const [devWorkspace, setDevWorkspace] = useState("github.com, chatgpt.com, firebase.google.com");
  const [researchWorkspace, setResearchWorkspace] = useState("wikipedia.org, google.com, scholar.google.com");
  const [dailyGoalHours, setDailyGoalHours] = useState(4);

  // Load settings on mount
  useEffect(() => {
    if (user?.settings) {
      const s = user.settings;
      if (s.focusDuration !== undefined) setFocusDuration(s.focusDuration);
      if (s.notifications !== undefined) setNotifications(s.notifications);
      if (s.productiveSites !== undefined) setProductiveSites(s.productiveSites);
      if (s.neutralSites !== undefined) setNeutralSites(s.neutralSites);
      if (s.distractingSites !== undefined) setDistractingSites(s.distractingSites);
      if (s.devWorkspace !== undefined) setDevWorkspace(s.devWorkspace);
      if (s.researchWorkspace !== undefined) setResearchWorkspace(s.researchWorkspace);
      if (s.dailyGoalHours !== undefined) setDailyGoalHours(s.dailyGoalHours);
    } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['settings'], (result) => {
        if (result.settings) {
          const s = result.settings;
          if (s.focusDuration !== undefined) setFocusDuration(s.focusDuration);
          if (s.notifications !== undefined) setNotifications(s.notifications);
          if (s.productiveSites !== undefined) setProductiveSites(s.productiveSites);
          if (s.neutralSites !== undefined) setNeutralSites(s.neutralSites);
          if (s.distractingSites !== undefined) setDistractingSites(s.distractingSites);
          if (s.devWorkspace !== undefined) setDevWorkspace(s.devWorkspace);
          if (s.researchWorkspace !== undefined) setResearchWorkspace(s.researchWorkspace);
          if (s.dailyGoalHours !== undefined) setDailyGoalHours(s.dailyGoalHours);
        }
      });
    }
  }, [user]);

  async function handleSave() {
    try {
      const settingsPayload = {
        focusDuration,
        notifications,
        productiveSites,
        neutralSites,
        distractingSites,
        blockedSites: distractingSites,
        devWorkspace,
        researchWorkspace,
        dailyGoalHours,
      };

      // 1. Save to Firebase
      if (user?.uid) {
        await updateUserProfile(user.uid, { settings: settingsPayload });
      }

      // 2. Save to extension storage
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        await new Promise((resolve) => {
          chrome.storage.local.set({ settings: settingsPayload }, resolve);
        });
      }

      toast.success('Settings saved and synced successfully!');
    } catch (err) {
      console.error("Failed to save settings:", err);
      toast.error('Failed to save settings. Please try again.');
    }
  }

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Configure your MindForge workspaces, daily targets, and website classifications.</p>
      </motion.div>

      <div className="space-y-6 max-w-2xl">
        {/* Daily Focus Goal & Focus Duration */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
              <HiOutlineClock className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Daily Focus Targets</h3>
              <p className="text-xs text-slate-500">Configure your daily deep work thresholds and session options</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-semibold text-slate-700 block">Daily Goal (Hours)</label>
                <span className="text-[10px] text-slate-400">Total deep work hours target per day</span>
              </div>
              <input
                type="number"
                min="1"
                max="24"
                value={dailyGoalHours}
                onChange={(e) => setDailyGoalHours(Number(e.target.value))}
                className="input-field text-sm w-20 text-center font-bold"
              />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-2">
                <label>Focus Session Duration</label>
                <span>{focusDuration}m</span>
              </div>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="15"
                  max="90"
                  step="5"
                  value={focusDuration}
                  onChange={(e) => setFocusDuration(Number(e.target.value))}
                  className="flex-1 accent-primary-600"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Custom Workspace Settings */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
              <HiOutlineSparkles className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Workspace Customization</h3>
              <p className="text-xs text-slate-500">Define default domain lists for auto-suggested smart workspaces</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Development Workspace Sites (comma separated)</label>
              <input
                type="text"
                value={devWorkspace}
                onChange={(e) => setDevWorkspace(e.target.value)}
                className="input-field text-sm"
                placeholder="github.com, chatgpt.com, firebase.google.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Research Workspace Sites (comma separated)</label>
              <input
                type="text"
                value={researchWorkspace}
                onChange={(e) => setResearchWorkspace(e.target.value)}
                className="input-field text-sm"
                placeholder="wikipedia.org, google.com, scholar.google.com"
              />
            </div>
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
              <HiOutlineBell className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Notifications</h3>
              <p className="text-xs text-slate-500">Choose which alerts you want to receive</p>
            </div>
          </div>
          <div className="space-y-3">
            {Object.entries(notifications).map(([key, enabled]) => (
              <label key={key} className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-slate-700">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                </span>
                <div
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    enabled ? 'bg-primary-600' : 'bg-slate-200'
                  }`}
                  onClick={() => setNotifications((prev) => ({ ...prev, [key]: !prev[key] }))}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform shadow-sm ${
                      enabled ? 'translate-x-5.5 left-[1px]' : 'left-0.5'
                    }`}
                    style={{ transform: enabled ? 'translateX(21px)' : 'translateX(0)' }}
                  />
                </div>
              </label>
            ))}
          </div>
        </motion.div>

        {/* Website Classifications */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-violet-50 rounded-xl flex items-center justify-center">
              <HiOutlineShieldCheck className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Website Classifications</h3>
              <p className="text-xs text-slate-500">Customize how sites are categorized for Stability Score and Guardian warning</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Productive Sites (one per line)</label>
              <textarea
                value={productiveSites}
                onChange={(e) => setProductiveSites(e.target.value)}
                rows={4}
                className="input-field font-mono text-xs w-full bg-slate-50 border border-slate-200 p-2 rounded-lg"
                placeholder="github.com&#10;stackoverflow.com"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Neutral Sites (one per line)</label>
              <textarea
                value={neutralSites}
                onChange={(e) => setNeutralSites(e.target.value)}
                rows={3}
                className="input-field font-mono text-xs w-full bg-slate-50 border border-slate-200 p-2 rounded-lg"
                placeholder="google.com&#10;wikipedia.org"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Distracting Sites (Blocked/Warned during focus) (one per line)</label>
              <textarea
                value={distractingSites}
                onChange={(e) => setDistractingSites(e.target.value)}
                rows={4}
                className="input-field font-mono text-xs w-full bg-slate-50 border border-slate-200 p-2 rounded-lg"
                placeholder="instagram.com&#10;reddit.com"
              />
            </div>
          </div>
        </motion.div>

        {/* Data Export */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
              <HiOutlineBookOpen className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Data Export</h3>
              <p className="text-xs text-slate-500">Download your productivity data</p>
            </div>
          </div>
          <button
            onClick={() => toast.success('Data export started!')}
            className="btn-secondary text-sm"
          >
            <HiOutlineDownload className="w-4 h-4 mr-2" />
            Export as JSON
          </button>
        </motion.div>

        {/* Save button */}
        <div className="flex justify-end">
          <button onClick={handleSave} className="btn-primary">
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
