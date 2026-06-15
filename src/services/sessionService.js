import {
  collection, addDoc, getDocs, query, where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export async function addSession(uid, sessionData) {
  return addDoc(collection(db, 'sessions'), {
    uid,
    ...sessionData,
    createdAt: sessionData.createdAt || new Date(),
  });
}

export async function getUserSessions(uid, limitCount = 30) {
  const q = query(
    collection(db, 'sessions'),
    where('uid', '==', uid)
  );
  const snap = await getDocs(q);
  const sessions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Sort by createdAt descending in memory
  sessions.sort((a, b) => {
    const timeA = a.createdAt?.seconds 
      ? a.createdAt.seconds * 1000 
      : (a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime());
    const timeB = b.createdAt?.seconds 
      ? b.createdAt.seconds * 1000 
      : (b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime());
    return timeB - timeA;
  });

  return sessions.slice(0, limitCount);
}

export async function getTodaySessions(uid) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const q = query(
    collection(db, 'sessions'),
    where('uid', '==', uid)
  );
  const snap = await getDocs(q);
  const sessions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Filter today's sessions in memory
  const todaySessions = sessions.filter((s) => {
    const d = s.createdAt?.seconds 
      ? new Date(s.createdAt.seconds * 1000) 
      : (s.createdAt instanceof Date ? s.createdAt : new Date(s.createdAt));
    return d >= today;
  });

  // Sort by createdAt descending in memory
  todaySessions.sort((a, b) => {
    const timeA = a.createdAt?.seconds 
      ? a.createdAt.seconds * 1000 
      : (a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime());
    const timeB = b.createdAt?.seconds 
      ? b.createdAt.seconds * 1000 
      : (b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime());
    return timeB - timeA;
  });

  return todaySessions;
}
