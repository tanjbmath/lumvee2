import { createVisitSession } from './visit-network.js';
import { allowedIntent, publicScene, gateway, decodeScene, createVisitWalk, visitWalkKey } from './visit-protocol.js';
import { symbol } from './icons.js';

export function bindVisits({root,view,state,village,dialog,setDialog,notice,canAct,wakeSector,wakeCitizen,onVisit,getAvatar}){
  const el=id=>document.getElementById(id),gate=el('visit-gateway'),sessionButton=el('visit-session'),approval=el('visit-approval'),overlay=el('visit-overlay'),frame=el('visit-frame');
  let visiting=false,remote=null,ready=false,menuOpen=false,remoteGuest=null;
  let guest=null,guestWalk=null,guestLayout='';
  const underlying=Array.from(root.children).filter(node=>node!==overlay);
  function tell(text){notice(text,4500);}
  function forward(){
    if(ready&&remote&&frame.contentWindow)frame.contentWindow.postMessage({channel:'lumvee-visit-local',type:'scene',scene:remote},location.origin);
  }
  function status(info){
    if((info.role!=='host'||info.stage!=='connected')&&guest){
      guest=guestWalk=null;guestLayout='';
      view.setVisitorAvatar(null);
    }
    sessionButton.hidden=info.role!=='host';
    sessionButton.title=info.stage==='connected'?'Visitor connected':'Private invitation';
    sessionButton.setAttribute('aria-label',sessionButton.title);
    sessionButton.innerHTML=symbol('family')+(info.stage==='connected'?' <b>1</b>':'');
    approval.hidden=info.stage!=='approval';
    if(menuOpen&&dialog.open&&el('visit-status')){
      el('visit-status').textContent=info.stage==='hosting'?'Invitation ready — share the code with a friend.':info.stage==='connected'?'Friend connected.':info.stage==='waiting'?'Waiting for host approval…':info.stage==='connecting'||info.stage==='handshake'?'Connecting…':info.stage==='approval'?'A visitor is requesting access.':'Choose Host or Join.';
      el('visit-code-display').textContent=info.role==='host'&&info.stage!=='connecting'?info.code:'';
      el('visit-host').disabled=info.stage!=='idle';el('visit-join').disabled=info.stage!=='idle';
      el('visit-code').disabled=info.stage!=='idle';
      el('visit-stop').hidden=info.stage==='idle';
    }
  }
  function stopVisitor(){
    if(!visiting)return;
    visiting=false;ready=false;remote=remoteGuest=null;overlay.hidden=true;
    frame.removeAttribute('src');
    for(const node of underlying)node.inert=false;
    onVisit(false);
    gate.focus({preventScroll:true});
  }
  const session=createVisitSession({
    status,message:tell,
    approval(){if(menuOpen&&dialog.open)dialog.close();},
    avatar:getAvatar,
    visitorAvatar(cosmetics,seed){return guest={cosmetics,seed,startedAt:state.time};},
    scene(options){
      if(guest){
        const key=visitWalkKey(state);
        if(key!==guestLayout){guestLayout=key;guestWalk=createVisitWalk(state,guest);}
      }
      return publicScene(state,village,canAct(),options);
    },
    intent(data){
      if(!canAct())return;
      const action=allowedIntent(data,village);
      if(action?.type==='wake-sector')wakeSector(action.sector);
      if(action?.type==='wake-citizen')wakeCitizen(action.person);
    },
    joined(arrival){
      if(dialog.open)dialog.close();
      visiting=true;ready=false;remote=null;remoteGuest=arrival;onVisit(true);
      for(const node of underlying)node.inert=true;
      overlay.hidden=false;frame.src='./visit.html';
      el('visit-return').focus({preventScroll:true});
    },
    frame(data){
      if(!visiting)return;
      const decoded=decodeScene({...data,guest:remoteGuest});
      if(!decoded){session.stop('Invalid village data.');return;}
      // Forward only the validated cosmetic descriptor to the local iframe.
      remote={...data,guest:decoded.guest};forward();
    },
    ended(role,reason){stopVisitor();if(reason)tell(reason);},
  });
  function open(){
    if(visiting||!canAct())return;
    menuOpen=true;
    setDialog(`<h2 id="dialog-title">Visit a friend</h2><p>Private invitations only. Your friend must approve the visit.</p>
      <p id="visit-status" role="status"></p><output id="visit-code-display" class="visit-code-display"></output>
      <button id="visit-host" class="primary-btn" type="button">${symbol('home')} Host</button>
      <div class="visit-join-row"><input id="visit-code" maxlength="12" autocapitalize="characters" autocomplete="off" aria-label="Friend invitation code" placeholder="Invitation code"><button id="visit-join" class="primary-btn" type="button">Join</button></div>
      <button id="visit-stop" class="text-btn" type="button" hidden>End invitation / visit</button>`);
    el('visit-host').onclick=()=>void session.host();
    el('visit-join').onclick=()=>void session.join(el('visit-code').value);
    el('visit-stop').onclick=()=>session.stop('Invitation closed.');
    status(session.status());
  }
  gate.onclick=open;sessionButton.onclick=open;
  el('visit-accept').onclick=()=>session.approve(true);
  el('visit-decline').onclick=()=>session.approve(false);
  el('visit-return').onclick=()=>session.stop('Returned home.');
  dialog.addEventListener('close',()=>{menuOpen=false;});
  window.addEventListener('message',event=>{
    if(!visiting||event.source!==frame.contentWindow||event.origin!==location.origin||event.data?.channel!=='lumvee-visit-local')return;
    const data=event.data;
    if(data.type==='ready'){ready=true;forward();}
    if(data.type==='return'||data.type==='failed')session.stop(data.type==='failed'?'The visit could not be loaded.':'Returned home.');
    if(data.type==='intent'){
      const {action,payload}=data;
      if(action==='wake-sector'&&typeof payload?.sector==='string')session.intent(action,{sector:payload.sector});
      if(action==='wake-citizen'&&typeof payload?.id==='string')session.intent(action,{id:payload.id});
    }
  });
  window.addEventListener('pagehide',()=>session.stop());
  return {get visiting(){return visiting;},stop:()=>session.stop(),labels(){
    if(guestWalk)view.setVisitorAvatar(guestWalk(state.time,canAct()));
    const p=view.project(gateway.x,gateway.z,1.4);
    gate.hidden=visiting||!p.visible||!canAct();
    if(!gate.hidden)gate.style.transform='translate3d('+Math.round(p.x)+'px,'+Math.round(p.y)+'px,0)';
  }};
}
