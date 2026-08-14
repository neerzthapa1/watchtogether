import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User as FirebaseUser, 
  onAuthStateChanged, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInAnonymously,
  signOut, 
  updateProfile 
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  loading: boolean;
  registerWithEmail: (email: string, pass: string, name: string, photoURL?: string) => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfileInfo: (name: string, photoURL: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fUser) => {
      setFirebaseUser(fUser);
      if (fUser) {
        try {
          const userRef = doc(db, 'users', fUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            setCurrentUser(userSnap.data() as UserProfile);
          } else {
            // Fallback profile if record not found in Firestore
            const defaultPhoto = fUser.photoURL || PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)];
            const newProfile: UserProfile = {
              uid: fUser.uid,
              displayName: fUser.displayName || fUser.email?.split('@')[0] || 'Movie Fan',
              email: fUser.email || '',
              photoURL: defaultPhoto,
              createdAt: Date.now(),
            };
            await setDoc(userRef, newProfile);
            setCurrentUser(newProfile);
          }
        } catch (err) {
          console.warn('Firestore user fetch failed, using memory auth state', err);
          const defaultPhoto = fUser.photoURL || PRESET_AVATARS[0];
          setCurrentUser({
            uid: fUser.uid,
            displayName: fUser.displayName || fUser.email?.split('@')[0] || 'User',
            email: fUser.email || '',
            photoURL: defaultPhoto,
            createdAt: Date.now(),
          });
        }
      } else {
        // Check local demo profile fallback
        const savedDemoUser = localStorage.getItem('watchtogether_demo_user');
        if (savedDemoUser) {
          try {
            setCurrentUser(JSON.parse(savedDemoUser));
          } catch {
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const registerWithEmail = async (email: string, pass: string, name: string, photoURL?: string) => {
    setLoading(true);
    const selectedPhoto = photoURL || PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)];
    try {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, {
          displayName: name,
          photoURL: selectedPhoto
        });

        const profile: UserProfile = {
          uid: cred.user.uid,
          displayName: name,
          email: email,
          photoURL: selectedPhoto,
          createdAt: Date.now()
        };

        try {
          await setDoc(doc(db, 'users', cred.user.uid), profile);
        } catch (err) {
          console.warn('Error saving user profile to Firestore:', err);
        }

        setCurrentUser(profile);
      } catch (firebaseErr: any) {
        if (firebaseErr.code === 'auth/operation-not-allowed') {
          console.warn('Firebase Email/Password auth is disabled. Falling back to Guest mode.');
          let anonUid = '';
          try {
            const anonCred = await signInAnonymously(auth);
            anonUid = anonCred.user.uid;
            await updateProfile(anonCred.user, { displayName: name, photoURL: selectedPhoto });
          } catch {
            anonUid = 'usr_' + Math.random().toString(36).substring(2, 9);
          }
          const profile: UserProfile = {
            uid: anonUid,
            displayName: name,
            email: email,
            photoURL: selectedPhoto,
            createdAt: Date.now()
          };
          localStorage.setItem('watchtogether_demo_user', JSON.stringify(profile));
          setCurrentUser(profile);
          return;
        }
        throw firebaseErr;
      }
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      try {
        await signInWithEmailAndPassword(auth, email, pass);
      } catch (firebaseErr: any) {
        if (firebaseErr.code === 'auth/operation-not-allowed') {
          console.warn('Firebase Email/Password auth is disabled. Falling back to Guest mode.');
          let anonUid = '';
          try {
            const anonCred = await signInAnonymously(auth);
            anonUid = anonCred.user.uid;
          } catch {
            anonUid = 'usr_' + Math.random().toString(36).substring(2, 9);
          }
          const nameFromEmail = email.split('@')[0] || 'Movie Fan';
          const displayName = nameFromEmail.charAt(0).toUpperCase() + nameFromEmail.slice(1);
          const profile: UserProfile = {
            uid: anonUid,
            displayName: displayName,
            email: email,
            photoURL: PRESET_AVATARS[0],
            createdAt: Date.now()
          };
          localStorage.setItem('watchtogether_demo_user', JSON.stringify(profile));
          setCurrentUser(profile);
          return;
        }
        throw firebaseErr;
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      localStorage.removeItem('watchtogether_demo_user');
      try {
        await signOut(auth);
      } catch (e) {
        console.warn('SignOut error ignored:', e);
      }
      setCurrentUser(null);
      setFirebaseUser(null);
    } finally {
      setLoading(false);
    }
  };

  const updateProfileInfo = async (name: string, photoURL: string) => {
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: name, photoURL });
    }
    if (currentUser) {
      const updated = { ...currentUser, displayName: name, photoURL };
      setCurrentUser(updated);
      localStorage.setItem('watchtogether_demo_user', JSON.stringify(updated));
      try {
        await setDoc(doc(db, 'users', currentUser.uid), updated, { merge: true });
      } catch (e) {
        console.warn('Failed to sync profile update to firestore:', e);
      }
    }
  };

  return (
    <AuthContext.Provider value={{
      firebaseUser,
      currentUser,
      loading,
      registerWithEmail,
      loginWithEmail,
      logout,
      updateProfileInfo
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
