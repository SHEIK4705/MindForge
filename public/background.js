/**
 * MindForge AI — Chrome Extension Background Service Worker
 * Tracks workflow categories, context switching stability, timeline events, and idle time
 */

let sessionData = {
  tabSwitches: 0,
  contextSwitches: 0,
  activeTab: null,
  tabTimes: {},
  sessionStart: null,
  idleTime: 0,
  idleStart: null,
  lastActiveTime: Date.now(),
  focusMode: false,
  category: 'Coding',
  targetDuration: 25,
  completed: false,
  // Context stability metrics
  productiveContextSwitches: 0,
  distractingContextSwitches: 0,
  contextStabilityScore: 100,
  workflowTimeline: [], // Array of { domain, category, timestamp, duration }
  idleWarningSent: false,
  distractionWarningSent: false,
};

let bypassedDomains = {}; // domain -> expiry timestamp
let isInitialized = false;
let initPromise = null;

async function ensureInitialized() {
  if (isInitialized) return sessionData;
  if (!initPromise) {
    initPromise = new Promise((resolve) => {
      chrome.storage.local.get(['sessionData'], (result) => {
        if (result && result.sessionData) {
          // Merge structure in case fields are missing
          sessionData = { ...sessionData, ...result.sessionData };
        } else {
          chrome.storage.local.set({ sessionData });
        }
        isInitialized = true;
        resolve(sessionData);
      });
    });
  }
  return initPromise;
}

// Initialize session on install
chrome.runtime.onInstalled.addListener(async () => {
  await ensureInitialized();
  chrome.alarms.create('sync-data', { periodInMinutes: 1 }); // Sync every minute as a fallback
  console.log('MindForge AI Tracker installed');
});

// Helper: Extract domain from URL
function extractDomain(url) {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return 'unknown';
  }
}

// Helper: Filter browser internal pages
function isInternalUrl(urlStr) {
  if (!urlStr) return true;
  try {
    const url = new URL(urlStr);
    const protocol = url.protocol.toLowerCase();
    return (
      protocol === 'chrome:' ||
      protocol === 'chrome-extension:' ||
      protocol === 'edge:' ||
      protocol === 'moz-extension:' ||
      protocol === 'about:' ||
      protocol === 'file:'
    );
  } catch {
    return true;
  }
}

// Helper: Check site type (productive, neutral, distracting)
function getSiteType(domain, settings, category) {
  const cleanDomain = domain.toLowerCase().trim();

  // Load custom user lists if they exist
  if (settings) {
    const prodList = (settings.productiveSites || '').split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean);
    const neutralList = (settings.neutralSites || '').split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean);
    const distractingList = (settings.distractingSites || '').split(/[\n,]/).map(s => s.trim().toLowerCase()).filter(Boolean);

    if (prodList.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) return 'productive';
    if (distractingList.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) return 'distracting';
    if (neutralList.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) return 'neutral';
  }

  // Built-in defaults
  const defaultProductive = [
    'github.com', 'chatgpt.com', 'chat.openai.com', 'claude.ai', 'gemini.google.com',
    'stackoverflow.com', 'stackexchange.com', 'developer.mozilla.org',
    'firebase.google.com', 'react.dev', 'w3schools.com', 'leetcode.com',
    'hackerrank.com', 'geeksforgeeks.org', 'npmjs.com', 'gitlab.com', 'notion.so',
    'figma.com', 'trello.com', 'jira.com', 'linear.app', 'docs.google.com'
  ];

  const defaultDistracting = [
    'facebook.com', 'instagram.com', 'twitter.com', 'x.com', 'reddit.com',
    'netflix.com', 'twitch.tv', 'tiktok.com'
  ];

  if (cleanDomain === 'youtube.com' || cleanDomain.endsWith('.youtube.com')) {
    if (category === 'Learning' || category === 'Research' || category === 'Studying') {
      return 'productive';
    }
    return 'distracting';
  }

  if (defaultProductive.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) return 'productive';
  if (defaultDistracting.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) return 'distracting';

  const defaultNeutral = ['google.com', 'bing.com', 'duckduckgo.com', 'wikipedia.org'];
  if (defaultNeutral.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) return 'neutral';

  return 'neutral';
}

