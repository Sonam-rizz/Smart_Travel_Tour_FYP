import Requests from './Requests';
import type { TripRequest } from '../tripRequests';
import Itinerary from './Itinerary';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_BASE, type Listing } from '../api';

import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

const tabs = ['Explore', 'Requests', 'Chat', 'My Trips'] as const;
type Page = typeof tabs[number] | 'Account' | 'Itinerary';
const pine = '#00382c';
const line = '#d1dad5';

async function logout() {
  await Promise.all(['smartTravelToken', 'smartTravelRole', 'smartTravelName'].map(key => SecureStore.deleteItemAsync(key)));
  router.replace('/login');
}

export default function UserDashboard() {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'All' | 'Tour package' | 'Transportation'>('All');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    fetch(`${API_BASE}/listings`).then(async (response) => {
      const result = await response.json() as { listings?: Listing[]; message?: string };
      if (!response.ok) throw new Error(result.message || 'Could not load available services.');
      if (current) setListings(result.listings || []);
    }).catch((cause: unknown) => {
      if (current) setError(cause instanceof Error ? cause.message : 'Could not load available services.');
    }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  const visible = useMemo(() => listings.filter((listing) => {
    const categoryMatches = activeTab === 'All' || listing.type === activeTab;
    const query = `${listing.title} ${listing.description} ${listing.route || ''} ${listing.duration || ''} ${(listing.tags || []).join(' ')} ${listing.agencyId?.fullName || ''}`.toLowerCase();
    return categoryMatches && query.includes(search.trim().toLowerCase());
  }), [activeTab, listings, search]);

  const [name, setName] = useState('Traveler');
  const [page, setPage] = useState<Page>('Explore');
  useEffect(() => {
    void SecureStore.getItemAsync('smartTravelName').then(value => setName(value || 'Traveler'));
  }, []);

  const [editing, setEditing] = useState<TripRequest>();
  if (page === 'Itinerary') return <Itinerary existing={editing} back={() => {
    setEditing(undefined);
    setPage('Explore');
  }} chat={() => {setEditing(undefined); setPage('Chat');}}/>;

  return <SafeAreaView style={s.safe}>
    {page === 'Requests' ? <Requests edit={item=>{setEditing(item);setPage('Itinerary');}}/> : <>
    <View style={s.header}>
      <View style={s.row}>
        <View style={s.logo}><Text style={s.white}>△▲</Text></View>
        <View style={s.flex}>
          <Text style={s.small}>SMART TRAVEL NEPAL</Text>
          <Text style={s.title}>Namaste, {name.trim().split(/\s+/)[0]}</Text>
        </View>
        <Pressable hitSlop={8} onPress={() => setPage('Account')} style={s.account}>
          <Text style={s.label}>My account</Text>
        </Pressable>
      </View>
      {page === 'Explore' && <>
        <View style={[s.row, s.search]}>
          <View style={s.lens}><View style={s.handle}/></View>
          <TextInput value={search} onChangeText={setSearch} placeholder="Search treks, 4WD routes, Pokhara..."
            placeholderTextColor="#64736e" style={s.input} accessibilityLabel="Search trips and routes"/>
        </View>
        <View style={[s.row, s.wrap]}>
          {(['All', 'Tour package', 'Transportation'] as const).map(tab =>
            <Pressable key={tab} hitSlop={4} accessibilityRole="button" accessibilityState={{selected: activeTab === tab}}
              onPress={() => setActiveTab(tab)} style={[s.chip, activeTab === tab && s.active]}>
              <Text style={[s.label, activeTab === tab && s.white]}>
                {tab === 'All' ? loading ? 'All' : `All (${listings.length})` : tab === 'Tour package' ? 'Tour Packages' : '4WD & Bus'}
              </Text>
            </Pressable>)}
        </View>
      </>}
    </View>
    <ScrollView key={page} style={s.feed} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      {page === 'Explore' ? <>
        <Pressable accessibilityRole="button" onPress={() => setPage('Itinerary')} style={[s.row, s.banner]}>
          <View style={s.flex}>
            <Text style={s.caption}>CUSTOM ITINERARY</Text>
            <Text style={s.question}>Need a private trek or jeep?</Text>
            <Text style={[s.small, s.white]}>Plan a custom trip with a verified agency.</Text>
          </View>
          <View style={s.lightButton}><Text style={s.label}>Request Trip</Text></View>
        </Pressable>
        <View style={s.row}>
          <Text style={[s.title, s.flex]}>Verified Trips &amp; Routes</Text>
          {!loading && !error && <Text style={s.small}>{visible.length} available</Text>}
        </View>
        {loading ? <ActivityIndicator color={pine}/> : error ? <Text accessibilityRole="alert">{error}</Text> :
          visible.length ? visible.map(trip => <TripCard key={trip._id} trip={trip}/>) :
          <Text>{listings.length ? 'No matches. Try another search or category.' : 'No trips available yet.'}</Text>}
      </> : <View style={[s.card, s.info]}>
        <Text style={s.title}>{page}</Text>
        {page === 'Account' && <>
          <Text>{name}</Text>
          <Pressable style={s.button} onPress={logout}><Text style={[s.label, s.white]}>Log out</Text></Pressable>
        </>}

        {page === 'Chat' && <Text>Agency chat is currently unavailable.</Text>}
        {page === 'My Trips' && <Text>Online bookings are currently unavailable.</Text>}
      </View>}
    </ScrollView>
    </>}
    <View style={[s.row, s.nav]}>
      {tabs.map(tab => <Pressable key={tab} accessibilityRole="tab" accessibilityState={{selected: page === tab}}
        style={s.tab} onPress={() => setPage(tab)}>
        <View style={[s.icon, tab === 'Explore' && s.circle, page === tab && s.selected]}>
          {tab === 'Explore' && <View style={s.needle}/>}
          {tab === 'Requests' && <><View style={s.rule}/><View style={s.rule}/></>}
          {tab === 'Chat' && <View style={s.tail}/>}
          {tab === 'My Trips' && <View style={s.grip}/>}
        </View>
        <Text style={[s.small, page === tab && s.bold]}>{tab}</Text>
      </Pressable>)}
    </View>
  </SafeAreaView>;
}

function TripCard({trip}: {trip: Listing}) {
  const [expanded, setExpanded] = useState(false);
  const [broken, setBroken] = useState(false);
  const tour = trip.type === 'Tour package';
  return <View style={s.card}>
    <Image source={trip.image && !broken ? {uri: trip.image} : require('../../assets/front1.jpg')}
      style={s.photo} onError={() => setBroken(true)}/>
    <View style={s.badge}><Text style={s.small}>{tour ? 'Tour Package' : trip.vehicleType || 'Transportation'}</Text></View>
    <View style={s.info}>
      <View style={s.row}>
        <Text style={[s.small, s.flex]}>✓ {trip.agencyId?.fullName || 'Travel agency'}</Text>
        <Text style={s.small}>{trip.duration}</Text>
      </View>
      <Text style={s.title}>{trip.title}</Text>
      <Text style={s.small}>{[trip.route, trip.availableSeats != null && trip.availableSeats + ' seats left'].filter(Boolean).join(' · ')}</Text>
      {expanded && <>
        <Text>{trip.description}</Text>
        {!!trip.itinerary && <Text>{trip.itinerary}</Text>}
        {!!trip.includedServices?.length && <Text>Includes {trip.includedServices.join(', ')}</Text>}
        <Text style={s.label}>Online booking is currently unavailable.</Text>
      </>}
      <View style={[s.row, s.footer]}>
        <View style={s.flex}>
          <Text style={s.small}>{tour ? 'Per traveler' : 'Price'}</Text>
          <Text style={s.title}>NPR {trip.price.toLocaleString('en-IN')}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityState={{expanded}} style={s.button} onPress={() => setExpanded(!expanded)}>
          <Text style={[s.label, s.white]}>{expanded ? 'Show less' : 'View & Book'}</Text>
        </Pressable>
      </View>
    </View>
  </View>;
}
const s = StyleSheet.create({
  safe: {flex:1, backgroundColor:'white'},
  flex: {flex:1},
  header: {padding:12, gap:11, borderBottomWidth:1, borderColor:line},
  row: {flexDirection:'row', alignItems:'center', gap:7},
  wrap: {flexWrap:'wrap'},
  title: {fontSize:16, fontWeight:'700', color:'#101c23'},
  small: {fontSize:11, color:'#243a40', lineHeight:15},
  label: {fontSize:12, fontWeight:'600', color:pine},
  white: {color:'white'},
  logo: {backgroundColor:pine, width:33, height:33, alignItems:'center', justifyContent:'center', borderRadius:10},
  account: {backgroundColor:'#dcfce7', paddingHorizontal:10, paddingVertical:5, borderRadius:18},
  search: {borderWidth:1, borderColor:line, backgroundColor:'#f3f4f1', borderRadius:8, paddingHorizontal:12},
  lens: {width:10, height:10, borderRadius:5, borderWidth:1, borderColor:pine, marginRight:3},
  handle: {position:'absolute', width:6, height:1, backgroundColor:pine, left:7, top:9, transform:[{rotate:'45deg'}]},
  input: {flex:1, minHeight:38, paddingVertical:6, color:'#172924', fontSize:13},
  chip: {paddingHorizontal:10, paddingVertical:7, backgroundColor:'#eceeeb', borderRadius:20},
  active: {backgroundColor:pine},
  feed: {flex:1, backgroundColor:'#f9faf7'},
  content: {paddingHorizontal:12, paddingVertical:14, gap:15},
  banner: {padding:14, backgroundColor:pine, borderRadius:12},
  caption: {fontSize:10, fontWeight:'700', color:'#82f4dc'},
  question: {fontSize:13, fontWeight:'700', color:'white', marginVertical:3},
  lightButton: {paddingHorizontal:12, paddingVertical:9, backgroundColor:'white', borderRadius:22},
  button: {paddingHorizontal:14, paddingVertical:9, backgroundColor:pine, borderRadius:22, alignItems:'center'},
  card: {borderWidth:1, borderColor:line, borderRadius:11, overflow:'hidden', backgroundColor:'white'},
  photo: {width:'100%', aspectRatio:2},
  badge: {position:'absolute', top:11, left:10, paddingHorizontal:10, paddingVertical:3, borderRadius:14, backgroundColor:'white'},
  info: {padding:14, gap:4},
  footer: {borderTopWidth:1, borderColor:line, marginTop:8, paddingTop:10},
  nav: {borderTopWidth:1, borderColor:line},
  tab: {flex:1, alignItems:'center', paddingVertical:8, gap:5},
  bold: {color:'#00624e', fontWeight:'700'},
  icon: {width:16, height:15, borderWidth:1.5, borderRadius:2, borderColor:'#243a40', alignItems:'center', justifyContent:'center', gap:3},
  selected: {borderColor:'#00624e', backgroundColor:'#dcfce7'},
  circle: {borderRadius:9, height:16},
  needle: {width:3, height:9, backgroundColor:pine, transform:[{rotate:'40deg'}]},
  rule: {width:8, height:1, backgroundColor:pine},
  tail: {position:'absolute', left:1, bottom:-4, width:1.5, height:5, backgroundColor:pine, transform:[{rotate:'40deg'}]},
  grip: {position:'absolute', top:-5, width:8, height:4, borderWidth:1, borderColor:pine},
});
