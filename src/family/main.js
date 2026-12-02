import './style.css';
import '../toy-ui.css';
import { fillSymbols, symbol } from '../settlement/icons.js';
import { createProfile, editProfile, observeParent, readFamily, readProfileLimit, signInParent, signOutParent, slots } from './profiles.js';

const el = id => document.getElementById(id);
const loginView = el('sign-in-view'), profilesView = el('profiles-view'), status = el('account-status');
const editor = el('profile-editor'), nickname = el('nickname');
const saveButton = el('save-profile'), removeButton = el('remove-profile'), editorStatus = el('editor-status');

let parent = null, profiles = null, editing = null, deleting = false, saving = false;
let maxProfiles = slots.length;

fillSymbols();

function message(target,text) {
  target.textContent = text;
  target.hidden = !text;
}

function authMessage(error) {
  switch (error.code) {
    case 'auth/popup-closed-by-user': return 'Sign-in was closed. You can try again.';
    case 'auth/popup-blocked': return 'Allow pop-ups for Lumvee, then try again.';
    case 'auth/unauthorized-domain': return 'Google sign-in is unavailable on this address.';
    case 'auth/operation-not-allowed': return 'Google sign-in is awaiting setup.';
    default: return 'Couldn’t sign in. Check your connection and try again.';
  }
}

async function loadProfiles() {
  const account = parent;
  if (!account) return;
  profiles = null;
  paintProfiles();
  el('reload-profiles').hidden = true;
  message(status,'Loading child profiles…');
  try {
    const [result,limit] = await Promise.all([readFamily(account.uid),readProfileLimit()]);
    if (parent !== account) return;
    profiles = result;
    maxProfiles = limit;
    paintProfiles();
    message(status,'');
  } catch {
    if (parent !== account) return;
    message(status,'Couldn’t load child profiles. Please try again.');
    el('reload-profiles').hidden = false;
  }
}

const emblems = ['leaf','wheat','compass','sun'];

function paintProfiles() {
  const list = el('profile-list');
  list.replaceChildren();
  el('add-profile').hidden = !profiles || Object.keys(profiles).length >= maxProfiles;
  if (!profiles) return;
  if (!Object.keys(profiles).length) {
    const empty = document.createElement('p');
    empty.className = 'empty-profiles';
    empty.textContent = 'Add a child to start their first village.';
    list.append(empty);
  }
  for (const [index,slot] of slots.entries()) {
    const profile = profiles[slot];
    if (!profile) continue;
    const card = document.createElement('article');
    card.className = 'profile-card';
    card.innerHTML = `<a class="profile-village"><span class="profile-emblem">${symbol(emblems[index])}</span>
      <strong></strong><span class="profile-arrow">${symbol('arrow')}</span></a>
      <button type="button" class="edit-profile">${symbol('edit')}</button>`;
    card.style.setProperty('--emblem', ['#d7e5b9','#f4df9f','#c8e1dc','#eecfad'][index]);
    const village = card.querySelector('a');
    village.href = './index.html?' + new URLSearchParams({ slot,profile:profile.id });
    village.setAttribute('aria-label',`Play as ${profile.name}`);
    card.querySelector('strong').textContent = profile.name;
    const edit = card.querySelector('button');
    edit.setAttribute('aria-label',`Manage ${profile.name}`);
    edit.addEventListener('click',() => openEditor(slot));
    list.append(card);
  }
}

function openEditor(slot = null) {
  if (!profiles || saving) return;
  editing = slot ? { slot,...profiles[slot] } : null;
  deleting = false;
  el('editor-title').textContent = editing ? 'Rename profile' : 'Add child profile';
  el('editor-copy').hidden = true;
  el('nickname-label').hidden = nickname.hidden = false;
  nickname.value = editing?.name ?? '';
  nickname.required = true;
  removeButton.hidden = !editing;
  saveButton.textContent = editing ? 'Save name' : 'Create profile';
  saveButton.classList.remove('destructive');
  message(editorStatus,'');
  editor.showModal();
  nickname.focus();
}

el('sign-in').addEventListener('click',async event => {
  const button = event.currentTarget;
  button.disabled = true;
  message(status,'Opening Google sign-in…');
  try { await signInParent(); }
  catch (error) { message(status,authMessage(error)); }
  finally { button.disabled = false; }
});

el('sign-out').addEventListener('click',async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try { await signOutParent(); }
  catch { message(status,'Couldn’t sign out. Please try again.'); }
  finally { button.disabled = false; }
});

el('reload-profiles').addEventListener('click',loadProfiles);
el('add-profile').addEventListener('click',() => openEditor());
el('cancel-editor').addEventListener('click',() => editor.close());
editor.addEventListener('cancel',event => { if (saving) event.preventDefault(); });
removeButton.addEventListener('click',() => {
  deleting = true;
  el('editor-title').textContent = 'Delete this child profile?';
  message(el('editor-copy'),`This permanently deletes ${editing.name}’s village and progress.`);
  nickname.required = false;
  el('nickname-label').hidden = nickname.hidden = true;
  removeButton.hidden = true;
  saveButton.textContent = 'Delete profile';
  saveButton.classList.add('destructive');
  el('cancel-editor').focus();
});

el('profile-form').addEventListener('submit',async event => {
  event.preventDefault();
  if (!parent || saving) return;
  const name = deleting ? null : nickname.value.trim();
  if (name === '') {
    message(editorStatus,'Enter a nickname.');
    nickname.focus();
    return;
  }
  const account = parent;
  const cancel = el('cancel-editor');
  saving = saveButton.disabled = cancel.disabled = removeButton.disabled = true;
  message(editorStatus,deleting ? 'Deleting profile…' : 'Saving profile…');
  try {
    const updated = editing ? await editProfile(account.uid,editing.slot,editing.id,name)
      : await createProfile(account.uid,name);
    if (parent !== account) return;
    editor.close();
    profiles = updated;
    paintProfiles();
    const buttons = el('profile-list').querySelectorAll('a');
    (el('add-profile').hidden ? buttons[buttons.length - 1] : el('add-profile'))?.focus();
  } catch (error) {
    if (parent !== account) return;
    message(editorStatus,error.code ? 'Couldn’t save the profile. Check your connection and try again.' : error.message);
  } finally {
    saving = saveButton.disabled = cancel.disabled = removeButton.disabled = false;
  }
});

observeParent(user => {
  parent = user;
  editor.close();
  loginView.hidden = Boolean(user);
  profilesView.hidden = !user;
  el('lodge-intro').textContent = user ? 'Choose who’s playing today.'
    : 'Sign in as a parent to give each child a village of their own.';
  if (user) void loadProfiles();
  else {
    profiles = null;
    paintProfiles();
    message(status,'');
  }
});