// Helper: Get Workflow Category for context switches
function getDomainCategory(domain) {
  const cleanDomain = domain.toLowerCase().trim();

  const categoryMapping = {
    Development: [
      'github.com', 'gitlab.com', 'bitbucket.org', 'stackoverflow.com',
      'stackexchange.com', 'chatgpt.com', 'chat.openai.com', 'claude.ai',
      'gemini.google.com', 'firebase.google.com', 'react.dev', 'npmjs.com',
      'localhost', 'codepen.io', 'jsfiddle.net', 'codesandbox.io'
    ],
    Learning: [
      'geeksforgeeks.org', 'developer.mozilla.org', 'w3schools.com',
      'leetcode.com', 'hackerrank.com', 'coursera.org', 'udemy.com',
      'edx.org', 'khanacademy.org', 'medium.com', 'dev.to'
    ],
    Communication: [
      'slack.com', 'teams.microsoft.com', 'discord.com', 'gmail.com',
      'mail.google.com', 'outlook.live.com', 'zoom.us'
    ],
    Entertainment: [
      'youtube.com', 'netflix.com', 'instagram.com', 'facebook.com',
      'twitter.com', 'x.com', 'reddit.com', 'twitch.tv', 'spotify.com',
      'tiktok.com'
    ],
    Productivity: [
      'notion.so', 'trello.com', 'jira.com', 'atlassian.net', 'linear.app',
      'docs.google.com', 'drive.google.com', 'figma.com', 'clickup.com',
      'asana.com'
    ],
    Research: [
      'wikipedia.org', 'scholar.google.com', 'researchgate.net', 'arxiv.org',
      'sciencedirect.com', 'google.com', 'bing.com', 'duckduckgo.com'
    ]
  };

  for (const [cat, domains] of Object.entries(categoryMapping)) {
    if (domains.some(site => cleanDomain === site || cleanDomain.endsWith('.' + site))) {
      return cat;
    }
  }
  return 'Productivity';
}

// Helper: Handle category/site transition switching
async function handleDomainSwitch(prevDomain, newDomain) {
  if (!sessionData.focusMode) return;

  const result = await new Promise(r => chrome.storage.local.get(['settings'], r));
  const settings = result?.settings || {};

  const prevCat = prevDomain ? getDomainCategory(prevDomain) : null;
  const newCat = getDomainCategory(newDomain);

  const prevType = prevDomain ? getSiteType(prevDomain, settings, sessionData.category) : null;
  const newType = getSiteType(newDomain, settings, sessionData.category);

  // 1. Update previous timeline duration
  if (sessionData.workflowTimeline.length > 0) {
    const lastItem = sessionData.workflowTimeline[sessionData.workflowTimeline.length - 1];
    if (lastItem.domain === prevDomain) {
      lastItem.duration = Math.round((Date.now() - lastItem.timestamp) / 1000 / 60 * 10) / 10;
    }
  }

  // 2. Add new timeline record if productive or neutral
  if (newType === 'productive' || newType === 'neutral') {
    const lastItem = sessionData.workflowTimeline[sessionData.workflowTimeline.length - 1];
    if (!lastItem || lastItem.domain !== newDomain) {
      sessionData.workflowTimeline.push({
        domain: newDomain,
        category: newCat,
        timestamp: Date.now(),
        duration: 0
      });
    }
  }

  // 3. Count categories switches
  if (prevDomain && prevDomain !== newDomain) {
    if (newType === 'distracting' || newCat === 'Entertainment') {
      sessionData.distractingContextSwitches++;
    } else if (prevCat === newCat) {
      // Switching inside same category = Productive Switch, 0 penalty
      sessionData.productiveContextSwitches++;
    } else {
      // Switching between related productive categories
      sessionData.productiveContextSwitches++;
    }
    // Retain total switches legacy counter for charts compatibility
    sessionData.contextSwitches++;
  }

  // 4. Calculate context stability score
  const totalSwitches = sessionData.productiveContextSwitches + sessionData.distractingContextSwitches;
  if (totalSwitches === 0) {
    sessionData.contextStabilityScore = 100;
  } else {
    // Distractions carry heavy penalty, productive switches carry tiny penalty
    const penalty = (sessionData.distractingContextSwitches * 15) + (sessionData.productiveContextSwitches * 2);
    sessionData.contextStabilityScore = Math.max(0, Math.min(100, 100 - penalty));
  }

  // Keep timeline compact
  if (sessionData.workflowTimeline.length > 30) {
    sessionData.workflowTimeline.shift();
  }
}

