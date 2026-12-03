import * as THREE from 'three';
import {assetObject} from '../view/models.js';

// Points in the source props, not normalized guesses at the item's center:
// the mug's positive-X handle opening and the journal's lower outside edge.
const styles = Object.freeze({
  wardrobeLantern:{anchor:[0,.817,0],rotation:[0,.17,0]},
  mug:{anchor:[.281,.010,0],rotation:[0,0,0]},
  openJournal:{anchor:[.405,-.297,-.005],rotation:[-.24,-.19,-.08]},
});

export function bindAvatarGrip(root,socket,asset,model,size){
  const style=styles[model];
  if(!socket||!asset||!style)return null;
  const held=assetObject(asset,size);
  held.name='avatar-handheld';
  socket.add(held);
  const anchor=new THREE.Vector3(
    style.anchor[0]-asset.center.x,
    style.anchor[1]-asset.bounds.min.y,
    style.anchor[2]-asset.center.z,
  ).multiplyScalar(held.scale.x);
  const tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(...style.rotation));
  const socketSpin=new THREE.Quaternion(),rootSpin=new THREE.Quaternion();
  function update(){
    // Anchor exactly at the animated grip. Keep the mug upright and the book
    // at a reading angle without dragging either prop out of the hand.
    socket.getWorldQuaternion(socketSpin);
    root.getWorldQuaternion(rootSpin);
    held.quaternion.copy(socketSpin).invert().multiply(rootSpin).multiply(tilt);
    held.position.copy(anchor).applyQuaternion(held.quaternion).negate();
  }
  return {held,update};
}
