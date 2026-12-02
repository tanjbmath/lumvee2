import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const emulator = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === 'true'
  && ['localhost','127.0.0.1'].includes(location.hostname);

const app = initializeApp(emulator ? { projectId:'demo-lumvee-epochs', apiKey:'demo-key', authDomain:'localhost' } : {
  apiKey: 'AIzaSyAKwsiWnMJiDuOLz1ZZy6dtcgniZfbuBLM',
  authDomain: 'lumvee-epochs.firebaseapp.com',
  projectId: 'lumvee-epochs',
  storageBucket: 'lumvee-epochs.firebasestorage.app',
  messagingSenderId: '513011569057',
  appId: '1:513011569057:web:f825c5f7679d01cdccfbe0',
});

export const auth = getAuth(app);
export const database = getFirestore(app);

if (emulator) {
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{ disableWarnings:true });
  connectFirestoreEmulator(database,'127.0.0.1',8086);
}
