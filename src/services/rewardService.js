import {
  doc, getDoc, updateDoc, serverTimestamp, collection, query, where, getDocs
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getLevelFromXP, BADGES } from '../utils/gamificationEngine';
import toast from 'react-hot-toast';

export async function getRewards(uid) {
  const snap = await getDoc(doc(db, 'rewards', uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateRewards(uid, data) {
  await updateDoc(doc(db, 'rewards', uid), data);
}

export async function addXP(uid, amount) {
  const rewards = await getRewards(uid);
  if (!rewards) return;

  const currentXP = rewards.xp || 0;
  const currentLevel = rewards.level || 1;
  
  const newXP = currentXP + amount;
  const newLevel = getLevelFromXP(newXP);
  const isLevelUp = newLevel > currentLevel;

  const payload = { xp: newXP, level: newLevel };
  await updateDoc(doc(db, 'rewards', uid), payload);

  toast.success(`+${amount} XP Earned! ⚡`);

  if (isLevelUp) {
    toast.success(`Level Up! You reached Level ${newLevel}! 🎉`, {
      icon: '✨',
      duration: 5000,
    });
  }

  return newXP;
}

export async function checkAndAwardBrainBadges(uid) {
  // Delegate to the unified session and brain badges evaluator
  return checkAndAwardSessionBadges(uid);
}

export async function checkAndAwardSessionBadges(uid) {
  try {
    const rewards = await getRewards(uid);
    if (!rewards) return;

    const currentBadges = rewards.badges || [];

    // Fetch user sessions
    const sessionsQ = query(collection(db, 'sessions'), where('uid', '==', uid));
    const sessionsSnap = await getDocs(sessionsQ);
    const sessions = sessionsSnap.docs.map(d => d.data());

    // Fetch user brain items
    const brainQ = query(collection(db, 'brain_items'), where('uid', '==', uid));
    const brainSnap = await getDocs(brainQ);
    const brainItems = brainSnap.docs.map(d => d.data());

    // Calculate dynamic stats
    const totalSessions = sessions.length;
    const totalDeepWorkMinutes = sessions.reduce((sum, s) => sum + (s.deepWorkTime || 0), 0);
    const totalBrainDocs = brainItems.length;
    const totalDecisions = brainItems.filter(b => b.type === 'decision').length;
    const totalResources = brainItems.filter(b => b.type === 'resource').length;
    
    const researchMinutes = sessions
      .filter(s => s.category === 'Research')
      .reduce((sum, s) => sum + (s.deepWorkTime || 0), 0);
      
    const highStabilitySessions = sessions.filter(s => (s.contextStabilityScore || 0) >= 90).length;
    const longestStreak = rewards.longestStreak || 0;
    const perfectSessions = sessions.filter(s => (s.distractingContextSwitches || 0) === 0).length;

    const stats = {
      totalSessions,
      totalDeepWorkMinutes,
      totalBrainDocs,
      totalDecisions,
      totalResources,
      researchMinutes,
      highStabilitySessions,
      longestStreak,
      perfectSessions
    };

    const newBadgeIds = [];
    BADGES.forEach((badge) => {
      if (!currentBadges.includes(badge.id) && badge.condition(stats)) {
        newBadgeIds.push(badge.id);
        toast.success(`Badge Unlocked: ${badge.name} ${badge.icon}! 🎉`, {
          duration: 5000
        });
      }
    });

    if (newBadgeIds.length > 0) {
      const updated = [...currentBadges, ...newBadgeIds];
      await updateDoc(doc(db, 'rewards', uid), { badges: updated });
    }
  } catch (err) {
    console.error("Failed to check and award badges:", err);
  }
}

export async function checkAndAwardDailyChallenges(uid) {
  try {
    const rewards = await getRewards(uid);
    if (!rewards) return;

    // Swedish locale returns standard YYYY-MM-DD in local time
    const todayStr = new Date().toLocaleDateString('sv-SE');
    const claimedToday = rewards.dailyChallengesClaimed?.[todayStr] || [];

    // Query sessions
    const sessionsQ = query(collection(db, 'sessions'), where('uid', '==', uid));
    const sessionsSnap = await getDocs(sessionsQ);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySessions = sessionsSnap.docs
      .map(d => {
        const data = d.data();
        return {
          ...data,
          createdAt: data.createdAt?.seconds ? new Date(data.createdAt.seconds * 1000) : new Date(data.createdAt)
        };
      })
      .filter(s => s.createdAt >= today);

    // Query brain items
    const brainQ = query(collection(db, 'brain_items'), where('uid', '==', uid));
    const brainSnap = await getDocs(brainQ);
    const todayBrainItems = brainSnap.docs
      .map(d => {
        const data = d.data();
        return {
          ...data,
          createdAt: data.createdAt?.seconds ? new Date(data.createdAt.seconds * 1000) : new Date(data.createdAt)
        };
      })
      .filter(b => b.createdAt >= today);

    const todayResources = todayBrainItems.filter(b => b.type === 'resource');
    const todayDecisions = todayBrainItems.filter(b => b.type === 'decision');

    let updatedClaimed = [...claimedToday];
    let xpGranted = 0;

    // 1. Complete 1 focus session (+50 XP)
    if (!claimedToday.includes('focus_session') && todaySessions.length >= 1) {
      updatedClaimed.push('focus_session');
      xpGranted += 50;
      toast.success("Daily Challenge Complete: Complete 1 focus session! +50 XP ⚡");
    }

    // 2. Save 3 resources (+30 XP)
    if (!claimedToday.includes('save_resources') && todayResources.length >= 3) {
      updatedClaimed.push('save_resources');
      xpGranted += 30;
      toast.success("Daily Challenge Complete: Save 3 resources! +30 XP ⚡");
    }

    // 3. Document 1 decision (+40 XP)
    if (!claimedToday.includes('document_decision') && todayDecisions.length >= 1) {
      updatedClaimed.push('document_decision');
      xpGranted += 40;
      toast.success("Daily Challenge Complete: Document 1 decision! +40 XP ⚡");
    }

    if (xpGranted > 0) {
      const currentXP = rewards.xp || 0;
      const currentLevel = rewards.level || 1;
      const newXP = currentXP + xpGranted;
      const newLevel = getLevelFromXP(newXP);
      const isLevelUp = newLevel > currentLevel;

      const payload = {
        xp: newXP,
        level: newLevel,
        dailyChallengesClaimed: {
          ...(rewards.dailyChallengesClaimed || {}),
          [todayStr]: updatedClaimed
        }
      };

      await updateDoc(doc(db, 'rewards', uid), payload);

      if (isLevelUp) {
        toast.success(`Level Up! You reached Level ${newLevel}! 🎉`, {
          icon: '✨',
          duration: 5000,
        });
      }
    }
  } catch (err) {
    console.error("Failed to check daily challenges:", err);
  }
}

export async function addBadge(uid, badgeId) {
  const rewards = await getRewards(uid);
  if (!rewards) return;
  if (rewards.badges?.includes(badgeId)) return;
  const newBadges = [...(rewards.badges || []), badgeId];
  await updateDoc(doc(db, 'rewards', uid), { badges: newBadges });
  return newBadges;
}

export async function updateStreak(uid, streakData) {
  await updateDoc(doc(db, 'rewards', uid), {
    ...streakData,
    lastActiveDate: serverTimestamp(),
  });
}
