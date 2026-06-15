import {
  collection, doc, addDoc, setDoc, getDocs, query, where, serverTimestamp, updateDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { addXP, checkAndAwardBrainBadges, checkAndAwardDailyChallenges } from './rewardService';

export async function createProject(uid, name, description) {
  const ref = collection(db, 'projects');
  const docRef = await addDoc(ref, {
    uid,
    name,
    description,
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

export async function getUserProjects(uid) {
  const q = query(collection(db, 'projects'), where('uid', '==', uid));
  const snap = await getDocs(q);
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
  // Sort projects chronologically (newest first) in memory
  list.sort((a, b) => {
    const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt).getTime();
    const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });
  return list;
}

export async function addBrainItem(uid, projectId, itemType, itemData) {
  const ref = collection(db, 'brain_items');
  const docRef = await addDoc(ref, {
    uid,
    projectId,
    type: itemType, // 'decision' | 'resource' | 'note'
    ...itemData,
    createdAt: serverTimestamp()
  });

  // Calculate dynamic XP reward based on category
  let xpAward = 10;
  if (itemType === 'decision') xpAward = 20;
  else if (itemType === 'note') xpAward = 15;

  // Award XP and check for badge progression
  await addXP(uid, xpAward);
  await checkAndAwardBrainBadges(uid);
  await checkAndAwardDailyChallenges(uid);

  return docRef.id;
}

export async function getProjectBrainItems(uid, projectId) {
  const q = query(
    collection(db, 'brain_items'),
    where('uid', '==', uid),
    where('projectId', '==', projectId)
  );
  const snap = await getDocs(q);
  const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  // Sort brain items chronologically (newest first)
  list.sort((a, b) => {
    const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt).getTime();
    const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });
  return list;
}

export async function updateBrainItem(itemId, updatedData) {
  const ref = doc(db, 'brain_items', itemId);
  await updateDoc(ref, {
    ...updatedData,
    edited: true,
    updatedAt: serverTimestamp()
  });
}

export async function getUserBrainItems(uid) {
  const ref = collection(db, 'brain_items');
  const q = query(ref, where('uid', '==', uid));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}


