/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        const userData = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || userDoc.data()?.name || '',
          photoURL: firebaseUser.photoURL || '',
          ...userDoc.data(),
        };
        setUser(userData);
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ currentUser: userData });
        }
      } else {
        setUser(null);
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.remove(['currentUser']);
        }
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function signup(name, email, password) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      name,
      email,
      photoURL: '',
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'rewards', cred.user.uid), {
      uid: cred.user.uid,
      xp: 0,
      level: 1,
      badges: [],
      currentStreak: 0,
      longestStreak: 0,
      weeklyStreak: 0,
      lastActiveDate: null,
    });
    return cred.user;
  }

  async function login(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }



  async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    
    const userDocRef = doc(db, 'users', cred.user.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      await setDoc(userDocRef, {
        uid: cred.user.uid,
        name: cred.user.displayName || 'Google User',
        email: cred.user.email,
        photoURL: cred.user.photoURL || '',
        createdAt: serverTimestamp(),
      });
      
      const rewardsDocRef = doc(db, 'rewards', cred.user.uid);
      const rewardsDoc = await getDoc(rewardsDocRef);
      if (!rewardsDoc.exists()) {
        await setDoc(rewardsDocRef, {
          uid: cred.user.uid,
          xp: 0,
          level: 1,
          badges: [],
          currentStreak: 0,
          longestStreak: 0,
          weeklyStreak: 0,
          lastActiveDate: null,
        });
      }
    }
    return cred.user;
  }

  async function logout() {
    await signOut(auth);
  }

  const value = { user, loading, signup, login, logout, loginWithGoogle };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
