// Firebase is removed from the project as per user request for a client-side only experience.
export const db = null;
export const auth = null;
export const googleProvider = null;
export const signInWithPopup = () => {};
export const signOut = () => {};
export const onAuthStateChanged = () => () => {};
export const collection = () => {};
export const addDoc = () => {};
export const query = () => {};
export const where = () => {};
export const onSnapshot = () => () => {};
export const serverTimestamp = () => {};
export const doc = () => {};
export const setDoc = () => {};
export const getDoc = () => ({ exists: () => false });
export const handleFirestoreError = () => {};
export const updateDoc = () => {};
export const increment = () => {};
export const getDocs = () => ({ empty: true, docs: [] });
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}
