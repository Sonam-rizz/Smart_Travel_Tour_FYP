import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { API_BASE } from '../api';
import { useEffect, useRef, useState } from 'react';
import { blankRequest, disclosure, quickDraft, saveQuick, services, summary, watchRequests, type Inbox, type TripRequest } from '../tripRequests';

const token = () => SecureStore.getItemAsync('smartTravelToken');

export default function Requests({edit}: {edit: (item:TripRequest) => void}) {
  const [form, set] = useState(blankRequest);
  const [inbox, receive] = useState<Inbox>();
  const [busy, sending] = useState(false);
  const [message, notify] = useState('');
  const [revision, reload] = useState(0);
  useEffect(() => watchRequests(API_BASE, token, receive, '/mine'), [revision]);

  async function submit() {
    if (busy) return;
    sending(true);
    notify('');
    try {
      await saveQuick(API_BASE, token, form);
      set(blankRequest);
      reload(n => n + 1);
      notify(form.id ? 'Request updated.' : 'Request sent to approved agencies.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Unable to send request.');
    } finally {
      sending(false);
    }
  }

  const status = !inbox ? 'Loading requests…' : inbox.message || (!inbox.requests.length ? 'No requests yet.' : '');
  const action = busy ? 'Sending…' : form.id ? 'Save Changes' : 'Send Request to Agencies';
  const feed = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [open, toggle] = useState(false);
  function field(key:'title'|'travelers'|'budget', label:string) {
    return <View style={key==='title'?s.field:s.half}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={s.input} value={form[key]} maxLength={key==='title'?150:16}
        placeholder={key==='title'?'e.g., Rara Lake 5D Jeep Tour':''} placeholderTextColor="#73817b"
        keyboardType={key==='title'?'default':'number-pad'} onChangeText={v=>set({...form,[key]:v})}/>
    </View>;
  }
  return <>
    <View style={s.header}>
      <Text style={s.brand}>SMART TRAVEL NEPAL</Text>
      <Text style={s.title}>Custom Trip Requests</Text>
      <Text style={s.body}>Send your itinerary to verified agencies and review proposals.</Text>
    </View>
    <ScrollView ref={feed} style={s.scroll} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={s.card}>
        <Text style={s.heading}>{form.id?'Edit Request':'New Custom Request'}</Text>
        {field('title','Destination or Route')}
        <View style={s.row}>{field('travelers','Travelers')}{field('budget','Budget (NPR)')}</View>
        <Text style={s.label}>Service Type</Text>
        <Pressable style={[s.row,s.input]} accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>toggle(!open)}>
          <Text style={s.body}>{form.service || 'Choose service type'}</Text><Text>▾</Text>
        </Pressable>
        {open && services.map(service=><Pressable key={service} style={s.input} onPress={()=>{set({...form,service});toggle(false);}}>
          <Text style={s.label}>{service}</Text>
        </Pressable>)}
        <Text style={s.body}>{disclosure}</Text>
        <Pressable style={s.send} disabled={busy} onPress={submit}><Text style={s.white}>{action}</Text></Pressable>
        {!!form.id && <Pressable onPress={()=>set(blankRequest)}><Text style={s.label}>Cancel</Text></Pressable>}
        {!!message && <Text accessibilityLiveRegion="polite" style={s.label}>{message}</Text>}
      </View>
      {!!status && <Text style={s.body}>{status}</Text>}
      {inbox?.requests.map(item=><View key={item._id} style={s.card}>
        <View style={s.row}><Text style={s.body}>REQ-{item._id.slice(-6).toUpperCase()}</Text><Text style={s.badge}>{item.proposals?.length ? 'Quote Ready' : 'Awaiting Quote'}</Text></View>
        <Text style={s.heading}>{item.title}</Text>
        <Text style={s.body}>{summary(item)}</Text>
        {item.proposals?.map((p,i)=><View key={i} style={{backgroundColor:'#eff8f2',padding:12,gap:5,borderRadius:10}}>
          <Text style={s.label}>From {p.agency}</Text>
          <Text style={s.heading}>Agency Quote · NPR {p.total.toLocaleString('en-IN')}</Text>
          <Text style={s.body}>Guide / Vehicle · {p.assignment}</Text>
          <Text style={s.body}>{p.inclusions}</Text>
        </View>)}
        {!!item.proposals?.length && <Text style={s.body}>Saving changes clears existing quotes.</Text>}
        <View style={[s.row,s.footer]}>
          <View style={s.field}><Text style={s.body}>Target Budget</Text><Text style={s.heading}>NPR {item.budget.toLocaleString('en-IN')}</Text></View>
          <Pressable style={s.edit} disabled={busy} onPress={()=>{
            if (!item.service) return edit(item);
            notify('');
            toggle(false);
            set(quickDraft(item));
            feed.current?.scrollTo({y:0});
          }}><Text style={s.label}>Edit Plan</Text></Pressable>
        </View>
      </View>)}
    </ScrollView>
  </>;
}

const border = {borderColor:'#ced8d2',borderWidth:1};
const s = StyleSheet.create({
  header:{padding:16,gap:4,borderBottomWidth:1,borderColor:border.borderColor},
  brand:{color:'#003629',fontSize:11,letterSpacing:1,fontWeight:'700'},
  title:{fontSize:22,fontWeight:'700',color:'#14231e'},
  scroll:{flex:1,backgroundColor:'#f9faf7'},
  content:{padding:16,gap:16},
  card:{...border,borderRadius:12,backgroundColor:'white',padding:16,gap:10},
  heading:{fontSize:18,fontWeight:'600',color:'#10291f'},
  field:{flexShrink:1,gap:4},
  half:{flex:1,gap:4},
  row:{flexDirection:'row',gap:8,justifyContent:'space-between',alignItems:'center'},
  input:{...border,borderRadius:8,backgroundColor:'#f3f4f1',paddingHorizontal:11,paddingVertical:9,minHeight:40,color:'#14231e'},
  label:{fontSize:13,fontWeight:'600',color:'#10291f'},
  body:{fontSize:12,lineHeight:17,color:'#48584f'},
  send:{padding:12,alignItems:'center',backgroundColor:'#003629',borderRadius:24},
  white:{fontWeight:'600',fontSize:13,color:'white'},
  badge:{backgroundColor:'#eceeeb',fontSize:11,color:'#425249',borderRadius:14,overflow:'hidden',paddingHorizontal:10,paddingVertical:4},
  footer:{borderTopWidth:1,borderColor:border.borderColor,paddingTop:10},
  edit:{...border,paddingHorizontal:12,paddingVertical:9,borderRadius:20,backgroundColor:'#f3f4f1'},
});
