import { addStop, preferences, type Plan } from './itinerary';

export type Proposal = {agency:string; total:number; assignment:string; inclusions:string};
export type TripRequest = Pick<Plan, 'title' | 'date' | 'stops'> & {
  _id: string;
  revision?: number;
  createdAt: string;
  proposal?: Proposal;
  proposals?: Proposal[];
  traveler?: {fullName: string};
  budget: number;
  service?: string;
  travelers?: number;
  preferences: string[];
};

export type Inbox = {requests: TripRequest[]; message?: string};
export const disclosure = 'All approved agencies will see your name and trip details.';
type Token = () => string | Promise<string | null>;

async function request(base: string, token: Token, body?: string, path = '') {
  const response = await fetch(base + '/trip-requests' + path, {
    method: body ? 'POST' : 'GET',
    headers: {Authorization: 'Bearer ' + await token(), 'Content-Type':'application/json'},
    body,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Could not access trip requests.');
  return data;
}

export async function sendPlan(base: string, token: Token, plan: Plan, id?: string) {
  if (!plan.nextTitle.trim() && plan.nextNote.trim()) throw new Error('Enter a stop name for your notes.');
  const budget = plan.budget.trim();
  if (!/^\d+(,\d{3})*$/.test(budget)) throw new Error('Enter your budget in whole NPR.');
  const result = await request(base, token, JSON.stringify({
    title:plan.title, date:plan.date.trim(), budget:Number(budget.replace(/,/g,'')),
    stops:addStop(plan).stops, preferences:preferences.filter((_,i) => plan.checked[i]),
  }), id ? '/' + id : '');
  if (!result.id) throw new Error('Submission could not be confirmed.');
}

export function watchRequests(base: string, token: Token, update: (inbox: Inbox) => void, path = '') {
  let active = true;
  let timer: ReturnType<typeof setTimeout>;
  async function refresh() {
    try {
      const data = await request(base, token, undefined, path);
      if (active) update({requests:data.requests});
    } catch (error) {
      if (active) update({requests:[], message:error instanceof Error ? error.message : 'Unable to load requests.'});
    }
    if (active) timer = setTimeout(refresh, 15000);
  }
  void refresh();
  return () => {active = false; clearTimeout(timer);};
}

export const services = ['Tour Package + 4WD Transport','Tour Package Only','4WD / Bus Transport Only'];
export const blankRequest = {title:'', travelers:'', budget:'', service:'', id:''};
export function quickDraft(item: TripRequest) {
  return {title:item.title, travelers:String(item.travelers), budget:String(item.budget), service:item.service || '', id:item._id};
}

export async function saveQuick(base: string, token: Token, form: typeof blankRequest) {
  if (!form.title.trim()) throw new Error('Enter a destination or route.');
  if (!/^\d+$/.test(form.travelers) || +form.travelers < 1 || +form.travelers > 15) throw new Error('Enter 1 to 15 travelers.');
  if (!/^\d+(,\d{3})*$/.test(form.budget.trim())) throw new Error('Enter a budget in whole NPR.');
  if (!form.service) throw new Error('Choose a service type.');
  const result = await request(base, token, JSON.stringify({
    title:form.title.trim(), travelers:+form.travelers, service:form.service,
    budget:Number(form.budget.replace(/,/g,'')), date:'', stops:[], preferences:[],
  }), form.id ? '/' + form.id : '');
  if (!result.id) throw new Error('Could not confirm submission.');
}

export function summary(item: TripRequest) {
  return item.service ? item.travelers + (item.travelers === 1 ? ' traveler' : ' travelers') + ' · ' + item.service
    : [item.date, ...item.stops.map(stop => stop.title), ...item.preferences].join(' · ');
}

export const filters = ['All Requests', 'Needs Proposal', 'Proposal Sent'];
export const types = ['All Services', 'Tour Package', 'Transportation'];
export const code = (item:TripRequest) => 'REQ-' + item._id.slice(-6).toUpperCase();
export const serviceName = (item:TripRequest) => item.service === services[2] ? types[2] : item.service === services[0] ? 'Tour + 4WD' : types[1];
export const travelerInfo = (item:TripRequest) => [item.traveler?.fullName || 'Traveler',
  item.travelers && item.travelers + (item.travelers === 1 ? ' traveler' : ' travelers'),item.date].filter(Boolean).join(' · ');
export function queue(items:TripRequest[], filter:number, type:string, selected:string) {
  const open = items.filter(item=>!item.proposal).length;
  const visible = items.filter(item=>(!filter || (item.proposal ? 2 : 1) === filter)
    && (type===types[0] || item.service===services[0] || serviceName(item)===type));
  return {counts:[items.length,open,items.length-open],visible,current:visible.find(item=>item._id===selected) || visible[0]};
}

export function proposalDraft(item:TripRequest) {
  return {total:String(item.proposal?.total || ''),assignment:item.proposal?.assignment || '',inclusions:item.proposal?.inclusions || ''};
}

export async function respond(base:string,token:Token,item:TripRequest,draft:ReturnType<typeof proposalDraft>,declined:boolean) {
  if (!declined && !/^\d+(,\d{3})*$/.test(draft.total.trim())) throw new Error('Enter the quote in whole NPR.');
  await request(base,token,JSON.stringify({...draft,total:Number(draft.total.replace(/,/g,'')),declined,revision:item.revision || 0}),
    '/' + item._id + '/response');
}

export function submittedAt(item: TripRequest) {
  const date = new Date(item.createdAt);
  return Number.isFinite(date.valueOf()) ? date.toLocaleString('en-GB') : 'Date unavailable';
}
