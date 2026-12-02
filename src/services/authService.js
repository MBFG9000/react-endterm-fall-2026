import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth'
import { auth } from './firebase'
import { ensureUserProfile } from './usersService'

/**
 * Plain, serializable user object we keep in Redux.
 * (Firebase's User object has methods, Redux wants plain data.)
 * @typedef {{ uid: string, email: string, displayName: string, createdAt: number|null }} AuthUser
 */

/** @returns {AuthUser | null} */
export function toAuthUser(firebaseUser) {
  if (!firebaseUser) return null
  const created = firebaseUser.metadata?.creationTime
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName || '',
    createdAt: created ? new Date(created).getTime() : null,
  }
}

export async function login(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password)
  return toAuthUser(credential.user)
}

export async function register(name, email, password) {
  const credential = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(credential.user, { displayName: name })
  const user = toAuthUser(credential.user)
  // Private profile document users/{uid} (preferences, teamIds).
  await ensureUserProfile(user)
  // Joining the Demo Workspace happens in workspaceSlice (loadWorkspace) for every login.
  return user
}

export function logout() {
  return signOut(auth)
}

/** Calls `callback(AuthUser | null)` whenever the user signs in or out. Returns unsubscribe. */
export function subscribeToAuthChanges(callback) {
  return onAuthStateChanged(auth, (firebaseUser) => callback(toAuthUser(firebaseUser)))
}

// Firebase error codes are not user friendly — translate the common ones.
const ERROR_MESSAGES = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'This email address is not valid.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password is too weak.',
  'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
  'auth/network-request-failed': 'No internet connection. Please try again.',
}

export function getAuthErrorMessage(error) {
  return ERROR_MESSAGES[error?.code] || 'Something went wrong. Please try again.'
}