// Helper: Match site against distracting/blocked list
function isBlocked(urlStr, blockedList) {
  if (!urlStr || !blockedList) return false;
  try {
    const url = new URL(urlStr);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const hostname = url.hostname.replace('www.', '').toLowerCase();

    // Verify if bypass is active
    for (const [bypassedDomain, expiry] of Object.entries(bypassedDomains)) {
      if (Date.now() < expiry) {
        if (hostname === bypassedDomain || hostname.endsWith('.' + bypassedDomain)) {
          return false;
        }
      }
    }

    return blockedList.some(site => {
      const trimmed = site.trim().toLowerCase();
      if (!trimmed) return false;
      return hostname === trimmed || hostname.endsWith('.' + trimmed);
    });
  } catch {
    return false;
  }
}

// Helper: Check if tab is blocked and redirect/notify if so
async function checkBlockAndNotify(tabId, url) {
  if (!sessionData.focusMode || !url) return false;

  const result = await new Promise(resolve => chrome.storage.local.get(['settings'], resolve));
  const settings = result.settings || {};
  
  // Default blocked sites list is replaced by distracting sites customization
  const blockedStr = settings.distractingSites || "youtube.com\ninstagram.com\nfacebook.com\ntwitter.com\nx.com\nreddit.com\nnetflix.com\ntwitch.tv\ntiktok.com";
  const blockedList = blockedStr.split('\n').map(s => s.trim()).filter(Boolean);

  if (isBlocked(url, blockedList)) {
    const hostname = new URL(url).hostname.replace('www.', '');
    // Redirect to blocked.html confirmation warning page
    chrome.tabs.update(tabId, { url: chrome.runtime.getURL(`blocked.html?url=${encodeURIComponent(url)}&site=${encodeURIComponent(hostname)}`) });

    const notifyEnabled = settings.notifications?.burnoutAlerts !== false;
    if (notifyEnabled) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.svg',
        title: 'Smart Focus Guardian 🎯',
        message: `Bypass warning shown for ${hostname} during focus.`,
        priority: 1
      });
    }
    return true;
  }
  return false;
}

// Track tab activation (tab switch)
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    await ensureInitialized();
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (!tab || !tab.url || isInternalUrl(tab.url)) return;

    // Check blocked websites
    const wasBlocked = await checkBlockAndNotify(activeInfo.tabId, tab.url);
    if (wasBlocked) return;

    const domain = extractDomain(tab.url);

    if (sessionData.activeTab && sessionData.activeTab !== domain) {
      const elapsed = (Date.now() - sessionData.lastActiveTime) / 1000 / 60;
      if (elapsed > 0) {
        sessionData.tabTimes[sessionData.activeTab] =
          (sessionData.tabTimes[sessionData.activeTab] || 0) + elapsed;
      }
      await handleDomainSwitch(sessionData.activeTab, domain);
    } else if (!sessionData.activeTab) {
      await handleDomainSwitch(null, domain);
    }

    if (sessionData.focusMode) {
      sessionData.tabSwitches++;
    }

    sessionData.activeTab = domain;
    sessionData.lastActiveTime = Date.now();
    saveSession();
  } catch (err) {
    console.error("Error in onActivated tracker:", err);
  }
});

// Track URL changes
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  try {
    await ensureInitialized();
    if (changeInfo.url && tab.active) {
      if (isInternalUrl(changeInfo.url)) return;

      // Check blocked websites
      const wasBlocked = await checkBlockAndNotify(tabId, changeInfo.url);
      if (wasBlocked) return;

      const domain = extractDomain(changeInfo.url);
      if (domain !== sessionData.activeTab) {
        const elapsed = (Date.now() - sessionData.lastActiveTime) / 1000 / 60;
        if (sessionData.activeTab && elapsed > 0) {
          sessionData.tabTimes[sessionData.activeTab] =
            (sessionData.tabTimes[sessionData.activeTab] || 0) + elapsed;
        }
        await handleDomainSwitch(sessionData.activeTab, domain);

        sessionData.activeTab = domain;
        sessionData.lastActiveTime = Date.now();
        saveSession();
      }
    }
  } catch (err) {
    console.error("Error in onUpdated tracker:", err);
  }
});

