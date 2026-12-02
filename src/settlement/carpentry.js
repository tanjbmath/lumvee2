export const sawReward='advanced-carpentry';
export const sawPhases=['saw','sawPick'];
export const sawAssets=['handSaw','woodPlank','woodPlankStack'];
// Existing joinery porch and workbench. Coordinates are local to the building,
// so both the tool contact and output move with the player's layout.
export const sawStation={x:1.34,z:2.03,top:1.48/1.6212997436523438,plankSize:.94,sawSize:.94};
export function sawStroke(elapsed){
  const phase=elapsed/.72*Math.PI*2;
  return .19*Math.sin(phase);
}
export function sawCutProgress(elapsed,duration){
  return Math.max(0,Math.min(1,elapsed/Math.max(.001,duration)));
}
