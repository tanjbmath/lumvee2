import { entrance } from './layout.js';

export const smithYard = state => state.buildings.find(p=>p.kind==='smithYard' && p.sector==='industry');
// Shared local anchor: the anvil is centered in the yard; the worker approaches
// the unobstructed front edge, walks to the work point, then exits the same way.
export const smithPoint = pose => entrance(pose,-.42);
export const smithPhases = ['smithTravel','smithApproach','smithStrike','smithPick','smithExit','smithCarry','smithDrop'];
export const smithLocalPhases = ['smithApproach','smithStrike','smithPick','smithExit'];
export const smithPayload = phase => ['smithExit','smithCarry','smithDrop'].includes(phase);