// Track Browser window focus changed
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  try {
    await ensureInitialized();
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
      // Browser window unfocused -> save elapsed active time
      if (sessionData.activeTab) {
        const elapsed = (Date.now() - sessionData.lastActiveTime) / 1000 / 60;
        if (elapsed > 0) {
          sessionData.tabTimes[sessionData.activeTab] =
            (sessionData.tabTimes[sessionData.activeTab] || 0) + elapsed;
        }
      }
      sessionData.lastActiveTime = Date.now();
      saveSession();
    } else {
      // Browser window focused -> resume tracking
      chrome.tabs.query({ active: true, windowId: windowId }, async (tabs) => {
        if (tabs && tabs[0]) {
          const tab = tabs[0];
          if (!tab.url || isInternalUrl(tab.url)) return;
          const wasBlocked = await checkBlockAndNotify(tab.id, tab.url);
          if (wasBlocked) return;

          const domain = extractDomain(tab.url);
          if (sessionData.activeTab && sessionData.activeTab !== domain) {
            await handleDomainSwitch(sessionData.activeTab, domain);
          }
          sessionData.activeTab = domain;
          sessionData.lastActiveTime = Date.now();
          saveSession();
        }
      });
    }
  } catch (err) {
    console.error("Error in onFocusChanged:", err);
  }
});

// Detect idle state (afk)
chrome.idle.onStateChanged.addListener(async (state) => {
  try {
    await ensureInitialized();
    if (state === 'idle' || state === 'locked') {
      if (sessionData.activeTab) {
        const elapsed = (Date.now() - sessionData.lastActiveTime) / 1000 / 60;
        if (elapsed > 0) {
          sessionData.tabTimes[sessionData.activeTab] =
            (sessionData.tabTimes[sessionData.activeTab] || 0) + elapsed;
        }
        sessionData.activeTab = null;
      }
      sessionData.idleStart = Date.now();
      sessionData.lastActiveTime = Date.now();
      saveSession();
    } else if (state === 'active') {
      if (sessionData.idleStart) {
        const elapsedIdle = (Date.now() - sessionData.idleStart) / 1000 / 60;
        if (elapsedIdle > 0) {
          sessionData.idleTime += elapsedIdle;
        }
        sessionData.idleStart = null;
      }

      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs && tabs[0]) {
          const tab = tabs[0];
          if (!tab.url || isInternalUrl(tab.url)) return;
          const wasBlocked = await checkBlockAndNotify(tab.id, tab.url);
          if (wasBlocked) return;

          const domain = extractDomain(tab.url);
          sessionData.activeTab = domain;
          sessionData.lastActiveTime = Date.now();
          saveSession();
        }
      });
    }
  } catch (err) {
    console.error("Error in onStateChanged:", err);
  }
});

// Periodic sync alarm
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'sync-data') {
    await ensureInitialized();
    updateLiveStats();
  }
});

function saveSession() {
  chrome.storage.local.set({ sessionData }, () => {
    updateLiveStats();
  });
}

