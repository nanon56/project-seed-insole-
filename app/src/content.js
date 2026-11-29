import { activities } from './data/mock.js';
import { lowestPart } from './data/score.js';

// English source strings; the Thai lives in i18n/th.js keyed by these.
export const PART = { activity: 'Activity', steadiness: 'Walking steadiness', balance: 'Left–right balance', posture: 'Foot posture' };
export const PART_TAG = { activity: 'measured', steadiness: 'estimated', balance: 'measured', posture: 'estimated' };
export const PART_ABOUT = {
  activity: 'Steps and active minutes compared with your goals.',
  steadiness: 'How regular your step timing is while you walk.',
  balance: 'How evenly your weight is shared between your feet.',
  posture: 'How evenly each foot lands, from heel to toe and inner to outer edge.',
};
export const PART_METRIC = { activity: 'steps', steadiness: 'evenness', balance: 'balance', posture: 'posture' };
export const ZONE = { green: 'In your green zone', building: 'Building up', boost: 'Needs a boost' };
export const TYPE = { walking: 'Walking', mobility: 'Mobility', balance: 'Balance', strength: 'Strength' };
export const TYPE_ICON = { walking: 'walking', mobility: 'mobility', balance: 'balance', strength: 'strength' };
export const INTENSITY = { gentle: 'Gentle', light: 'Light', moderate: 'Moderate' };

export const byId = (id) => activities.find((a) => a.id === id);

// Today's plan: the activity for the weakest score part, a walk if steps are short, then anything added.
export function todaysPlan(score, today, goals, added) {
  const low = lowestPart(score.parts);
  const ids = [activities.find((a) => a.raises === low).id];
  ids.push(today.steps < goals.steps ? 'brisk-walk' : 'heel-toe');
  if (low === 'activity') ids.push('heel-toe');
  return [...new Set([...ids, ...added])].map(byId);
}

export function whyText(a, today, goals, l, num) {
  if (a.id !== 'brisk-walk') return l(a.why);
  const left = goals.steps - today.steps;
  return left > 0 ? l(a.why).replace('{left}', num(Math.ceil(left / 10) * 10)) : l(a.whyMet);
}

export const WEEKDAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEKDAY_1 = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const dayMonth = (iso, lang) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${(lang === 'th' ? MONTHS_TH : MONTHS)[m - 1]}`;
};
export const hm = (min, t) => (min >= 60 ? t('{h} h {m} min', { h: Math.floor(min / 60), m: min % 60 }) : t('{m} min', { m: min }));
