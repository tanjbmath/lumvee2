import { inviteCode,normalizeCode,peerId,visitLabel,pack,unpack,frameInterval,intentLimiter } from './visit-protocol.js';
import { readAvatarLook } from './avatar-profile.js';

let library;
function loadPeer(){
  if(window.Peer)return Promise.resolve(window.Peer);
  if(!library)library=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=new URL('../vendor/peerjs-1.5.5.min.js',import.meta.url).href;
    script.onload=()=>window.Peer?resolve(window.Peer):reject(Error('PeerJS unavailable'));
    script.onerror=()=>{script.remove();reject(Error('Could not load PeerJS'));};
    document.head.append(script);
  }).catch(e=>{library=null;throw e;});
  return library;
}
const deadline=20000, approvalDeadline=45000, stale=16000;
export function createVisitSession(hooks,env={}){
  const getPeer=env.loadPeer??loadPeer, now=env.now??(()=>performance.now());
  const bytes=env.randomBytes??(()=>crypto.getRandomValues(new Uint8Array(10)));
  let peer=null,conn=null,role=null,stage='idle',code='',token=0,lastPacket=0,lastSent='',lastSend=0,timer=null,timeout=null;
  let allow=intentLimiter(),pendingAvatar=null,reserveLayout=false;
  const status=()=>({role,stage,code});
  const notify=()=>hooks.status?.(status());
  function clearDeadline(){clearTimeout(timeout);timeout=null;}
  function setDeadline(ms,msg){clearDeadline();timeout=setTimeout(()=>stop(msg),ms);}
  function stop(reason=''){
    const was=role;token++;clearDeadline();clearInterval(timer);timer=null;
    const old=peer,c=conn;peer=conn=null;role=null;stage='idle';code='';lastSent='';lastSend=0;pendingAvatar=null;reserveLayout=false;
    try{c?.close();}catch{}try{old?.destroy();}catch{}
    notify();hooks.ended?.(was,reason);
  }
  function send(type,payload={}){
    if(!conn?.open)return false;
    try{conn.send(pack(type,payload));return true;}catch{stop('Connection lost.');return false;}
  }
  function resetHost(reason=''){
    if(role!=='host')return stop(reason);
    clearDeadline();const c=conn;conn=null;stage='hosting';lastSent='';lastSend=0;pendingAvatar=null;reserveLayout=false;allow=intentLimiter();
    try{c?.close();}catch{}notify();if(reason)hooks.message?.(reason);
  }
  function heartbeat(){
    if(stage!=='connected')return;
    if(now()-lastPacket>stale){role==='host'?resetHost('Visitor disconnected.'):stop('Host disconnected.');return;}
    if(role==='host'){
      try{
        const frame=hooks.scene({reserveLayout});
        const key=JSON.stringify(frame);
        // Throttle scene updates; during a pause send only a periodic heartbeat.
        // Avoid building a queue of outdated scene snapshots on slow connections.
        if((conn?.dataChannel?.bufferedAmount??0)>128000)return;
        if(key!==lastSent||now()-lastSend>2000){
          if(send('scene',{scene:frame})){lastSent=key;lastSend=now();}
        }
      }catch{resetHost('The village is too large to share.');}
    }else if(now()-lastSend>3000){if(send('heartbeat'))lastSend=now();}
  }
  function wire(c,host){
    conn=c;lastPacket=now();allow=intentLimiter();
    const current=()=>conn===c&&!!role;
    c.on('open',()=>{
      if(!current())return;
      if(host){stage='handshake';setDeadline(deadline,'Visitor handshake timed out.');}
      else{stage='waiting';setDeadline(approvalDeadline,'Host approval timed out.');const avatar=readAvatarLook(hooks.avatar?.());send('hello',avatar?{avatar,reserveLayout:1}:{reserveLayout:1});}
      notify();
    });
    c.on('data',raw=>{
      if(!current())return;
      const data=unpack(raw);
      if(!data){host?resetHost('Incompatible visitor.'):stop('Incompatible host.');return;}
      lastPacket=now();
      if(host){
        if(stage==='handshake'&&data.type==='hello'){
          pendingAvatar=readAvatarLook(data.avatar);
          reserveLayout=data.reserveLayout===1;
          stage='approval';setDeadline(approvalDeadline,'Visitor request expired.');notify();hooks.approval?.();return;
        }
        if(stage==='connected'){
          if(data.type==='heartbeat')return;
          if(allow(now()))hooks.intent?.(data);
        }
      }else{
        if(stage==='waiting'&&data.type==='accepted'){
          clearDeadline();stage='connected';notify();lastSend=0;hooks.joined?.(data.guest);return;
        }
        if(data.type==='declined'){stop('Host declined the visit.');return;}
        if(stage==='connected'&&data.type==='scene')hooks.frame?.(data.scene);
      }
    });
    c.on('close',()=>{if(current())host?resetHost('Visitor left.'):stop('Returned home — connection closed.');});
    c.on('error',()=>{if(current())host?resetHost('Visitor connection failed.'):stop('Connection failed.');});
  }
  async function begin(next,requested){
    if(stage!=='idle')return;
    role=next;stage='connecting';code=next==='host'?inviteCode(bytes()):normalizeCode(requested);
    if(!code){stop('Enter a valid 10-character invitation code.');return;}
    const active=++token;notify();setDeadline(deadline,'Connection timed out.');
    try{
      const Peer=await getPeer();
      if(active!==token)return;
      const instance=next==='host'?new Peer(peerId(code),{secure:true}):new Peer({secure:true});
      peer=instance;
      const current=()=>peer===instance&&active===token;
      instance.on('open',()=>{
        if(!current())return;
        if(next==='host'){clearDeadline();stage='hosting';notify();}
        else wire(instance.connect(peerId(code),{label:visitLabel,reliable:true}),false);
      });
      instance.on('connection',c=>{
        if(!current()||role!=='host'||stage!=='hosting'||conn||c.label!==visitLabel){c.close();return;}
        stage='handshake';notify();wire(c,true);setDeadline(deadline,'Visitor connection timed out.');
      });
      instance.on('error',()=>{if(current())stop('Could not connect. Check the invitation code and network.');});
      instance.on('disconnected',()=>{if(current())stop('PeerServer connection lost.');});
      timer=setInterval(heartbeat,frameInterval);
    }catch{if(active===token)stop('Co-op is unavailable on this connection.');}
  }
  function approve(yes){
    if(role!=='host'||stage!=='approval')return false;
    clearDeadline();
    if(!yes){send('declined');resetHost();return true;}
    let guest;
    if(pendingAvatar){
      const seed=Array.from(bytes()).slice(0,4).reduce((n,b)=>((n<<8)|b)>>>0,0);
      guest=hooks.visitorAvatar?.(pendingAvatar,seed);
    }
    // Only the approval carries the cosmetic arrival descriptor. Positions
    // and costume changes never increase ongoing scene-message traffic.
    if(!send('accepted',guest?{guest}:{}))return false;
    stage='connected';lastPacket=now();lastSent='';
    pendingAvatar=null;notify();heartbeat();return true;
  }
  return {status,host:()=>begin('host'),join:code=>begin('visitor',code),approve,stop,
    intent:(type,payload)=>role==='visitor'&&stage==='connected'&&send(type,payload)};
}
