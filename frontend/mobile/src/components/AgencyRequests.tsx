import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { API_BASE } from '../api';
import { useState } from 'react';
import { code, filters, proposalDraft, queue, respond, serviceName, submittedAt, travelerInfo, types, type Inbox, type TripRequest } from '../tripRequests';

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
  return <View style={s.stack}>
    <Text style={s.heading}>Custom Trip Requests</Text>
    {!!message && <Text accessibilityLiveRegion="polite" style={s.success}>{message}</Text>}
    <View style={s.row}>{filters.map((label,i)=><Pressable key={label} onPress={()=>setFilter(i)}>
      <Text style={[s.chip,i===filter && s.active]}>{label} ({counts[i]})</Text></Pressable>)}</View>
    <View style={s.row}>{types.map(t=><Pressable key={t} onPress={()=>setType(t)}>
      <Text style={[s.chip,type===t && s.active]}>{t}</Text></Pressable>)}</View>
    <Text style={s.heading}>Incoming Queue ({visible.length})</Text>
    {!!status && <Text>{status}</Text>}
    {visible.map(item=><View key={item._id} style={s.card}>
      <Pressable style={[s.head,current===item && s.selected]} onPress={()=>select(item._id)}>
        <View style={s.row}><Text style={s.small}>{code(item)} · {serviceName(item)}</Text>
          <Text style={item.proposal?s.success:s.pending}>{filters[item.proposal?2:1]}</Text></View>
        <Text style={s.heading}>{item.title}</Text><Text style={s.small}>{travelerInfo(item)}</Text>
      </Pressable>
      {current===item && <Editor key={item.revision} item={item} done={done}/>}
    </View>)}
  </View>;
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
      await respond(API_BASE,()=>SecureStore.getItemAsync('smartTravelToken'),item,draft,declined);
      done(declined);
    } catch (cause) {
      fail(cause instanceof Error ? cause.message : 'Could not update this request.');
    } finally {
      wait(false);
    }
  }
  const route = item.stops.map(stop=>stop.title).join(' → ') || item.title;
  const requirements = [item.service,...item.stops.map(stop=>stop.note && stop.title + ' — ' + stop.note),...item.preferences].filter(Boolean).join(' · ');
  return <View style={s.head}>
    <Text style={s.small}>Pickup / Route</Text><Text>{route}</Text>
    <Text style={s.small}>Traveler Budget</Text><Text style={s.heading}>NPR {item.budget.toLocaleString('en-IN')}</Text>
    <Text style={s.small}>Submitted {submittedAt(item)}</Text>
    <Text style={s.label}>Traveler Requirements</Text><Text>{requirements || 'No additional requirements.'}</Text>
    <Text style={s.label}>Quoted Total (NPR)</Text>
    <TextInput style={s.input} keyboardType="number-pad" value={draft.total} onChangeText={total=>set({...draft,total})}/>
    <Text style={s.label}>Assigned Guide / Vehicle</Text>
    <TextInput style={s.input} maxLength={200} value={draft.assignment} onChangeText={assignment=>set({...draft,assignment})}/>
    <Text style={s.label}>Itinerary &amp; Inclusion Notes</Text>
    <TextInput style={[s.input,{minHeight:80}]} multiline maxLength={3000} value={draft.inclusions} onChangeText={inclusions=>set({...draft,inclusions})}/>
    {!!error && <Text style={s.pending}>{error}</Text>}
    <View style={s.row}>
      <Pressable disabled={busy} onPress={()=>Alert.alert('Decline request?', 'This removes it from your queue and withdraws any proposal.',[
        {text:'Cancel',style:'cancel'},{text:'Decline',style:'destructive',onPress:()=>void save(true)}])}><Text style={s.chip}>Decline</Text></Pressable>
      <Pressable disabled={busy} onPress={()=>void save()}><Text style={[s.chip,s.active]}>{busy?'Saving…':item.proposal?'Update Proposal':'Send Proposal'}</Text></Pressable>
    </View>
  </View>;
}

const s=StyleSheet.create({
  stack:{gap:10,paddingVertical:12},
  row:{flexDirection:'row',flexWrap:'wrap',gap:6,alignItems:'center'},
  chip:{fontSize:11,fontWeight:'600',paddingHorizontal:9,paddingVertical:10,backgroundColor:'#e5ebe7',borderRadius:18,overflow:'hidden',color:'#003629'},
  active:{backgroundColor:'#003629',color:'white'},
  card:{borderRadius:12,borderWidth:1,borderColor:'#ced8d2',backgroundColor:'white',overflow:'hidden'},
  head:{padding:14,gap:7},
  selected:{backgroundColor:'#e4ede7'},
  heading:{fontWeight:'700',fontSize:16,color:'#15261f'},
  small:{fontSize:12,color:'#48584f'},
  label:{fontSize:13,fontWeight:'600',marginTop:6},
  success:{backgroundColor:'#dcfce7',color:'#14532d',fontSize:11,padding:6},
  pending:{backgroundColor:'#fef3c7',color:'#92400e',fontSize:11,padding:6},
  input:{borderRadius:8,borderWidth:1,borderColor:'#ced8d2',backgroundColor:'#f7f8f6',padding:10,color:'#15261f'},
});
