import { useState } from 'react';
import { code, filters, proposalDraft, queue, respond, serviceName, submittedAt, travelerInfo, types, type Inbox, type TripRequest } from '../mobile/src/tripRequests';

type Props = {inbox?:Inbox; refresh:()=>void};

export default function AgencyRequests({inbox,refresh}:Props) {
  const [filter,setFilter] = useState(0);
  const [type,setType] = useState(types[0]);
  const [selected,select] = useState('');
  const [message,notify] = useState('');
  const {counts,visible,current} = queue(inbox?.requests || [],filter,type,selected);
  const status = !inbox ? 'Loading requests…' : inbox.message || (!visible.length ? 'No requests match the current filters.' : '');
  function done(declined:boolean) {
    notify(declined ? 'Request removed from your queue.' : 'Proposal sent to the traveler.');
    refresh();
  }
  return <div className="aq">
    {message && <div role="status" className="aq-banner">{message}<button onClick={()=>notify('')}>Dismiss</button></div>}
    <div className="aq-toolbar">
      <div>{filters.map((label,i)=><button key={label} aria-pressed={filter===i} onClick={()=>setFilter(i)}>{label} ({counts[i]})</button>)}</div>
      <label>Service <select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
    </div>
    <div className="aq-columns">
      <section>
        <header><h2>Incoming Queue</h2>Showing {visible.length} requests</header>
        {status && <p>{status}</p>}
        {visible.map(item=><button key={item._id} className="aq-row" aria-pressed={item===current} onClick={()=>select(item._id)}>
          <span><code>{code(item)} · {serviceName(item)}</code><strong>{item.title}</strong>{travelerInfo(item)}</span>
          <b className={item.proposal?'quoted':''}>{filters[item.proposal?2:1]}</b>
        </button>)}
      </section>
      {current && <Editor key={current._id+'-'+current.revision} item={current} done={done}/>}
    </div>
  </div>;
}

function Editor({item,done}:{item:TripRequest; done:(declined:boolean)=>void}) {
  const [draft,set] = useState(()=>proposalDraft(item));
  const [busy,wait] = useState(false);
  const [error,fail] = useState('');
  async function save(declined=false) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      await respond('/api',()=>sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '',item,draft,declined);
      done(declined);
    } catch (cause) {
      fail(cause instanceof Error ? cause.message : 'Could not update this request.');
    } finally {
      wait(false);
    }
  }
  const route = item.stops.map(stop=>stop.title).join(' → ') || item.title;
  const requirements = [item.service,...item.stops.map(stop=>stop.note && stop.title + ' — ' + stop.note),...item.preferences].filter(Boolean).join(' · ');
  return <form onSubmit={e=>{e.preventDefault();void save();}}>
    <header><div><code>{code(item)} · {serviceName(item)}</code><h2>{item.title}</h2>{travelerInfo(item)}</div>
      <b className={item.proposal?'quoted':''}>{filters[item.proposal?2:1]}</b>
    </header>
    <dl>
      <div><dt>Pickup / Route</dt><dd>{route}</dd></div>
      <div><dt>Traveler Budget</dt><dd>NPR {item.budget.toLocaleString('en-IN')}</dd></div>
      <div><dt>Submitted</dt><dd>{submittedAt(item)}</dd></div>
    </dl>
    <aside><strong>Traveler Requirements</strong><div>{requirements || 'No additional requirements.'}</div></aside>
    <div className="aq-fields">
      <label>Quoted Total (NPR)<input required inputMode="numeric" value={draft.total} onChange={e=>set({...draft,total:e.target.value})}/></label>
      <label>Assigned Guide / Vehicle<input required maxLength={200} value={draft.assignment} onChange={e=>set({...draft,assignment:e.target.value})}/></label>
    </div>
    <label>Itinerary &amp; Inclusion Notes<textarea required rows={4} maxLength={3000} value={draft.inclusions} onChange={e=>set({...draft,inclusions:e.target.value})}/></label>
    {error && <p role="alert">{error}</p>}
    <footer>
      <button type="button" disabled={busy} onClick={()=>{if(window.confirm('Remove this request from your queue and withdraw any existing proposal?')) void save(true);}}>Decline</button>
      <button disabled={busy}>{busy?'Saving…':item.proposal?'Update Proposal':'Send Proposal'}</button>
    </footer>
  </form>;
}
