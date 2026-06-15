import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import FocusScoreCard from "../components/dashboard/FocusScoreCard";
import DeepWorkCard from "../components/dashboard/DeepWorkCard";
import IdleTimeCard from "../components/dashboard/IdleTimeCard";
import BurnoutRiskCard from "../components/dashboard/BurnoutRiskCard";
import DistractionCard from "../components/dashboard/DistractionCard";
import StreakCard from "../components/dashboard/StreakCard";
import ProductivityChart from "../components/dashboard/ProductivityChart";
import AICoachWidget from "../components/dashboard/AICoachWidget";
import DailyChallengesCard from "../components/dashboard/DailyChallengesCard";
import { getUserSessions, addSession } from "../services/sessionService";
import {
  getRewards,
  addXP,
  checkAndAwardDailyChallenges,
  checkAndAwardSessionBadges,
} from "../services/rewardService";
import {
  calculateFocusScore,
  calculateFocusHealth,
  getFocusHealthMessage,
} from "../utils/scoringEngine";
import { generateInsights } from "../utils/aiCoach";
import {
  getUserProjects,
  addBrainItem,
  getUserBrainItems,
} from "../services/projectService";
import { getUserProfile } from "../services/userService";
import {
  HiOutlinePlay,
  HiOutlineStop,
  HiOutlineGlobeAlt,
  HiOutlineInformationCircle,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineTerminal,
  HiOutlineArrowRight,
  HiOutlineTrash,
} from "react-icons/hi";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [rewards, setRewards] = useState({
    xp: 0,
    level: 1,
    badges: [],
    currentStreak: 0,
    longestStreak: 0,
    weeklyStreak: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState(null);
  const [elapsedText, setElapsedText] = useState("00:00");
  const [extensionConnected, setExtensionConnected] = useState(false);
  const EXTENSION_ID = "mfhhnloionmbloediiciafdaaemkdobl";

  // Custom workspace list saved in local storage
  const [savedWorkspaces, setSavedWorkspaces] = useState([]);

  // Info Modal state
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  // Input states for starting focus session
  const [focusCategory, setFocusCategory] = useState("Coding");
  const [focusDurationOption, setFocusDurationOption] = useState("25");
  const [customDuration, setCustomDuration] = useState(30);

  // Gamification & Settings states
  const [brainItems, setBrainItems] = useState([]);
  const [settings, setSettings] = useState({
    devWorkspace: "github.com, chatgpt.com, firebase.google.com",
    researchWorkspace: "wikipedia.org, google.com, scholar.google.com",
    dailyGoalHours: 4,
  });

  // Inline Custom Workspace Adding states
  const [isAddingWorkspace, setIsAddingWorkspace] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newWorkspaceUrls, setNewWorkspaceUrls] = useState("");

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      // Load user profile settings directly
      const profile = await getUserProfile(user.uid);
      if (profile?.settings) {
        setSettings((prev) => ({ ...prev, ...profile.settings }));
      }

      let fetchedSessions = await getUserSessions(user.uid);
      let fetchedRewards = await getRewards(user.uid);

      const sortedSessions = [...fetchedSessions].reverse();
      setSessions(sortedSessions);
      if (fetchedRewards) {
        setRewards(fetchedRewards);
      }

      // Fetch user brain items
      const fetchedBrainItems = await getUserBrainItems(user.uid);
      setBrainItems(fetchedBrainItems);
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to load database stats");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        fetchData();
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchData]);

  // Check extension connection on mount (webpage external connectable ping check)
  useEffect(() => {
    if (window.location.protocol === "chrome-extension:") {
      setExtensionConnected(true);
      return;
    }

    if (
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      chrome.runtime.sendMessage
    ) {
      const checkConnection = () => {
        try {
          chrome.runtime.sendMessage(
            EXTENSION_ID,
            { action: "ping" },
            (response) => {
              if (chrome.runtime.lastError) {
                setExtensionConnected(false);
              } else if (response?.status === "pong") {
                setExtensionConnected(true);
              }
            },
          );
        } catch (e) {
          setExtensionConnected(false);
        }
      };

      checkConnection();
      const interval = setInterval(checkConnection, 5000); // Poll extension presence
      return () => clearInterval(interval);
    }
  }, []);

  // Load Saved Workspaces from Extension Storage
  useEffect(() => {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.get(["savedWorkspaces"], (result) => {
        if (result.savedWorkspaces) {
          setSavedWorkspaces(result.savedWorkspaces);
        } else {
          const defaultWS = [
            {
              name: "Development Workspace",
              urls: ["github.com", "chatgpt.com", "firebase.google.com"],
            },
            {
              name: "Research Workspace",
              urls: ["wikipedia.org", "google.com", "scholar.google.com"],
            },
          ];
          setSavedWorkspaces(defaultWS);
          chrome.storage.local.set({ savedWorkspaces: defaultWS });
        }
      });
    } else {
      setSavedWorkspaces([
        {
          name: "Development Workspace",
          urls: ["github.com", "chatgpt.com", "firebase.google.com"],
        },
        {
          name: "Research Workspace",
          urls: ["wikipedia.org", "google.com", "scholar.google.com"],
        },
      ]);
    }
  }, []);

  // Load Settings from Extension local storage on mount
  useEffect(() => {
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.get(["settings"], (result) => {
        if (result.settings) {
          setSettings((prev) => ({ ...prev, ...result.settings }));
        }
      });
    }
  }, []);

  // Reactive effect to check daily challenges and badges
  useEffect(() => {
    if (user?.uid && sessions.length > 0) {
      const runChecks = async () => {
        await checkAndAwardDailyChallenges(user.uid);
        await checkAndAwardSessionBadges(user.uid);
        // Refresh rewards after check
        const r = await getRewards(user.uid);
        if (r) setRewards(r);
      };
      runChecks();
    }
  }, [sessions.length, brainItems.length, user?.uid]);

  // Sync Extension pending sessions & brain items (both storage and external extension web sync)
  useEffect(() => {
    if (!user) return;

    const syncPendingData = async (
      pendingSessionsList,
      pendingBrainItemsList,
    ) => {
      let sessionsCount = 0;
      let brainCount = 0;

      // 1. Sync Sessions
      if (pendingSessionsList.length > 0) {
        for (const s of pendingSessionsList) {
          try {
            const formattedSession = {
              ...s,
              createdAt: new Date(s.createdAt),
            };
            await addSession(user.uid, formattedSession);
            await addXP(user.uid, 50);
            sessionsCount++;
          } catch (e) {
            console.error("Failed to sync session:", e);
          }
        }
      }

      // 2. Sync Brain Items
      if (pendingBrainItemsList.length > 0) {
        try {
          const fetchedProjects = await getUserProjects(user.uid);
          if (fetchedProjects.length > 0) {
            for (const item of pendingBrainItemsList) {
              try {
                const exists = fetchedProjects.some(
                  (p) => p.id === item.projectId,
                );
                const targetProjId = exists
                  ? item.projectId
                  : fetchedProjects[0].id;
                await addBrainItem(user.uid, targetProjId, "resource", {
                  title: item.title,
                  url: item.url,
                  tag: item.tag || "bookmark",
                  description:
                    item.description || "Saved from browser extension",
                });
                brainCount++;
              } catch (e) {
                console.error("Failed to sync brain item:", e);
              }
            }
          }
        } catch (err) {
          console.error("Failed to fetch user projects for sync:", err);
        }
      }

      if (sessionsCount > 0 || brainCount > 0) {
        if (sessionsCount > 0)
          toast.success(
            `Synced ${sessionsCount} focus session(s) from extension!`,
          );
        if (brainCount > 0)
          toast.success(
            `Synced ${brainCount} saved resource(s) from extension!`,
          );
        fetchData();
      }
    };

    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      // Internal Extension context storage read
      chrome.storage.local.get(
        ["pendingSessions", "pendingBrainItems"],
        async (result) => {
          const pendingS = result.pendingSessions || [];
          const pendingB = result.pendingBrainItems || [];
          if (pendingS.length > 0 || pendingB.length > 0) {
            await syncPendingData(pendingS, pendingB);
            chrome.storage.local.set({
              pendingSessions: [],
              pendingBrainItems: [],
            });
          }
        },
      );
    } else if (
      extensionConnected &&
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      chrome.runtime.sendMessage
    ) {
      // External web page connectable sync
      try {
        chrome.runtime.sendMessage(
          EXTENSION_ID,
          { action: "getPendingItems" },
          async (response) => {
            if (chrome.runtime.lastError || !response) return;
            const pendingS = response.pendingSessions || [];
            const pendingB = response.pendingBrainItems || [];
            if (pendingS.length > 0 || pendingB.length > 0) {
              await syncPendingData(pendingS, pendingB);
              chrome.runtime.sendMessage(EXTENSION_ID, {
                action: "clearPendingItems",
              });
            }
          },
        );
      } catch (e) {
        console.error("External pending items sync failed:", e);
      }
    }
  }, [user, extensionConnected, fetchData]);

  // Sync live tracking active sessions from chrome storage local or external extension or fallback
  useEffect(() => {
    let interval;
    if (window.location.protocol === "chrome-extension:") {
      if (
        typeof chrome !== "undefined" &&
        chrome.storage &&
        chrome.storage.local
      ) {
        // Get initial state
        chrome.storage.local.get(["syncedData"], (result) => {
          if (result.syncedData?.focusMode) {
            setActiveSession(result.syncedData);
          } else {
            setActiveSession(null);
          }
        });

        // Listen to real-time changes
        const handleStorageChange = (changes, areaName) => {
          if (areaName === "local" && changes.syncedData) {
            const newData = changes.syncedData.newValue;
            if (newData?.focusMode) {
              setActiveSession(newData);
            } else {
              setActiveSession(null);
            }
          }
        };

        chrome.storage.onChanged.addListener(handleStorageChange);

        // Query live background state every 2 seconds to reflect real-time switches/idle metrics immediately
        interval = setInterval(() => {
          chrome.runtime.sendMessage({ action: "getData" }, (response) => {
            if (response?.data && response.data.focusMode) {
              const duration = response.data.sessionStart
                ? Math.round(
                    (Date.now() - response.data.sessionStart) / 1000 / 60,
                  )
                : 0;

              setActiveSession({
                ...response.data,
                sessionDuration: duration,
              });
            }
          });
        }, 2000);

        return () => {
          chrome.storage.onChanged.removeListener(handleStorageChange);
          clearInterval(interval);
        };
      }
    } else if (extensionConnected) {
      // External webpage sync polling active session state from the extension
      const queryExtensionState = () => {
        if (
          typeof chrome !== "undefined" &&
          chrome.runtime &&
          chrome.runtime.sendMessage
        ) {
          try {
            chrome.runtime.sendMessage(
              EXTENSION_ID,
              { action: "getData" },
              (response) => {
                if (chrome.runtime.lastError) {
                  setExtensionConnected(false);
                  return;
                }
                if (response?.data && response.data.focusMode) {
                  const duration = response.data.sessionStart
                    ? Math.round(
                        (Date.now() - response.data.sessionStart) / 1000 / 60,
                      )
                    : 0;
                  setActiveSession({
                    ...response.data,
                    sessionDuration: duration,
                  });
                } else {
                  setActiveSession(null);
                }
              },
            );
          } catch (e) {
            console.error("External extension poll error:", e);
          }
        }
      };

      queryExtensionState();
      interval = setInterval(queryExtensionState, 2000);
      return () => clearInterval(interval);
    } else {
      // Fallback: load local active session from localStorage if present
      const localSession = localStorage.getItem("localActiveSession");
      if (localSession) {
        try {
          const parsed = JSON.parse(localSession);
          if (parsed && parsed.focusMode) {
            setActiveSession(parsed);
          }
        } catch (e) {
          console.error("Failed to load local active session:", e);
        }
      }
    }
  }, [extensionConnected]);

  // Format active session elapsed time
  useEffect(() => {
    if (!activeSession?.sessionStart) return;

    const updateTimer = () => {
      const totalMs = Date.now() - activeSession.sessionStart;
      const totalSec = Math.floor(totalMs / 1000);
      const hours = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      const hrPart = hours > 0 ? `${hours.toString().padStart(2, "0")}:` : "";
      const minPart = mins.toString().padStart(2, "0");
      const secPart = secs.toString().padStart(2, "0");

      setElapsedText(`${hrPart}${minPart}:${secPart}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeSession?.sessionStart]);

  // Visibility tracking for simulated distractions when chrome extension is not installed/connected
  useEffect(() => {
    if (window.location.protocol === "chrome-extension:") return;
    if (extensionConnected) return;
    if (!activeSession) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // User left the tab, record as distraction
        setActiveSession((prev) => {
          if (!prev) return null;
          const updated = {
            ...prev,
            tabSwitches: (prev.tabSwitches || 0) + 1,
            distractingContextSwitches:
              (prev.distractingContextSwitches || 0) + 1,
            contextStabilityScore: Math.max(
              0,
              (prev.contextStabilityScore !== undefined
                ? prev.contextStabilityScore
                : 100) - 10,
            ),
          };
          localStorage.setItem("localActiveSession", JSON.stringify(updated));
          return updated;
        });
        toast.error(
          "Focus lost! Try to stay on this page to maximize stability score.",
          {
            icon: "⚠️",
            id: "visibility-distraction-toast",
          },
        );
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeSession ? true : false]);

  const handleStartSession = () => {
    let targetDuration = parseInt(focusDurationOption);
    if (focusDurationOption === "custom") {
      targetDuration = parseInt(customDuration) || 30;
    }

    if (window.location.protocol === "chrome-extension:") {
      chrome.runtime.sendMessage(
        {
          action: "startFocus",
          category: focusCategory,
          targetDuration: targetDuration,
        },
        (response) => {
          if (response?.status === "started") {
            toast.success("Focus session started!");
          }
        },
      );
    } else if (
      extensionConnected &&
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      chrome.runtime.sendMessage
    ) {
      try {
        chrome.runtime.sendMessage(
          EXTENSION_ID,
          {
            action: "startFocus",
            category: focusCategory,
            targetDuration: targetDuration,
          },
          (response) => {
            if (chrome.runtime.lastError) {
              toast.error(
                "Failed to start session on extension. Using local fallback.",
              );
              startLocalFallbackSession(targetDuration);
            } else if (response?.status === "started") {
              toast.success("Focus session started on extension!");
            }
          },
        );
      } catch (e) {
        startLocalFallbackSession(targetDuration);
      }
    } else {
      // Standalone Fallback Focus Session Start
      startLocalFallbackSession(targetDuration);
    }
  };

  const startLocalFallbackSession = (targetDuration) => {
    const newLocalSession = {
      focusMode: true,
      category: focusCategory,
      targetDuration: targetDuration,
      sessionStart: Date.now(),
      activeTab: window.location.hostname || "mind-5b678.firebaseapp.com",
      contextStabilityScore: 100,
      idleTime: 0,
      tabSwitches: 0,
      productiveContextSwitches: 0,
      distractingContextSwitches: 0,
      workflowTimeline: [
        {
          domain: window.location.hostname || "mind-5b678.firebaseapp.com",
          category: focusCategory,
          duration: 0,
        },
      ],
    };
    setActiveSession(newLocalSession);
    localStorage.setItem("localActiveSession", JSON.stringify(newLocalSession));
    toast.success("Local focus session started!");
  };

  const handleStopSession = async () => {
    if (window.location.protocol === "chrome-extension:") {
      chrome.runtime.sendMessage({ action: "stopFocus" }, (response) => {
        if (response?.status === "stopped") {
          toast.success("Focus session completed!");
          fetchData();
        }
      });
    } else if (
      extensionConnected &&
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      chrome.runtime.sendMessage
    ) {
      try {
        chrome.runtime.sendMessage(
          EXTENSION_ID,
          { action: "stopFocus" },
          async (response) => {
            if (chrome.runtime.lastError) {
              await stopLocalFallbackSession();
            } else if (response?.status === "stopped") {
              toast.success("Focus session completed!");
              fetchData();
            }
          },
        );
      } catch (e) {
        await stopLocalFallbackSession();
      }
    } else {
      // Standalone Fallback Focus Session Stop
      await stopLocalFallbackSession();
    }
  };

  const stopLocalFallbackSession = async () => {
    if (!activeSession) return;
    try {
      const elapsedMinutes = activeSession.sessionStart
        ? Math.max(
            1,
            Math.round((Date.now() - activeSession.sessionStart) / 1000 / 60),
          )
        : 1;

      const completedSession = {
        category: activeSession.category || "Productivity",
        targetDuration: activeSession.targetDuration || 25,
        deepWorkTime: Math.max(
          1,
          elapsedMinutes - (activeSession.idleTime || 0),
        ),
        idleTime: activeSession.idleTime || 0,
        tabSwitches: activeSession.tabSwitches || 0,
        productiveContextSwitches: activeSession.productiveContextSwitches || 0,
        distractingContextSwitches:
          activeSession.distractingContextSwitches || 0,
        contextStabilityScore:
          activeSession.contextStabilityScore !== undefined
            ? activeSession.contextStabilityScore
            : 100,
        focusScore: liveFocusScore,
        createdAt: new Date(),
        workflowTimeline: (activeSession.workflowTimeline || []).map(
          (t, idx) =>
            idx === 0
              ? {
                  ...t,
                  duration: Math.max(
                    1,
                    elapsedMinutes - (activeSession.idleTime || 0),
                  ),
                }
              : t,
        ),
        domainTimes: {
          [window.location.hostname || "mind-5b678.firebaseapp.com"]: Math.max(
            1,
            elapsedMinutes - (activeSession.idleTime || 0),
          ),
        },
      };

      if (user?.uid) {
        await addSession(user.uid, completedSession);
        await addXP(user.uid, 50);
        toast.success("Focus session completed! +50 XP ⚡");
      } else {
        toast.success("Focus session completed!");
      }

      setActiveSession(null);
      localStorage.removeItem("localActiveSession");
      fetchData();
    } catch (err) {
      console.error("Failed to complete local session:", err);
      toast.error("Error saving focus session");
    }
  };

  // Saved workspace launch
  const handleLaunchWorkspace = (urls) => {
    if (window.location.protocol === "chrome-extension:") {
      urls.forEach((url) => {
        const fullUrl = url.startsWith("http") ? url : `https://${url}`;
        chrome.tabs.create({ url: fullUrl });
      });
      toast.success("Workspace launched! Tabs opened.");
    } else if (
      extensionConnected &&
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      chrome.runtime.sendMessage
    ) {
      try {
        chrome.runtime.sendMessage(
          EXTENSION_ID,
          { action: "openWorkspace", urls: urls },
          (response) => {
            if (chrome.runtime.lastError) {
              launchWorkspaceLocally(urls);
            } else if (response?.status === "opened") {
              toast.success("Workspace launched via Chrome Extension!");
            }
          },
        );
      } catch (e) {
        launchWorkspaceLocally(urls);
      }
    } else {
      launchWorkspaceLocally(urls);
    }
  };

  const launchWorkspaceLocally = (urls) => {
    urls.forEach((url) => {
      const fullUrl = url.startsWith("http") ? url : `https://${url}`;
      window.open(fullUrl, "_blank");
    });
    toast.success("Workspace launched! Tabs opened in browser.");
  };

  // Save new workspace from suggestion
  const handleSaveWorkspace = (name, urls) => {
    const newWorkspace = { name, urls };
    const updated = [...savedWorkspaces, newWorkspace];
    setSavedWorkspaces(updated);
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.set({ savedWorkspaces: updated });
    }
    toast.success(`Workspace "${name}" saved!`);
  };

  // Delete custom workspace
  const handleDeleteWorkspace = (name) => {
    const updated = savedWorkspaces.filter((ws) => ws.name !== name);
    setSavedWorkspaces(updated);
    if (
      typeof chrome !== "undefined" &&
      chrome.storage &&
      chrome.storage.local
    ) {
      chrome.storage.local.set({ savedWorkspaces: updated });
    }
    toast.success(`Workspace "${name}" deleted.`);
  };

  // Custom workspace creation form submission
  const handleCreateCustomWorkspace = (e) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) {
      toast.error("Please enter a workspace name");
      return;
    }
    if (!newWorkspaceUrls.trim()) {
      toast.error("Please enter at least one URL");
      return;
    }
    const urls = newWorkspaceUrls
      .split(",")
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    if (urls.length === 0) {
      toast.error("Please enter valid comma-separated URLs");
      return;
    }

    handleSaveWorkspace(newWorkspaceName.trim(), urls);

    // Reset fields
    setNewWorkspaceName("");
    setNewWorkspaceUrls("");
    setIsAddingWorkspace(false);
  };

  // Behavioral Live Score
  const liveFocusScore = useMemo(() => {
    if (!activeSession) return 100;
    const elapsed =
      activeSession.sessionStart && typeof chrome === "undefined"
        ? Math.max(0.1, (Date.now() - activeSession.sessionStart) / 1000 / 60)
        : activeSession.sessionDuration || 0;
    const isCompleted =
      activeSession.completed || elapsed >= activeSession.targetDuration;

    const stabilityPenalty = Math.round(
      (100 - (activeSession.contextStabilityScore || 100)) * 0.4,
    );
    const idlePenalty = Math.min(
      25,
      Math.round(((activeSession.idleTime || 0) / (elapsed || 1)) * 35),
    );
    const distractingPenalty = Math.min(
      25,
      (activeSession.distractingContextSwitches || 0) * 6,
    );
    const completedBonus = isCompleted ? 15 : 0;

    return Math.max(
      0,
      Math.min(
        100,
        100 -
          stabilityPenalty -
          idlePenalty -
          distractingPenalty +
          completedBonus,
      ),
    );
  }, [activeSession, elapsedText]);

  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return {
        focusScore: 0,
        totalDeepWork: 0,
        totalIdleTime: 0,
        totalTabSwitches: 0,
        totalProductiveSwitches: 0,
        totalDistractingSwitches: 0,
        avgStabilityToday: 100,
        focusHealth: { level: "Good", score: 75 },
        insights: [
          "No sessions tracked yet. Start your first focus session to get AI insights!",
        ],
        dailyData: [],
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySessions = sessions.filter((s) => {
      const d = s.createdAt?.seconds
        ? new Date(s.createdAt.seconds * 1000)
        : new Date(s.createdAt);
      return d >= today;
    });

    const latestSession = sessions[sessions.length - 1];
    const focusScore = calculateFocusScore(latestSession);
    const focusHealth = calculateFocusHealth(sessions);
    const insights = generateInsights(sessions, rewards);

    const totalDeepWork = todaySessions.reduce(
      (sum, s) => sum + (s.deepWorkTime || 0),
      0,
    );
    const totalIdleTime = todaySessions.reduce(
      (sum, s) => sum + (s.idleTime || 0),
      0,
    );
    const totalTabSwitches = todaySessions.reduce(
      (sum, s) => sum + (s.tabSwitches || 0),
      0,
    );
    const totalProductiveSwitches = todaySessions.reduce(
      (sum, s) => sum + (s.productiveContextSwitches || 0),
      0,
    );
    const totalDistractingSwitches = todaySessions.reduce(
      (sum, s) => sum + (s.distractingContextSwitches || 0),
      0,
    );

    const avgStabilityToday =
      todaySessions.length > 0
        ? Math.round(
            todaySessions.reduce(
              (sum, s) =>
                sum +
                (s.contextStabilityScore !== undefined
                  ? s.contextStabilityScore
                  : 100),
              0,
            ) / todaySessions.length,
          )
        : 100;

    // Compute charts data
    const dailyData = sessions.slice(-7).map((s) => {
      const d = s.createdAt?.seconds
        ? new Date(s.createdAt.seconds * 1000)
        : new Date(s.createdAt);
      return {
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        focusScore: s.focusScore || calculateFocusScore(s),
        productivity: s.productivityScore || 75,
      };
    });

    return {
      focusScore,
      totalDeepWork,
      totalIdleTime,
      totalTabSwitches,
      totalProductiveSwitches,
      totalDistractingSwitches,
      avgStabilityToday,
      focusHealth,
      insights,
      dailyData,
    };
  }, [sessions, rewards]);

  // Sum live metric changes with historical totals
  const displayMetrics = useMemo(() => {
    if (!activeSession) {
      return {
        focusScore: stats.focusScore,
        deepWork: stats.totalDeepWork,
        idleTime: stats.totalIdleTime,
        tabSwitches: stats.totalTabSwitches,
        productiveContextSwitches: stats.totalProductiveSwitches,
        distractingContextSwitches: stats.totalDistractingSwitches,
        contextStabilityScore: stats.avgStabilityToday,
      };
    }

    const elapsed =
      activeSession.sessionStart && typeof chrome === "undefined"
        ? Math.max(0, (Date.now() - activeSession.sessionStart) / 1000 / 60)
        : activeSession.sessionDuration || 0;

    const liveDeepWork = Math.max(0, elapsed - (activeSession.idleTime || 0));
    return {
      focusScore: liveFocusScore,
      deepWork: Math.round((stats.totalDeepWork + liveDeepWork) * 10) / 10,
      idleTime:
        Math.round((stats.totalIdleTime + (activeSession.idleTime || 0)) * 10) /
        10,
      tabSwitches: stats.totalTabSwitches + (activeSession.tabSwitches || 0),
      productiveContextSwitches:
        stats.totalProductiveSwitches +
        (activeSession.productiveContextSwitches || 0),
      distractingContextSwitches:
        stats.totalDistractingSwitches +
        (activeSession.distractingContextSwitches || 0),
      contextStabilityScore:
        activeSession.contextStabilityScore !== undefined
          ? activeSession.contextStabilityScore
          : 100,
    };
  }, [stats, activeSession, liveFocusScore, elapsedText]);

  // Smart Workspace detection logic based on active or today's sessions
  const suggestedWorkspace = useMemo(() => {
    const visitedDomains = new Set();
    if (activeSession?.workflowTimeline) {
      activeSession.workflowTimeline.forEach((t) =>
        visitedDomains.add(t.domain.toLowerCase()),
      );
    }
    sessions.slice(-3).forEach((s) => {
      if (s.domainTimes) {
        Object.keys(s.domainTimes).forEach((d) =>
          visitedDomains.add(d.toLowerCase()),
        );
      }
    });

    const list = Array.from(visitedDomains);
    const hasGithub = list.some((d) => d.includes("github"));
    const hasChatgpt = list.some(
      (d) => d.includes("chatgpt") || d.includes("openai"),
    );
    const hasFirebase = list.some((d) => d.includes("firebase"));
    const hasReact = list.some((d) => d.includes("react"));
    const hasMdn = list.some((d) => d.includes("mozilla") || d.includes("mdn"));
    const hasStackoverflow = list.some((d) => d.includes("stackoverflow"));

    if (hasGithub && hasChatgpt && hasFirebase) {
      return {
        name: "GitHub + ChatGPT + Firebase Docs",
        urls: ["github.com", "chatgpt.com", "firebase.google.com"],
        id: "git_chat_fb",
      };
    }
    if (hasStackoverflow && hasMdn && hasReact) {
      return {
        name: "StackOverflow + MDN + React Docs",
        urls: ["stackoverflow.com", "developer.mozilla.org", "react.dev"],
        id: "so_mdn_react",
      };
    }
    return null;
  }, [activeSession, sessions]);

  // Timeline representation
  const timelineData = useMemo(() => {
    if (activeSession && activeSession.workflowTimeline?.length > 0) {
      return activeSession.workflowTimeline;
    }
    const latest = sessions[sessions.length - 1];
    if (latest && latest.workflowTimeline) {
      return latest.workflowTimeline;
    }
    return [];
  }, [activeSession, sessions]);

  // Workflow Analytics computations
  const workflowAnalytics = useMemo(() => {
    const durations = {
      Development: 0,
      Learning: 0,
      Communication: 0,
      Research: 0,
      Productivity: 0,
    };

    sessions.forEach((s) => {
      const cat = s.category || "Productivity";
      const dur = s.deepWorkTime || 0;
      if (durations[cat] !== undefined) {
        durations[cat] += dur;
      }
    });

    if (activeSession) {
      const cat = activeSession.category || "Productivity";
      const dur = activeSession.sessionDuration || 0;
      if (durations[cat] !== undefined) {
        durations[cat] += dur;
      }
    }

    return {
      durations,
      topProductive: Object.entries(durations).sort(
        (a, b) => b[1] - a[1],
      )[0] || ["Development", 0],
    };
  }, [sessions, activeSession]);

  // Custom workspaces computed from user settings
  const customWorkspaces = useMemo(() => {
    const devUrls = settings.devWorkspace
      ? settings.devWorkspace
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : ["github.com", "chatgpt.com", "firebase.google.com"];
    const researchUrls = settings.researchWorkspace
      ? settings.researchWorkspace
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : ["wikipedia.org", "google.com", "scholar.google.com"];

    return [
      { name: "Development Workspace (Custom)", urls: devUrls },
      { name: "Research Workspace (Custom)", urls: researchUrls },
      ...savedWorkspaces.filter(
        (ws) =>
          ws.name !== "Development Workspace" &&
          ws.name !== "Research Workspace" &&
          ws.name !== "Development Workspace (Custom)" &&
          ws.name !== "Research Workspace (Custom)",
      ),
    ];
  }, [settings, savedWorkspaces]);

  // Daily Challenges computation
  const dailyChallenges = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySessions = sessions.filter((s) => {
      const d = s.createdAt?.seconds
        ? new Date(s.createdAt.seconds * 1000)
        : new Date(s.createdAt);
      return d >= today;
    });

    const todayBrainItems = brainItems.filter((item) => {
      const d = item.createdAt?.seconds
        ? new Date(item.createdAt.seconds * 1000)
        : new Date(item.createdAt);
      return d >= today;
    });

    const todayResources = todayBrainItems.filter(
      (item) => item.type === "resource",
    );
    const todayDecisions = todayBrainItems.filter(
      (item) => item.type === "decision",
    );

    const todayStr = new Date().toLocaleDateString("sv-SE");
    const claimedList = rewards.dailyChallengesClaimed?.[todayStr] || [];

    return [
      {
        id: "focus_session",
        name: "Zone In",
        desc: "Complete 1 focus session",
        target: 1,
        current: todaySessions.length,
        xpReward: 50,
        completed: todaySessions.length >= 1,
        claimed: claimedList.includes("focus_session"),
      },
      {
        id: "save_resources",
        name: "Resource Gatherer",
        desc: "Save 3 resources to Project Brain",
        target: 3,
        current: todayResources.length,
        xpReward: 30,
        completed: todayResources.length >= 3,
        claimed: claimedList.includes("save_resources"),
      },
      {
        id: "document_decision",
        name: "Architect's Log",
        desc: "Document 1 decision",
        target: 1,
        current: todayDecisions.length,
        xpReward: 40,
        completed: todayDecisions.length >= 1,
        claimed: claimedList.includes("document_decision"),
      },
    ];
  }, [sessions, brainItems, rewards]);

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex justify-between items-center"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            Welcome back,{" "}
            <span className="gradient-text">{user?.name || "User"}</span> 👋
            <button
              onClick={() => setIsInfoOpen(true)}
              className="text-slate-400 hover:text-primary-500 transition-colors p-1"
              title="How does MindForge tracking work?"
            >
              <HiOutlineInformationCircle className="w-5 h-5" />
            </button>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Here's your workflow stability overview for today.
          </p>
        </div>
      </motion.div>

      {/* Prominent limitation warning banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mb-6 px-4 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-center text-xs text-indigo-700 font-semibold"
      >
        ℹ️ Analytics are generated from tracked browser activity only.
      </motion.div>

      {/* Active Focus Session Control Panel */}
      {activeSession ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 border border-indigo-500/20 shadow-xl text-white relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                  Focusing on {activeSession.category || "Coding"}
                </span>
              </div>
              <h2 className="text-4xl font-extrabold font-mono tracking-tight text-white mb-1">
                {elapsedText}
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                <span className="flex items-center gap-1">
                  <HiOutlineGlobeAlt className="w-4 h-4 text-indigo-400" />
                  Active Site:{" "}
                  <strong className="text-slate-200">
                    {activeSession.activeTab || "N/A"}
                  </strong>
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">
                  Goal: {activeSession.targetDuration || 25}m
                </span>
                {activeSession.completed && (
                  <>
                    <span className="text-slate-600">•</span>
                    <span className="text-emerald-400 font-semibold">
                      Goal Completed! 🎉
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-center bg-slate-800/50 backdrop-blur border border-slate-700/50 px-4 py-2 rounded-xl min-w-[90px]">
                <p className="text-[9px] font-semibold text-slate-400 uppercase">
                  Focus Score
                </p>
                <p className="text-lg font-bold text-emerald-400">
                  {liveFocusScore}
                </p>
              </div>

              <div className="text-center bg-slate-800/50 backdrop-blur border border-slate-700/50 px-4 py-2 rounded-xl min-w-[90px]">
                <p className="text-[9px] font-semibold text-slate-400 uppercase">
                  Stability
                </p>
                <p className="text-lg font-bold text-indigo-400">
                  {activeSession.contextStabilityScore || 100}%
                </p>
              </div>

              <div className="text-center bg-slate-800/50 backdrop-blur border border-slate-700/50 px-4 py-2 rounded-xl min-w-[90px]">
                <p className="text-[9px] font-semibold text-slate-400 uppercase">
                  Productive
                </p>
                <p className="text-lg font-bold text-emerald-500">
                  {activeSession.productiveContextSwitches || 0}
                </p>
              </div>

              <div className="text-center bg-slate-800/50 backdrop-blur border border-slate-700/50 px-4 py-2 rounded-xl min-w-[90px]">
                <p className="text-[9px] font-semibold text-slate-400 uppercase">
                  Distracting
                </p>
                <p className="text-lg font-bold text-amber-500">
                  {activeSession.distractingContextSwitches || 0}
                </p>
              </div>

              <button
                onClick={handleStopSession}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-3 rounded-xl transition-all shadow-lg shadow-red-900/30 hover:scale-[1.02]"
              >
                <HiOutlineStop className="w-5 h-5" />
                Stop Session
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-6 rounded-2xl bg-white border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6"
        >
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              Ready to get in the zone?
            </h3>
            <p className="text-sm text-slate-500">
              Configure your focus session goals and target length below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
            {/* Category selection */}
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label className="text-[10px] font-semibold text-slate-400 uppercase">
                Focus Goal
              </label>
              <select
                value={focusCategory}
                onChange={(e) => setFocusCategory(e.target.value)}
                className="text-sm font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-700 outline-none cursor-pointer"
              >
                <option value="Coding">Coding</option>
                <option value="Studying">Studying</option>
                <option value="Research">Research</option>
                <option value="Design">Design</option>
                <option value="Writing">Writing</option>
              </select>
            </div>

            {/* Duration selection */}
            <div className="flex flex-col gap-1 min-w-[100px]">
              <label className="text-[10px] font-semibold text-slate-400 uppercase">
                Duration
              </label>
              <select
                value={focusDurationOption}
                onChange={(e) => setFocusDurationOption(e.target.value)}
                className="text-sm font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-slate-700 outline-none cursor-pointer"
              >
                <option value="25">25 min</option>
                <option value="50">50 min</option>
                <option value="60">60 min</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            {focusDurationOption === "custom" && (
              <div className="flex flex-col gap-1 w-[75px]">
                <label className="text-[10px] font-semibold text-slate-400 uppercase">
                  Minutes
                </label>
                <input
                  type="number"
                  min="1"
                  max="480"
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Number(e.target.value))}
                  className="text-sm font-medium border border-slate-200 rounded-lg px-2 py-1 bg-slate-50 text-slate-700 outline-none text-center"
                />
              </div>
            )}

            <button
              onClick={handleStartSession}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-primary-900/20 hover:scale-[1.02] whitespace-nowrap text-sm mt-3 md:mt-0"
            >
              <HiOutlinePlay className="w-4 h-4" />
              Start Focus Session
            </button>
          </div>
        </motion.div>
      )}

      {/* Widget grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-6">
        <FocusScoreCard score={displayMetrics.focusScore} />
        <DeepWorkCard
          minutes={displayMetrics.deepWork}
          dailyGoalHours={settings.dailyGoalHours}
        />
        <IdleTimeCard
          idleMinutes={displayMetrics.idleTime}
          deepWorkMinutes={displayMetrics.deepWork}
        />
        <BurnoutRiskCard
          level={stats.focusHealth.level}
          message={getFocusHealthMessage(stats.focusHealth)}
        />
        <DistractionCard
          tabSwitches={displayMetrics.tabSwitches}
          productiveContextSwitches={displayMetrics.productiveContextSwitches}
          distractingContextSwitches={displayMetrics.distractingContextSwitches}
          contextStabilityScore={displayMetrics.contextStabilityScore}
        />
      </div>

      {/* Suggested & Saved Workspaces (Smart Workspace Detection) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card lg:col-span-2"
        >
          <div className="flex items-center gap-2 mb-4">
            <HiOutlineSparkles className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-semibold text-slate-800">
              Smart Workspace Detection
            </h3>
          </div>

          {suggestedWorkspace && (
            <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100/60 mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
                  Suggested Workspace
                </p>
                <h4 className="font-bold text-slate-800 text-sm mt-0.5">
                  {suggestedWorkspace.name}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1">
                  Resources: {suggestedWorkspace.urls.join(" + ")}
                </p>
              </div>
              <button
                onClick={() =>
                  handleSaveWorkspace(
                    suggestedWorkspace.name,
                    suggestedWorkspace.urls,
                  )
                }
                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
              >
                <HiOutlinePlus className="w-4 h-4" /> Save
              </button>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex justify-between items-center mb-1">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Saved Workspaces
              </p>
              {!isAddingWorkspace && (
                <button
                  onClick={() => setIsAddingWorkspace(true)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors bg-indigo-50 hover:bg-indigo-100/80 px-2.5 py-1 rounded-lg"
                >
                  <HiOutlinePlus className="w-3.5 h-3.5" /> New Workspace
                </button>
              )}
            </div>

            {isAddingWorkspace && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleCreateCustomWorkspace}
                className="p-4 border border-indigo-100 bg-indigo-50/30 rounded-xl mb-4 space-y-3"
              >
                <h4 className="text-xs font-bold text-indigo-800">
                  Create Custom Workspace
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      Workspace Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Frontend Work"
                      value={newWorkspaceName}
                      onChange={(e) => setNewWorkspaceName(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                      URLs (comma separated)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., github.com, react.dev, vercel.com"
                      value={newWorkspaceUrls}
                      onChange={(e) => setNewWorkspaceUrls(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingWorkspace(false);
                      setNewWorkspaceName("");
                      setNewWorkspaceUrls("");
                    }}
                    className="px-3 py-1.5 text-slate-500 hover:text-slate-700 font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors shadow-sm"
                  >
                    Save Workspace
                  </button>
                </div>
              </motion.form>
            )}

            {customWorkspaces.length === 0 ? (
              <p className="text-xs text-slate-400">
                No workspaces saved yet. Start working to get suggestions!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customWorkspaces.map((ws, i) => {
                  const isDefaultWorkspace =
                    ws.name === "Development Workspace (Custom)" ||
                    ws.name === "Research Workspace (Custom)";
                  return (
                    <div
                      key={i}
                      className="p-3 border border-slate-100 rounded-xl bg-slate-50 hover:bg-slate-100/50 transition-colors flex justify-between items-center group relative"
                    >
                      <div className="max-w-[60%]">
                        <p
                          className="text-xs font-semibold text-slate-800 truncate"
                          title={ws.name}
                        >
                          {ws.name}
                        </p>
                        <p
                          className="text-[10px] text-slate-450 mt-0.5 truncate"
                          title={ws.urls.join(", ")}
                        >
                          {ws.urls.join(", ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleLaunchWorkspace(ws.urls)}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 bg-white shadow-sm hover:shadow border border-slate-150 rounded-lg px-2 py-1 transition-all"
                        >
                          Launch <HiOutlineArrowRight className="w-3 h-3" />
                        </button>
                        {!isDefaultWorkspace && (
                          <button
                            onClick={() => handleDeleteWorkspace(ws.name)}
                            className="text-slate-400 hover:text-red-500 transition-colors p-1"
                            title="Delete Custom Workspace"
                          >
                            <HiOutlineTrash className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Workspace tips & extension explanation section (helps fill the empty vertical space dynamically) */}
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 bg-gradient-to-br from-indigo-50/40 via-purple-50/20 to-slate-50/10 border border-indigo-100/40 rounded-xl">
                <div className="flex items-center gap-2 mb-1.5 text-indigo-650">
                  <HiOutlineSparkles className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Extension Suggestions
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Connect your Chrome Extension and start a Focus Session. As
                  you browse, MindForge analyzes your active tabs and generates
                  workspace recommendations directly at the top of this card!
                </p>
              </div>

              <div className="p-3.5 bg-gradient-to-br from-slate-50 to-slate-100/40 border border-slate-150/40 rounded-xl">
                <div className="flex items-center gap-2 mb-1.5 text-slate-700">
                  <HiOutlineGlobeAlt className="w-4 h-4 text-indigo-550" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Context Organization
                  </h4>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Creating separate workspaces lets you launch all documentation
                  sites, GitHub repos, and AI helpers in one click, drastically
                  reducing context-switching friction.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Workflow Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card"
        >
          <div className="flex items-center gap-2 mb-4">
            <HiOutlineTerminal className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-semibold text-slate-800">
              Workflow Analytics
            </h3>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-400">
                Top Productivity Workflow Today
              </p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-800">
                  {workflowAnalytics.topProductive[0]}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {workflowAnalytics.topProductive[1]}m deep work
                </span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs text-slate-400 mb-2">
                Workflow Durations (Aggregate)
              </p>
              <div className="space-y-2">
                {Object.entries(workflowAnalytics.durations).map(
                  ([category, duration]) => (
                    <div key={category} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>{category}</span>
                        <span className="font-semibold">{duration}m</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full"
                          style={{
                            width: `${Math.min(100, (duration / (workflowAnalytics.topProductive[1] || 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Gamification Streak, Challenges & Coach */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        <div className="gap-2 grid grid-cols-1 sm:grid-cols-2">
          <StreakCard
            currentStreak={rewards.currentStreak}
            longestStreak={rewards.longestStreak}
            weeklyStreak={rewards.weeklyStreak}
          />
          <DailyChallengesCard challenges={dailyChallenges} />
        </div>
        <div className="gap-2">
          <AICoachWidget insights={stats.insights} />
        </div>
      </div>

      {/* Workflow Timeline Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card lg:col-span-2"
        >
          <h3 className="text-sm font-semibold text-slate-800 mb-4">
            Focus Session Workflow Timeline
          </h3>
          {timelineData.length === 0 ? (
            <div>
              <div className="bg-indigo-50/50 border border-indigo-100/40 rounded-xl p-4 mb-4">
                <p className="text-xs font-bold text-indigo-800 flex items-center gap-1.5 mb-1">
                  💡 How to use the Focus Workflow Timeline
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Start a Focus Session using the extension. As you switch
                  between websites, the system auto-categorizes your active tabs
                  (e.g., GitHub as Development, ChatGPT as Research) and updates
                  this timeline in real-time. Here is a sample timeline from a
                  typical deep work session:
                </p>
              </div>
              <div className="relative border-l border-slate-200 pl-4 space-y-4 py-1.5 ml-2 opacity-75">
                <div className="relative">
                  <div className="absolute -left-[21px] mt-1.5 w-2.5 h-2.5 bg-indigo-500 rounded-full border border-white" />
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        github.com{" "}
                        <span className="text-[10px] text-slate-450 font-normal">
                          (Sample - Development)
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Focus Goal: Coding. Context Stable.
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-450 bg-slate-50 px-2 py-1 rounded-lg">
                      Active: 25m
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute -left-[21px] mt-1.5 w-2.5 h-2.5 bg-indigo-500 rounded-full border border-white" />
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        chatgpt.com{" "}
                        <span className="text-[10px] text-slate-450 font-normal">
                          (Sample - Research)
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Switched to consult on configuration functions. Zero
                        score penalty.
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-450 bg-slate-50 px-2 py-1 rounded-lg">
                      Active: 8m
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute -left-[21px] mt-1.5 w-2.5 h-2.5 bg-indigo-500 rounded-full border border-white" />
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        firebase.google.com{" "}
                        <span className="text-[10px] text-slate-450 font-normal">
                          (Sample - Development)
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Updated Cloud rules and tested query functions.
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-slate-450 bg-slate-50 px-2 py-1 rounded-lg">
                      Active: 12m
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative border-l border-slate-150 pl-4 space-y-4 py-1.5 ml-2 max-h-64 overflow-y-auto">
              {timelineData.map((item, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-[21px] mt-1.5 w-2.5 h-2.5 bg-indigo-600 rounded-full border border-white" />
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {item.domain}
                      </p>
                      <span className="inline-block mt-0.5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider rounded-md bg-slate-100 text-slate-600">
                        {item.category}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">
                      Active: {item.duration || 0}m
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Trend chart */}
        <div>
          <ProductivityChart
            data={stats.dailyData}
            title="Daily Productivity Trends"
          />
        </div>
      </div>

      {/* Educational Modal overlay */}
      <AnimatePresence>
        {isInfoOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setIsInfoOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl p-6 max-w-lg w-full border border-slate-100 shadow-xl relative z-10 max-h-[85vh] overflow-y-auto"
            >
              <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                <HiOutlineInformationCircle className="w-5 h-5 text-indigo-500" />
                How MindForge AI Works & Guidance
              </h3>
              <div className="text-xs text-slate-600 space-y-3.5 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">
                    1. Context Stability & Scoring
                  </h4>
                  <p>
                    Rather than counting every tab switch as a distraction,
                    MindForge understands user workflows. Switching between
                    resources inside the same category (e.g. GitHub to ChatGPT)
                    has zero score penalty. Unrelated category jumps lower your{" "}
                    <strong>Context Stability Score</strong>, which penalizes
                    Focus Scores.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">
                    2. Focus Health Card
                  </h4>
                  <p>
                    Focus Health measures work-life balance over the last 7
                    sessions. It calculates an aggregate value based on your
                    session completion rate, deep work duration, context
                    stability, and afk idle times. Levels range from{" "}
                    <em>Excellent</em>, <em>Good</em>, <em>Fair</em> to{" "}
                    <em>Needs Attention</em>.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">
                    3. Project Brain & AI search
                  </h4>
                  <p>
                    In the <strong>Project Brain</strong> section, you can
                    document architectural decisions, vault useful
                    bookmarks/repositories, and take notes. Upgrade search with{" "}
                    <strong>Ask Project Brain</strong>—an AI search experience
                    where you can query your timeline (e.g.,{" "}
                    <em>"Why did we choose Firebase?"</em> or{" "}
                    <em>"Show deployment notes"</em>) to receive structured
                    summaries and relevance match percentages.
                  </p>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wide mb-1">
                    4. Extension popup Integration
                  </h4>
                  <p>
                    Save websites and documentation directly from the extension
                    popup. Select the target project, pick a category (Docs,
                    Repo, Tutorial, Bookmark), and click{" "}
                    <strong>Save Tab as Resource</strong>. Saved tabs are cached
                    locally and synchronized automatically to Firebase next time
                    you open the dashboard page.
                  </p>
                </div>
                <div className="bg-indigo-50 p-3 rounded-lg font-medium text-indigo-800 text-[11px] space-y-1">
                  <p className="font-bold">
                    🛠️ How to use the extension tracker:
                  </p>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Load the folder into Chrome extensions in developer mode.
                    </li>
                    <li>
                      Click the extension icon to select a Focus Goal (e.g.,
                      Coding) and duration.
                    </li>
                    <li>Hit "Start Focus Session". Browse normally.</li>
                    <li>
                      Use the popup to quickly save useful reference pages
                      straight into your Project Brain.
                    </li>
                  </ol>
                </div>
              </div>
              <div className="flex justify-end mt-5">
                <button
                  onClick={() => setIsInfoOpen(false)}
                  className="btn-primary text-xs px-4 py-2"
                >
                  Close Guidance
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
