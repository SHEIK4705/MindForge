document.addEventListener('DOMContentLoaded', () => {
  const focusBtn = document.getElementById('focus-btn');
  const focusBtnText = document.getElementById('focus-btn-text');
  const focusStatus = document.getElementById('focus-status');
  const focusCard = document.querySelector('.focus-card');
  const tabSwitchesEl = document.getElementById('tab-switches');
  const contextSwitchesEl = document.getElementById('context-switches');
  const liveScoreEl = document.getElementById('live-score');
  const sessionTimeEl = document.getElementById('session-time');
  const idleTimeEl = document.getElementById('idle-time');
  
  const setupSection = document.getElementById('setup-section');
  const trackingSection = document.getElementById('tracking-section');
  const focusCategorySelect = document.getElementById('focus-category');
  const durationSelect = document.getElementById('focus-duration-select');
  const durationCustomInput = document.getElementById('focus-duration-custom');

  const topSitesSection = document.getElementById('top-sites-section');
  const topSitesList = document.getElementById('top-sites-list');
  const openDashboardBtn = document.getElementById('open-dashboard');

  const brainProjectSelect = document.getElementById('brain-project-select');
  const brainTagSelect = document.getElementById('brain-tag-select');
  const saveBrainBtn = document.getElementById('save-brain-btn');

  let isFocusMode = false;
  let timer = null;

  // Load Project Brain synced projects
  function loadProjects() {
    chrome.storage.local.get(['projectBrainInfo'], (result) => {
      if (result.projectBrainInfo?.projects?.length) {
        const info = result.projectBrainInfo;
        brainProjectSelect.innerHTML = '';
        info.projects.forEach(p => {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.textContent = p.name;
          if (p.id === info.selectedProjectId) {
            opt.selected = true;
          }
          brainProjectSelect.appendChild(opt);
        });
        saveBrainBtn.disabled = false;
      } else {
        brainProjectSelect.innerHTML = '<option value="">No active projects</option>';
        saveBrainBtn.disabled = true;
      }
    });
  }

  // Toggle custom duration input field visibility
  durationSelect.addEventListener('change', () => {
    durationCustomInput.style.display = durationSelect.value === 'custom' ? 'block' : 'none';
  });

  // Load current data and projects
  loadData();
  loadProjects();


  focusBtn.addEventListener('click', () => {
    if (isFocusMode) {
      stopFocus();
    } else {
      startFocus();
    }
  });

  if (openDashboardBtn) {
    openDashboardBtn.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: 'https://mind-5b678.firebaseapp.com/#/dashboard' });
    });
  }

  saveBrainBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs[0]) {
        const tab = tabs[0];
        const projectId = brainProjectSelect.value;
        if (!projectId) return;

        // Skip internal chrome/edge schemes
        const urlStr = tab.url || '';
        if (urlStr.startsWith('chrome://') || urlStr.startsWith('edge://') || urlStr.startsWith('chrome-extension://') || urlStr.startsWith('about:') || urlStr.startsWith('moz-extension://')) {
          saveBrainBtn.textContent = 'Cannot Save System Tab';
          saveBrainBtn.style.background = 'linear-gradient(135deg, #ef4444, #f97316)';
          setTimeout(() => {
            saveBrainBtn.textContent = 'Save Tab as Resource';
            saveBrainBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
          }, 2500);
          return;
        }

        const newResource = {
          projectId,
          title: tab.title || 'Untitled Reference',
          url: tab.url,
          tag: brainTagSelect.value || 'bookmark',
          description: 'Saved from browser extension',
          createdAt: Date.now()
        };

        chrome.storage.local.get(['pendingBrainItems'], (res) => {
          const pending = res.pendingBrainItems || [];
          pending.push(newResource);
          chrome.storage.local.set({ pendingBrainItems: pending }, () => {
            saveBrainBtn.textContent = 'Saved!';
            saveBrainBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            setTimeout(() => {
              saveBrainBtn.textContent = 'Save Tab as Resource';
            }, 2000);
          });
        });
      }
    });
  });


  function startFocus() {
    const category = focusCategorySelect.value;
    const durationVal = durationSelect.value;
    let targetDuration = parseInt(durationVal);
    if (durationVal === 'custom') {
      targetDuration = parseInt(durationCustomInput.value) || 30;
    }

    chrome.runtime.sendMessage({
      action: 'startFocus',
      category,
      targetDuration
    }, (response) => {
      if (response?.status === 'started') {
        isFocusMode = true;
        updateUI();
        startTimer();
      }
    });
  }

  function stopFocus() {
    chrome.runtime.sendMessage({ action: 'stopFocus' }, (response) => {
      if (response?.status === 'stopped') {
        isFocusMode = false;
        updateUI();
        clearInterval(timer);
      }
    });
  }

  function loadData() {
    chrome.runtime.sendMessage({ action: 'getData' }, (response) => {
      if (response?.data) {
        const data = response.data;
        isFocusMode = data.focusMode || false;
        tabSwitchesEl.textContent = data.tabSwitches || 0;
        contextSwitchesEl.textContent = data.contextSwitches || 0;
        idleTimeEl.textContent = Math.round(data.idleTime || 0) + 'm';

        // Set inputs if they were active
        if (data.category) focusCategorySelect.value = data.category;
        
        // Calculate live focus score
        const switchesPenalty = (data.tabSwitches || 0) * 1.5;
        const contextPenalty = (data.contextSwitches || 0) * 2;
        const idlePenalty = Math.round((data.idleTime || 0) * 0.5);
        const completionBonus = data.completed ? 15 : 0;
        const liveScore = Math.max(0, Math.min(100, 100 - switchesPenalty - contextPenalty - idlePenalty + completionBonus));
        liveScoreEl.textContent = liveScore;

        if (data.sessionStart) {
          const elapsed = Math.round((Date.now() - data.sessionStart) / 1000 / 60);
          sessionTimeEl.textContent = elapsed + 'm';
        }

        updateUI();
        if (isFocusMode) startTimer();
      }
    });

    // Load synced top sites
    chrome.storage.local.get(['syncedData'], (result) => {
      if (result.syncedData?.topSites?.length) {
        topSitesSection.style.display = 'block';
        topSitesList.innerHTML = '';
        result.syncedData.topSites.forEach((site) => {
          const item = document.createElement('div');
          item.className = 'site-item';
          item.innerHTML = `<span class="domain">${site.domain}</span><span class="time">${site.time}m</span>`;
          topSitesList.appendChild(item);
        });
      }
    });
  }

  function updateUI() {
    if (isFocusMode) {
      focusBtn.classList.add('active');
      focusBtnText.textContent = 'Stop Focus Session';
      focusStatus.textContent = 'ON';
      focusCard.classList.add('active');
      setupSection.style.display = 'none';
      trackingSection.style.display = 'block';
    } else {
      focusBtn.classList.remove('active');
      focusBtnText.textContent = 'Start Focus Session';
      focusStatus.textContent = 'OFF';
      focusCard.classList.remove('active');
      setupSection.style.display = 'block';
      trackingSection.style.display = 'none';
    }
  }

  function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      chrome.runtime.sendMessage({ action: 'getData' }, (response) => {
        if (response?.data) {
          const data = response.data;
          tabSwitchesEl.textContent = data.tabSwitches || 0;
          contextSwitchesEl.textContent = data.contextSwitches || 0;
          idleTimeEl.textContent = Math.round(data.idleTime || 0) + 'm';

          const switchesPenalty = (data.tabSwitches || 0) * 1.5;
          const contextPenalty = (data.contextSwitches || 0) * 2;
          const idlePenalty = Math.round((data.idleTime || 0) * 0.5);
          const completionBonus = data.completed ? 15 : 0;
          const liveScore = Math.max(0, Math.min(100, 100 - switchesPenalty - contextPenalty - idlePenalty + completionBonus));
          liveScoreEl.textContent = liveScore;

          if (data.sessionStart) {
            const elapsed = Math.round((Date.now() - data.sessionStart) / 1000 / 60);
            sessionTimeEl.textContent = elapsed + 'm';
          }
        }
      });
    }, 2000);
  }
});
