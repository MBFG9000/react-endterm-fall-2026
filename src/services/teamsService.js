import {
  collection,
  doc,
  query,
  where,
  writeBatch,
  updateDoc,
  arrayUnion,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import { readDoc, readDocs, docToObject, assertOnline } from './firestoreUtils'
import { addTeamToProfile } from './usersService'
import * as cache from './cache'

/**
 * teams/{teamId}
 * @typedef {Object} Team
 * @property {string} id
 * @property {string} name
 * @property {string} key           prefix for task keys, e.g. 'WEB' -> 'WEB-42'
 * @property {string} ownerId
 * @property {boolean} isPublic     true only for the Demo Workspace
 * @property {Object<string, {role: 'owner'|'admin'|'member', name: string, avatarUrl: string}>} members
 * @property {string[]} memberIds   same uids as `members` — arrays can be queried with array-contains
 * @property {number} taskCounter   last used task number
 * @property {string} [inviteCode]  code other users can join with (private teams)
 * @property {number} createdAt
 *
 * inviteCodes/{code} -> { teamId }   (get allowed, list denied)
 */

const teamsCol = collection(db, 'teams')

/** Members map -> sorted array, handy for selects and lists. */
export function getMemberList(team) {
  if (!team?.members) return []
  return Object.entries(team.members)
    .map(([uid, info]) => ({ uid, ...info }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function getMemberName(team, uid) {
  if (!uid) return '—'
  return team?.members?.[uid]?.name || 'Unknown user'
}

export async function getMyTeams(uid) {
  const { snapshot } = await readDocs(query(teamsCol, where('memberIds', 'array-contains', uid)))
  return snapshot.docs.map(docToObject)
}

export async function getPublicTeams() {
  const { snapshot } = await readDocs(query(teamsCol, where('isPublic', '==', true)))
  return snapshot.docs.map(docToObject)
}

export function getTeamById(teamId) {
  return cache.cached(`team:${teamId}`, async () => {
    const { snapshot } = await readDoc(doc(db, 'teams', teamId))
    return snapshot.exists() ? docToObject(snapshot) : null
  })
}

// Firestore update that adds ONE member (me) — exactly what the security rules allow.
function selfJoinUpdate(user, extra = {}) {
  return {
    [`members.${user.uid}`]: { role: 'member', name: user.displayName || user.email, avatarUrl: '', ...extra },
    memberIds: arrayUnion(user.uid),
  }
}

/**
 * Adds the user to every public team (the Demo Workspace) they are not in yet.
 * Called on every sign-in, so new users can try everything immediately.
 */
export async function ensureDemoMembership(user) {
  if (!navigator.onLine) return
  const publicTeams = await getPublicTeams()
  for (const team of publicTeams) {
    if (!team.memberIds.includes(user.uid)) {
      await updateDoc(doc(db, 'teams', team.id), selfJoinUpdate(user))
      await addTeamToProfile(user.uid, team.id)
    }
  }
}

function randomCode(length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no 0/O/1/I — easier to type
  let code = ''
  const values = crypto.getRandomValues(new Uint32Array(length))
  for (const value of values) code += chars[value % chars.length]
  return code
}

/** Creates a team (I become the owner) and its invite code in one batch. */
export async function createTeam(user, { name, key }) {
  assertOnline()
  const teamRef = doc(teamsCol) // generates an id
  const inviteCode = randomCode()
  const batch = writeBatch(db)
  batch.set(teamRef, {
    name: name.trim(),
    key: key.trim().toUpperCase(),
    ownerId: user.uid,
    isPublic: false,
    members: { [user.uid]: { role: 'owner', name: user.displayName || user.email, avatarUrl: '' } },
    memberIds: [user.uid],
    taskCounter: 0,
    inviteCode,
    createdAt: serverTimestamp(),
  })
  batch.set(doc(db, 'inviteCodes', inviteCode), { teamId: teamRef.id })
  await batch.commit()
  await addTeamToProfile(user.uid, teamRef.id)
  cache.invalidate('team')
  return teamRef.id
}

/** Joins a team with an invite code. Returns the teamId. */
export async function joinByCode(user, rawCode, myTeamIds = []) {
  assertOnline()
  const code = rawCode.trim().toUpperCase()
  const { snapshot } = await readDoc(doc(db, 'inviteCodes', code))
  if (!snapshot.exists()) throw new Error('This invite code is not valid.')
  const { teamId } = snapshot.data()
  if (myTeamIds.includes(teamId)) throw new Error('You are already a member of this team.')
  // joinCode is checked by the security rules against inviteCodes/{code}.
  await updateDoc(doc(db, 'teams', teamId), selfJoinUpdate(user, { joinCode: code }))
  await addTeamToProfile(user.uid, teamId)
  cache.invalidate('team')
  return teamId
}
