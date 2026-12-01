// Actions that can run above a fixed seated pelvis/leg pose.
export const seatedActions = [1,2,4,5,6,7,8,9,10,11,12,13,14,16,17,18,19,21,22,23,24,25,26,37,40,41,42,43,44,46,47];
export function postureAction(action, posture) {
  return posture === 'seated' && !seatedActions.includes(action) ? 1 : action;
}
