import { disclosure, sendPlan } from '../mobile/src/tripRequests';
import { useState } from 'react';
import { addStop, initialPlan, preferences, type BuilderProps } from '../mobile/src/itinerary';

export default function Itinerary({back, chat, existing}: BuilderProps) {
  const [plan, update] = useState(existing ? {...initialPlan, title:existing.title, date:existing.date,
    budget:String(existing.budget), stops:existing.stops, checked:preferences.map(p=>existing.preferences.includes(p))} : initialPlan);

  const [sending, setSending] = useState(false);
  const [notice, show] = useState('');
  async function submit() {
    if (sending) return;
    setSending(true);
    show('');
    try {
      await sendPlan('/api', () => sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') || '', plan, existing?._id);
      if (existing) return back();
      update(initialPlan);
      show('Trip request sent to approved agencies.');
    } catch (error) {
      show(error instanceof Error ? error.message : 'Could not send your trip request.');
    } finally {
      setSending(false);
    }
  }

  function field(key: 'title' | 'date' | 'budget' | 'nextTitle' | 'nextNote', label: string) {
    return <input type={key === 'date' ? 'date' : 'text'} aria-label={label}
      placeholder={label} value={plan[key]} onChange={event => update({...plan, [key]: event.target.value})}/>;
  }

  return <section className="dashboard builder">
    <header><button onClick={back}>← Dashboard</button><span>Custom Itinerary</span></header>
    <div className="plan-scroll">
      <section>
        <div><small>TRIP OVERVIEW</small><h1>Build Your Custom Itinerary</h1></div>
        <label>Trip Name or Region{field('title', 'Trip Name or Region')}</label>
        <div className="plan-pair">
          <label>Start Date{field('date', 'Start Date')}</label>
          <label>Budget (NPR){field('budget', 'Budget (NPR)')}</label>
        </div>
      </section>
      <section>
        <div className="plan-row"><h2>Day-by-Day Plan</h2><span aria-live="polite">{plan.stops.length} {plan.stops.length === 1 ? 'stop' : 'stops'}</span></div>
        {plan.stops.map((stop, i) => <div className="plan-row stop" key={i}>
          <div><strong>{stop.title}</strong><div>{stop.note}</div></div>
          <button aria-label={'Remove ' + stop.title} onClick={() => update({...plan, stops: plan.stops.filter((_, j) => j !== i)})}>×</button>
        </div>)}
        <form onSubmit={event => {event.preventDefault(); update(addStop(plan));}}>
          <strong>Add a Day / Stop</strong>
          {field('nextTitle', 'Day or stop name')}
          <div className="plan-row">{field('nextNote', 'Notes (optional)')}
            <button disabled={!plan.nextTitle.trim()}>+ Add</button>
          </div>
        </form>
      </section>
      <section>
        <h3>Permits &amp; Preferences</h3>
        {preferences.map((text,i) => <label className="preference" key={text}>
          <input type="checkbox" checked={plan.checked[i]} onChange={() => update({...plan, checked: plan.checked.map((v,j) => i === j ? !v : v)})}/>
          {text}
        </label>)}
      </section>
    </div>
    <div className="plan-notice" role="status">{notice || disclosure}</div>
    <footer><button onClick={chat}>Chat</button><button disabled={sending} onClick={submit}>{sending ? 'Sending…' : existing ? 'Save Changes' : 'Send Custom Itinerary'}</button></footer>
  </section>;
}
