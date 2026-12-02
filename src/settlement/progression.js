import { sectors, startingBuildings } from './definitions.js';

const districtIds = Object.keys(sectors);
const originalDistricts = new Set(startingBuildings.map(building => building.sector));

export const forestMilestones = [
  { id: 'settlement', title: 'First settlement' },
  { id: 'village', title: 'Woodland village', projects: 4, districts: 3, districtProjects: 1, discoveries: 3 },
  { id: 'township', title: 'Growing township', projects: 11, districts: 5, districtProjects: 1, discoveries: 8 },
  { id: 'town', title: 'Thriving town', projects: 22, districts: 7, districtProjects: 2, discoveries: 15, mature: 3 },
];

export const forestReadiness = {
  title: 'Ready for a new epoch', projects: 40, districts: districtIds.length, districtProjects: 3, discoveries: 22, mature: 5,
};

export const townshipMilestone = forestMilestones.findIndex(stage => stage.id === 'township');
const matureDevelopments = new Set(Object.values(sectors).map(district => district.mature));

function districtProgress(state, id) {
  return state.districts[id].level - 1;
}

function goalsFor(projects, discoveries, mature, state, milestone) {
  const { districtProjects } = milestone;
  const districtCount = districtIds.filter(id => districtProgress(state,id) >= districtProjects).length;
  const districtGoal = districtProjects === 1 ? 'Districts with a finished project' : `Districts with ${districtProjects}+ projects`;
  const goals = [
    { label: 'Finished projects', current: projects, target: milestone.projects },
    { label: districtGoal, current: districtCount, target: milestone.districts },
    { label: 'Different developments', current: discoveries, target: milestone.discoveries },
  ];
  if (milestone.mature) {
    goals.push({ label: 'Township developments', current: mature, target: milestone.mature });
  }
  return goals;
}

const met = goals => goals.every(goal => goal.current >= goal.target);

export function existingMilestone(state) {
  const level = Math.min(...Array.from(originalDistricts,id=>state.districts[id].level));
  if (level >= 4 && state.discoveries.length >= 10) return 3;
  if (level >= 3) return 2;
  if (level >= 2) return 1;
  return 0;
}

export function forestProgress(state) {
  const projects = districtIds.reduce((count,id) => count + districtProgress(state,id),0);
  const discovered = new Set(state.discoveries);
  const mature = [...discovered].filter(kind => matureDevelopments.has(kind)).length;
  const goals = milestone => goalsFor(projects,discovered.size,mature,state,milestone);
  let stageIndex = state.forestMilestoneFloor ?? 0;
  while (stageIndex + 1 < forestMilestones.length && met(goals(forestMilestones[stageIndex + 1]))) stageIndex++;
  const next = forestMilestones[stageIndex + 1] ?? forestReadiness;
  const nextGoals = goals(next);
  return {
    stage: forestMilestones[stageIndex], stageIndex, next, goals: nextGoals, projects,
    ready: next === forestReadiness && met(nextGoals),
  };
}
