import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Connectivity Test
async function testConnection() {
  try {
    // We try to fetch a dummy doc from the stats collection to verify rules/connectivity
    await getDocFromServer(doc(db, 'place_stats', 'connection_test'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or internet connection.");
    }
  }
}

testConnection();

// Persistent Guest ID Fallback (in case Anonymous Auth is disabled in console)
const getLocalGuestId = () => {
  let id = localStorage.getItem('wonders_guest_id');
  if (!id) {
    id = `guest_${Math.random().toString(36).substring(2, 11)}`;
    localStorage.setItem('wonders_guest_id', id);
  }
  return id;
};

// Anonymous Sign-in helper with Fallback logic
export const ensureAuthenticated = async () => {
  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }
    return { uid: auth.currentUser?.uid || getLocalGuestId(), isGuest: !auth.currentUser };
  } catch (error: any) {
    // This catches "admin-restricted-operation" if Anonymous Auth is disabled in Firebase Console
    console.warn("Firebase Anonymous Auth is disabled. Falling back to Guest Session.", error.message);
    return { uid: getLocalGuestId(), isGuest: true };
  }
};
