import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer, getDocsFromServer, getFirestore, setDoc, terminate, writeBatch } from 'firebase/firestore';

const host = process.env.FIRESTORE_EMULATOR_HOST;

test('family rules isolate parents, limit profiles and protect saved villages', { skip:!host }, async t => {
  const [hostname,port] = host.split(':');
  assert.ok(['127.0.0.1','localhost'].includes(hostname) && Number(port) > 0);
  const uid = randomUUID();
  const id = randomUUID(), secondId = randomUUID();
  const profile = { id,name:'Fern' };
  const second = { id:secondId,name:'Willow' };
  const checkpoint = { id,revision:1,token:randomUUID(),encoded:'{"version":6}' };
  const denied = promise => assert.rejects(promise,{ code:'permission-denied' });

  function client(parent, provider = 'google.com') {
    const app = initializeApp({ projectId:'demo-lumvee-epochs', apiKey:'demo-key' },randomUUID());
    const db = getFirestore(app);
    const mockUserToken = parent ? { sub:parent,firebase:{ sign_in_provider:provider } } : undefined;
    connectFirestoreEmulator(db,hostname,Number(port),{ mockUserToken });
    t.after(async () => { await terminate(db); await deleteApp(app); });
    return db;
  }

  const parent = client(uid), other = client(randomUUID()), guest = client(), password = client(uid,'password');
  const family = db => doc(db,'epochFamilies',uid);
  const village = (db,slot = 's1') => doc(family(db),'villages',slot);
  const settings = doc(parent,'epochSettings','family');
  assert.equal((await getDocFromServer(settings)).exists(),false);
  await denied(setDoc(settings,{profileLimit:4}));
  await denied(getDocsFromServer(collection(guest,'epochFamilies')));
  await denied(setDoc(family(other),{s1:profile}));
  await denied(setDoc(family(password),{s1:profile}));
  await denied(setDoc(family(parent),{s1:{...profile,name:'   '}}));
  await setDoc(family(parent),{s1:profile,s2:second});
  assert.deepEqual((await getDocFromServer(family(parent))).data(),{s1:profile,s2:second});
  assert.equal((await getDocFromServer(village(parent))).exists(),false);
  await denied(getDocFromServer(family(other)));
  await denied(getDocFromServer(family(guest)));
  await denied(setDoc(family(parent),{s1:profile,s2:profile}));
  await denied(setDoc(family(parent),{s1:profile,s2:second,s5:{id:randomUUID(),name:'Spruce'}}));
  await denied(setDoc(family(parent),{s1:{...profile,name:42},s2:second}));
  await denied(setDoc(family(parent),{s1:{...profile,role:'admin'},s2:second}));
  await denied(setDoc(village(parent,'s3'),checkpoint));
  await denied(setDoc(village(parent),{...checkpoint,id:secondId}));
  await denied(setDoc(village(parent),{...checkpoint,revision:2}));
  await setDoc(village(parent),checkpoint);
  await denied(getDocFromServer(village(other)));
  await denied(setDoc(village(other),checkpoint));
  await denied(setDoc(village(parent),{...checkpoint,revision:2,encoded:'x'.repeat(250001)}));
  await denied(setDoc(village(parent),{...checkpoint,token:randomUUID()}));
  await denied(setDoc(village(parent),{...checkpoint,revision:3,token:randomUUID()}));
  const newer = {...checkpoint,revision:2,token:randomUUID(),encoded:'{"version":6,"gold":34}'};
  await setDoc(village(parent),newer);
  await denied(setDoc(village(parent),{...checkpoint,revision:2,token:randomUUID()}));
  await denied(deleteDoc(village(parent)));
  await denied(setDoc(family(parent),{s2:second}));
  await setDoc(family(parent),{s1:{id,name:'New name'},s2:second});
  assert.deepEqual((await getDocFromServer(village(parent))).data(),newer);
  const deletion = writeBatch(parent);
  deletion.set(family(parent),{s2:second});
  deletion.delete(village(parent));
  await deletion.commit();
  await denied(getDocFromServer(village(parent)));
  assert.equal((await getDocFromServer(village(parent,'s2'))).exists(),false);
  await setDoc(family(parent),{s1:{id:randomUUID(),name:'Clover'},s2:second});
  await denied(setDoc(village(parent),checkpoint));
});
