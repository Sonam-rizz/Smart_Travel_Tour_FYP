import * as SecureStore from 'expo-secure-store';
import { API_BASE } from '../api';
import { disclosure, sendPlan } from '../tripRequests';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addStop, initialPlan, preferences, type BuilderProps } from '../itinerary';

export default function Itinerary({back, chat, existing}: BuilderProps) {
  const [plan, update] = useState(existing ? {...initialPlan, title:existing.title, date:existing.date,
    budget:String(existing.budget), stops:existing.stops, checked:preferences.map(p=>existing.preferences.includes(p))} : initialPlan);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {back(); return true;});
    return () => sub.remove();
  }, [back]);

  const [sending, setSending] = useState(false);
  const [notice, show] = useState('');
  async function submit() {
    if (sending) return;
    setSending(true);
    show('');
    try {
      await sendPlan(API_BASE, () => SecureStore.getItemAsync('smartTravelToken'), plan, existing?._id);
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
    return <TextInput style={[s.box, s.input, key === 'nextNote' && s.flex]} value={plan[key]}
      onChangeText={value => update({...plan, [key]: value})} accessibilityLabel={label}
      placeholder={label} placeholderTextColor="#687772" keyboardType={key === 'budget' ? 'numeric' : 'default'}/>;
  }

  return <SafeAreaView style={s.safe}>
    <View style={[s.row,s.bar]}>
      <Pressable hitSlop={10} onPress={back}><Text style={s.label}>←  Dashboard</Text></Pressable>
      <Text style={s.tag}>Custom Itinerary</Text>
    </View>
    <ScrollView style={s.scroll} contentContainerStyle={s.content} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <View style={s.card}>
        <View><Text style={s.caption}>TRIP OVERVIEW</Text><Text style={s.heading}>Build Your Custom Itinerary</Text></View>
        <Text style={s.label}>Trip Name or Region</Text>
        {field('title','Trip Name or Region')}
        <View style={s.row}>
          <View style={s.column}><Text style={s.label}>Start Date</Text>{field('date','YYYY-MM-DD')}</View>
          <View style={s.column}><Text style={s.label}>Budget (NPR)</Text>{field('budget','Budget (NPR)')}</View>
        </View>
      </View>
      <View style={s.card}>
        <View style={s.row}>
          <Text style={s.heading}>Day-by-Day Plan</Text>
          <Text style={s.body}>{plan.stops.length} {plan.stops.length === 1 ? 'stop' : 'stops'}</Text>
        </View>
        {plan.stops.map((stop,i) => <View key={i} style={[s.box,s.row,s.stop]}>
          <View style={s.flex}><Text style={s.label}>{stop.title}</Text><Text style={s.body}>{stop.note}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + stop.title} hitSlop={10}
            onPress={() => update({...plan, stops: plan.stops.filter((_,j) => j !== i)})}><Text style={s.heading}>×</Text></Pressable>
        </View>)}
        <Text style={[s.label,s.divider]}>Add a Day / Stop</Text>
        {field('nextTitle','Day or stop name')}
        <View style={s.row}>
          {field('nextNote','Notes (optional)')}
          <Pressable style={s.button} disabled={!plan.nextTitle.trim()} onPress={() => update(addStop(plan))}>
            <Text style={s.label}>+ Add</Text>
          </Pressable>
        </View>
      </View>
      <View style={s.card}>
        <Text style={s.heading}>Permits &amp; Preferences</Text>
        {preferences.map((text,i) => <Pressable style={[s.row,s.box]} key={text} accessibilityRole="checkbox"
          accessibilityState={{checked: plan.checked[i]}} onPress={() => update({...plan, checked: plan.checked.map((v,j) => i === j ? !v : v)})}>
          <Text style={[s.check, plan.checked[i] && s.active]}>{plan.checked[i] ? '✓' : ''}</Text>
          <Text style={[s.flex,s.body]}>{text}</Text>
        </Pressable>)}
      </View>
    </ScrollView>
    <Text accessibilityLiveRegion="polite" style={[s.body,{padding:10}]}>{notice || disclosure}</Text>
    <View style={[s.row,s.bar]}>
      <Pressable style={s.button} onPress={chat}><Text style={s.label}>Chat</Text></Pressable>
      <Pressable style={[s.flex,s.button,s.active]} disabled={sending} onPress={submit}>
        <Text style={[s.label,s.white]}>{sending ? 'Sending…' : existing ? 'Save Changes' : 'Send Custom Itinerary'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}

const border = {borderWidth:1, borderColor:'#ced8d2'};
const s = StyleSheet.create({
  safe:{flex:1, backgroundColor:'white'},
  flex:{flex:1},
  scroll:{backgroundColor:'#f9faf7'},
  content:{padding:16, gap:16},
  row:{flexDirection:'row', alignItems:'center', justifyContent:'space-between', gap:8},
  bar:{paddingHorizontal:16, paddingVertical:12, borderColor:border.borderColor, borderTopWidth:1, borderBottomWidth:1},
  column:{flex:1, gap:6},
  card:{...border, borderRadius:12, backgroundColor:'white', padding:16, gap:9},
  box:{...border, borderRadius:8, backgroundColor:'#f3f4f1', padding:9},
  stop:{alignItems:'flex-start', padding:12},
  divider:{borderTopWidth:1, borderColor:border.borderColor, paddingTop:10, marginTop:4},
  label:{color:'#10241d', fontSize:13, lineHeight:18, fontWeight:'600'},
  input:{fontSize:13, color:'#10241d', minHeight:40},
  heading:{color:'#10241d', fontSize:18, lineHeight:24, fontWeight:'600'},
  caption:{letterSpacing:1, fontSize:10, color:'#43534d'},
  body:{fontSize:12, lineHeight:16, color:'#43534d'},
  tag:{backgroundColor:'#eceeeb', paddingHorizontal:10, paddingVertical:4, borderRadius:16, overflow:'hidden', fontSize:11},
  button:{backgroundColor:'#e6ebe7', alignItems:'center', paddingVertical:11, paddingHorizontal:14, borderRadius:24},
  check:{...border, width:18, height:18, borderRadius:4, textAlign:'center', color:'white', overflow:'hidden', lineHeight:16},
  active:{backgroundColor:'#003629'},
  white:{color:'white'},
});
