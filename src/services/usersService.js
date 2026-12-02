import { doc, setDoc, arrayUnion, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { readDoc, docToObject, assertOnline } from './firestoreUtils'
import { DEFAULT_PAGE_SIZE } from '../utils/constants'

/**
 * users/{uid} — PRIVATE profile (only the owner can read/write, see firestore.rules).
 * @typedef {Object} UserProfile
 * @property {string} displayName
 * @property {string} email
 * @property {string} avatarUrl
 * @property {number} createdAt        ms
 * @property {string[]} teamIds
 * @property {{ theme: 'light'|'dark', pageSize: number }} preferences
 */

const userRef = (uid) => doc(db, 'users', uid)

/** Creates (or completes) the profile document. Safe to call more than once. */
export async function ensureUserProfile(user) {
  const { snapshot } = await readDoc(userRef(user.uid))
  if (snapshot.exists()) return docToObject(snapshot)
  const profile = {
    displayName: user.displayName || '',
    email: user.email,
    avatarUrl: '',
    createdAt: serverTimestamp(),
    teamIds: [],
    // No theme here: a new account keeps the theme this browser already uses (light/dark/OS).
    preferences: { pageSize: DEFAULT_PAGE_SIZE },
  }
  await setDoc(userRef(user.uid), profile)
  return { id: user.uid, ...profile, createdAt: Date.now() }
}

export async function getUserProfile(uid) {
  const { snapshot } = await readDoc(userRef(uid))
  return snapshot.exists() ? docToObject(snapshot) : null
}

export async function savePreferences(uid, preferences) {
  assertOnline()
  // merge: true keeps the other fields (and the other preference keys) as they are.
  await setDoc(userRef(uid), { preferences }, { merge: true })
}

export async function addTeamToProfile(uid, teamId) {
  await setDoc(userRef(uid), { teamIds: arrayUnion(teamId) }, { merge: true })
}