function updateLiveStats() {
  const data = { ...sessionData };
  const duration = data.sessionStart
    ? Math.round((Date.now() - data.sessionStart) / 1000 / 60)
    : 0;

  // Check for goal completion
  if (data.focusMode && data.targetDuration && duration >= data.targetDuration && !data.completed) {
    sessionData.completed = true;
    data.completed = true;
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.svg',
      title: 'Goal Achieved! 🎉',
      message: `Congratulations! You completed your ${data.targetDuration}-minute ${data.category} focus session.`,
      priority: 2
    });
  }

  // Push notification nudges on too much distraction or idle time
  if (data.focusMode) {
    chrome.storage.local.get(['settings'], (res) => {
      const settings = res.settings || {};
      const notifyEnabled = settings.notifications?.burnoutAlerts !== false;
      if (notifyEnabled) {
        // Distraction Warning (exceeds 4 distracting context switches)
        if (data.distractingContextSwitches >= 4 && !sessionData.distractionWarningSent) {
          sessionData.distractionWarningSent = true;
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.svg',
            title: 'MindForge Nudge 💡',
            message: 'Frequent switches to distracting sites detected. Protect your context stability!',
            priority: 1
          });
        }
        // Idle Warning (exceeds 5 mins idle time)
        if (data.idleTime >= 5 && !sessionData.idleWarningSent) {
          sessionData.idleWarningSent = true;
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.svg',
            title: 'MindForge Inactivity Nudge 💡',
            message: `You have been inactive for ${Math.round(data.idleTime)} minutes. Ready to get back to focus?`,
            priority: 1
          });
        }
      }
    });
  }

  chrome.storage.local.set({
    lastSync: Date.now(),
    syncedData: {
      tabSwitches: data.tabSwitches,
      contextSwitches: data.contextSwitches,
      idleTime: Math.round(data.idleTime),
      topSites: Object.entries(data.tabTimes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([domain, time]) => ({ domain, time: Math.round(time) })),
      sessionDuration: duration,
      activeTab: data.activeTab,
      focusMode: data.focusMode,
      sessionStart: data.sessionStart,
      category: data.category,
      targetDuration: data.targetDuration,
      completed: data.completed,
      productiveContextSwitches: data.productiveContextSwitches,
      distractingContextSwitches: data.distractingContextSwitches,
      contextStabilityScore: data.contextStabilityScore,
      workflowTimeline: data.workflowTimeline
    },
  });
}

