import {newSettlement,decodeSettlement} from '../../src/settlement/simulation.js';
import {eraModel} from '../../src/settlement/building-eras.js';
import {tuning} from '../../src/settlement/definitions.js';
import {snapshot} from '../modern/fixture.js';

// Lightly built preview so the scene is visible. Medieval farm events need
// one genuinely completed medieval site beyond the untagged starter field.
export function townShowFixture(era='forest'){
  const setup=newSettlement();
  if(era==='medieval')setup.buildings.push(snapshot('medieval').buildings.find(p=>p.kind==='mill'));
  if(era!=='forest')for(const p of setup.buildings){
    const candidate={...p,era};if(eraModel(candidate))p.era=era;
  }
  setup.time=tuning.dayLength*2+.24*tuning.dayLength;
  return decodeSettlement(JSON.stringify(setup));
}
