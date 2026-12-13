import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDocFromServer, runTransaction } from 'firebase/firestore';
import { auth, database } from './firebase.js';

// Keep these slots aligned with the roster schema in firestore.rules.
export const slots = ['s1','s2','s3','s4'];
const profileIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const familyRef = uid => doc(database,'epochFamilies',uid);
const villageRef = (uid,slot) => doc(familyRef(uid),'villages',slot);
const settingsRef = () => doc(database,'epochSettings','family');
function profileLimit(snapshot) {
  const limit = snapshot.data()?.profileLimit;
  return Number.isInteger(limit) && limit >= 1 && limit <= slots.length ? limit : slots.length;
}

export const observeParent = callback => onAuthStateChanged(auth,callback);
export const signOutParent = () => signOut(auth);
export function signInParent() {
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt:'select_account' });
  return signInWithPopup(auth,google);
}

export async function readFamily(uid) {
  return (await getDocFromServer(familyRef(uid))).data() ?? {};
}

export async function readProfileLimit() {
  return profileLimit(await getDocFromServer(settingsRef()));
}

export function createProfile(uid,name) {
  const id = crypto.randomUUID();
  return runTransaction(database,async transaction => {
    const ref = familyRef(uid);
    const profiles = (await transaction.get(ref)).data() ?? {};
    const limit = profileLimit(await transaction.get(settingsRef()));
    const slot = slots.find(key => !Object.hasOwn(profiles,key));
    if (!slot || Object.keys(profiles).length >= limit) throw new Error(`Your account can have up to ${limit} child profiles.`);
    profiles[slot] = { id,name };
    transaction.set(ref,profiles);
    return profiles;
  });
}

export function editProfile(uid,slot,id,name) {
  return runTransaction(database,async transaction => {
    const ref = familyRef(uid);
    const profiles = (await transaction.get(ref)).data() ?? {};
    if (profiles[slot]?.id !== id) throw new Error('This profile is no longer available. Refresh the list to continue.');
    if (name === null) {
      transaction.delete(villageRef(uid,slot));
      delete profiles[slot];
    } else profiles[slot] = { id,name };
    transaction.set(ref,profiles);
    return profiles;
  });
}

export async function openVillage(slot,id) {
  if (!slots.includes(slot) || !profileIdPattern.test(id ?? '')) throw new Error('Choose a child profile in the Family lodge.');
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in as a parent to open this village.');
  const profile = (await readFamily(uid))[slot];
  if (profile?.id !== id) throw new Error('This child profile is unavailable for the signed-in account.');
  const ref = villageRef(uid,slot);
  const saved = (await getDocFromServer(ref)).data();
  return {
    uid, id, name:profile.name,
    encoded:saved?.encoded ?? null,
    savedAt:saved?.savedAt ?? null,
    revision:saved?.revision ?? 0,
    token:saved?.token ?? null,
    commit(baseRevision,token,encoded) {
      return runTransaction(database,async transaction => {
        const latest = (await transaction.get(ref)).data();
        if (latest?.id === id && latest.token === token) return { revision:latest.revision,savedAt:latest.savedAt ?? null };
        if ((latest && latest.id !== id) || (latest?.revision ?? 0) !== baseRevision) return null;
        const revision = baseRevision + 1;
        const savedAt = Date.now();
        transaction.set(ref,{ id,revision,token,encoded,savedAt });
        return { revision,savedAt };
      });
    },
  };
}
