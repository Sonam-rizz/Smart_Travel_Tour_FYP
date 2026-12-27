export const preferences = [
  'Restricted Area & Conservation Permits (RAP/MCAP)',
  'Private Scorpio 4WD to Trailhead',
  'Vegetarian / Special Meal Plan',
];

export const initialPlan = {
  title: '',
  date: '',
  budget: '',
  stops: [] as { title: string; note: string }[],
  nextTitle: '',
  nextNote: '',
  checked: preferences.map(() => false),
};

export type Plan = typeof initialPlan;
export type BuilderProps = {
  existing?: import('./tripRequests').TripRequest;
  back: () => void;
  chat: () => void;
};

export function addStop(plan: Plan): Plan {
  const title = plan.nextTitle.trim();
  if (!title) return plan;
  const note = plan.nextNote.trim();
  return {...plan, stops: [...plan.stops, {title, note}], nextTitle: '', nextNote: ''};
}