// Listen for messages from popup and React dashboard
// Listen for messages from popup and React dashboard
function handleMessage(message, sender, sendResponse) {
  ensureInitialized().then(() => {
    if (message.action === 'ping') {
      sendResponse({ status: 'pong' });
    } else if (message.action === 'startFocus') {
      sessionData.focusMode = true;
      sessionData.sessionStart = Date.now();
      sessionData.tabSwitches = 0;
      sessionData.contextSwitches = 0;
      sessionData.idleTime = 0;
      sessionData.idleStart = null;
      sessionData.tabTimes = {};
      sessionData.activeTab = null;
      sessionData.lastActiveTime = Date.now();
      sessionData.category = message.category || 'Coding';
      sessionData.targetDuration = Number(message.targetDuration) || 25;
      sessionData.completed = false;
      sessionData.productiveContextSwitches = 0;
      sessionData.distractingContextSwitches = 0;
      sessionData.contextStabilityScore = 100;
      sessionData.workflowTimeline = [];
      sessionData.idleWarningSent = false;
      sessionData.distractionWarningSent = false;
      bypassedDomains = {};

      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs && tabs[0]) {
          const tab = tabs[0];
          if (tab.url && !isInternalUrl(tab.url)) {
            await checkBlockAndNotify(tab.id, tab.url);
            const domain = extractDomain(tab.url);
            sessionData.activeTab = domain;
            sessionData.lastActiveTime = Date.now();
            await handleDomainSwitch(null, domain);
          }
        }
        saveSession();
        sendResponse({ status: 'started' });
      });
      return true;

    } else if (message.action === 'stopFocus') {
      if (sessionData.focusMode) {
        sessionData.focusMode = false;

        if (sessionData.activeTab) {
          const elapsed = (Date.now() - sessionData.lastActiveTime) / 1000 / 60;
          if (elapsed > 0) {
            sessionData.tabTimes[sessionData.activeTab] =
              (sessionData.tabTimes[sessionData.activeTab] || 0) + elapsed;
          }
        }

        if (sessionData.idleStart) {
          const elapsedIdle = (Date.now() - sessionData.idleStart) / 1000 / 60;
          if (elapsedIdle > 0) {
            sessionData.idleTime += elapsedIdle;
          }
          sessionData.idleStart = null;
        }

        const duration = Math.round((Date.now() - sessionData.sessionStart) / 1000 / 60);
        const isCompleted = sessionData.completed || duration >= sessionData.targetDuration;

        // NEW context stability metrics
        const deepWorkTime = Math.max(1, duration - Math.round(sessionData.idleTime || 0));

        // Refactored focusScore: no raw tab switches in scoring
        // Start from 100. Apply penalties for distracting switches and idle ratios
        const completionBonus = isCompleted ? 15 : 0;
        const stabilityPenalty = Math.round((100 - sessionData.contextStabilityScore) * 0.4);
        const idlePenalty = Math.min(25, Math.round((sessionData.idleTime / (duration || 1)) * 35));
        const distractionSwitchPenalty = Math.min(25, sessionData.distractingContextSwitches * 6);

        const focusScore = Math.max(0, Math.min(100, 100 - stabilityPenalty - idlePenalty - distractionSwitchPenalty + completionBonus));

        const finishedSession = {
          focusScore,
          deepWorkTime,
          tabSwitches: sessionData.tabSwitches || 0,
          contextSwitches: sessionData.contextSwitches || 0,
          idleTime: Math.round(sessionData.idleTime || 0),
          productivityScore: Math.round(focusScore * 0.95),
          category: sessionData.category || 'Coding',
          targetDuration: sessionData.targetDuration || 25,
          completed: isCompleted,
          productiveContextSwitches: sessionData.productiveContextSwitches || 0,
          distractingContextSwitches: sessionData.distractingContextSwitches || 0,
          contextStabilityScore: sessionData.contextStabilityScore || 100,
          workflowTimeline: sessionData.workflowTimeline || [],
          domainTimes: Object.fromEntries(
            Object.entries(sessionData.tabTimes).map(([dom, t]) => [dom, Math.round(t * 10) / 10])
          ),
          createdAt: Date.now(),
        };

        chrome.storage.local.get(['pendingSessions'], (result) => {
          const list = result.pendingSessions || [];
          list.push(finishedSession);
          chrome.storage.local.set({ pendingSessions: list }, () => {
            // Reset active stats
            sessionData.sessionStart = null;
            sessionData.tabSwitches = 0;
            sessionData.contextSwitches = 0;
            sessionData.idleTime = 0;
            sessionData.idleStart = null;
            sessionData.tabTimes = {};
            sessionData.activeTab = null;
            sessionData.completed = false;
            sessionData.productiveContextSwitches = 0;
            sessionData.distractingContextSwitches = 0;
            sessionData.contextStabilityScore = 100;
            sessionData.workflowTimeline = [];
            sessionData.idleWarningSent = false;
            sessionData.distractionWarningSent = false;
            bypassedDomains = {};
            saveSession();
            sendResponse({ status: 'stopped', data: finishedSession });
          });
        });
      } else {
        sendResponse({ status: 'stopped', data: null });
      }
      return true;

    } else if (message.action === 'getData') {
      sendResponse({ data: sessionData });
    } else if (message.action === 'openWorkspace') {
      const urls = message.urls || [];
      urls.forEach((url) => {
        const fullUrl = url.startsWith("http") ? url : `https://${url}`;
        chrome.tabs.create({ url: fullUrl });
      });
      sendResponse({ status: 'opened' });
    } else if (message.action === 'syncProjects') {
      chrome.storage.local.set({
        projectBrainInfo: message.projectBrainInfo
      }, () => {
        sendResponse({ status: 'synced' });
      });
      return true;
    } else if (message.action === 'getPendingItems') {
      chrome.storage.local.get(['pendingBrainItems', 'pendingSessions'], (result) => {
        sendResponse({
          pendingBrainItems: result.pendingBrainItems || [],
          pendingSessions: result.pendingSessions || []
        });
      });
      return true;
    } else if (message.action === 'clearPendingItems') {
      chrome.storage.local.set({
        pendingBrainItems: [],
        pendingSessions: []
      }, () => {
        sendResponse({ status: 'cleared' });
      });
      return true;
    } else if (message.action === 'allowTemporaryBypass') {
      const domain = message.domain;
      if (domain) {
        bypassedDomains[domain] = Date.now() + 5 * 60 * 1000; // bypass for 5 minutes
        if (sessionData.focusMode) {
          sessionData.distractingContextSwitches++;
          // Recalculate stability score
          const totalSwitches = sessionData.productiveContextSwitches + sessionData.distractingContextSwitches;
          const penalty = (sessionData.distractingContextSwitches * 15) + (sessionData.productiveContextSwitches * 2);
          sessionData.contextStabilityScore = Math.max(0, Math.min(100, 100 - penalty));
          saveSession();
        }
      }
      sendResponse({ status: 'allowed' });
    }
  });
  return true;
}

chrome.runtime.onMessage.addListener(handleMessage);
chrome.runtime.onMessageExternal.addListener(handleMessage);
