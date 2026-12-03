export const millPhases = ['millFeed','millCut','millCollect','millPick'];
export const millStations = { feed:-.87, output:.75, reach:4.24, intake:3.62, outlet:1.92 };
export const millTimes = { feed:1.2, cut:5.6, pick:1.05 };

export function millPoint(pose, side, reach = millStations.reach) {
  const sin = Math.sin(pose.angle), cos = Math.cos(pose.angle);
  return {x:pose.x+cos*side+sin*reach,z:pose.z-sin*side+cos*reach};
}
