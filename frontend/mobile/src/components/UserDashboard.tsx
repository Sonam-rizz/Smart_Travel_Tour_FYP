import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API_BASE, type Listing } from '../api';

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

  return <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}><View style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.eyebrow}>SMART TRAVEL NEPAL</Text><Text style={styles.title}>Explore services</Text><Text style={styles.subtitle}>Packages and transport offered by verified travel agencies.</Text>
      <TextInput value={search} onChangeText={setSearch} placeholder="Search packages, routes, agencies..." placeholderTextColor="#78847e" style={styles.search} accessibilityLabel="Search services" />
      <View style={styles.filters}>{(['All', 'Tour package', 'Transportation'] as const).map((tab) => <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.filter, activeTab === tab && styles.filterActive]}><Text style={[styles.filterText, activeTab === tab && styles.filterTextActive]}>{tab === 'All' ? 'All services' : tab === 'Tour package' ? 'Tour packages' : 'Transport'}</Text></Pressable>)}</View>
      <View style={styles.heading}><Text style={styles.sectionTitle}>{activeTab === 'All' ? 'Available services' : activeTab === 'Tour package' ? 'Tour packages' : 'Transportation'}</Text><Text style={styles.count}>{visible.length}</Text></View>
      {loading ? <View style={styles.message}><ActivityIndicator color="#075b49" /><Text style={styles.muted}>Loading services...</Text></View> : error ? <View style={styles.empty}><Text style={styles.cardTitle}>Services unavailable</Text><Text style={styles.muted}>{error}</Text></View> : visible.length ? visible.map((listing) => <View key={listing._id} style={styles.card}>{listing.image ? <Image source={{ uri: listing.image }} style={styles.photo} accessibilityLabel={`${listing.title} photo`} /> : null}<Text style={styles.type}>{listing.type}</Text><Text style={styles.cardTitle}>{listing.title}</Text>{listing.route || listing.duration ? <Text style={styles.route}>{[listing.route, listing.duration, listing.vehicleType, listing.availableSeats ? `${listing.availableSeats} seats available` : ''].filter(Boolean).join(' · ')}</Text> : null}{listing.description ? <Text style={styles.description}>{listing.description}</Text> : null}{listing.itinerary ? <Text style={styles.description}>{listing.itinerary}</Text> : null}{listing.includedServices?.length ? <Text style={styles.includes}>{listing.type === 'Transportation' ? 'Amenities: ' : 'Included: '}{listing.includedServices.join(', ')}</Text> : null}<View style={styles.cardFooter}><View style={styles.provider}><Text style={styles.providerLabel}>Provided by</Text><Text style={styles.providerName}>{listing.agencyId?.fullName || 'Travel agency'}</Text></View><Text style={styles.price}>NPR {listing.price.toLocaleString('en-IN')}</Text></View></View>) : <View style={styles.empty}><Text style={styles.cardTitle}>{search ? 'No matching services' : 'No services available yet'}</Text><Text style={styles.muted}>{search ? 'Try another search or category.' : 'New packages and transport services published by agencies will show here.'}</Text></View>}
    </ScrollView>
  </View></SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f7f5' }, screen: { flex: 1 }, content: { padding: 18, paddingBottom: 36 },
  eyebrow: { color: '#08724c', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 7 }, title: { color: '#18251f', fontSize: 25, fontWeight: '800' }, subtitle: { color: '#62716b', fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 16 },
  search: { height: 46, paddingHorizontal: 15, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d5dfd9', borderRadius: 12, color: '#18251f' }, filters: { flexDirection: 'row', gap: 7, marginTop: 12, marginBottom: 20 }, filter: { paddingVertical: 9, paddingHorizontal: 11, borderRadius: 18, backgroundColor: '#e8eeea' }, filterActive: { backgroundColor: '#075b49' }, filterText: { color: '#42544b', fontSize: 10, fontWeight: '600' }, filterTextActive: { color: '#fff' },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }, sectionTitle: { color: '#18251f', fontSize: 16, fontWeight: '700' }, count: { color: '#075b49', fontWeight: '700' },
  card: { padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 13, backgroundColor: '#fff' }, photo: { width: '100%', height: 170, borderRadius: 9, marginBottom: 10, backgroundColor: '#e8eeea' }, type: { alignSelf: 'flex-start', color: '#08724c', backgroundColor: '#e4f7ed', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12, fontSize: 9, fontWeight: '700', overflow: 'hidden' }, cardTitle: { color: '#1b2b24', fontSize: 15, fontWeight: '700', marginTop: 9 }, route: { color: '#40594b', fontSize: 10, fontWeight: '600', lineHeight: 15, marginTop: 4 }, description: { color: '#68766e', fontSize: 11, lineHeight: 16, marginTop: 6 }, includes: { color: '#40594b', fontSize: 10, lineHeight: 15, marginTop: 7 }, cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 13, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e5ebe8' }, provider: { flex: 1, paddingRight: 8 }, providerLabel: { color: '#78847e', fontSize: 9 }, providerName: { color: '#34453c', fontSize: 11, fontWeight: '600', marginTop: 2 }, price: { color: '#075b49', fontSize: 12, fontWeight: '800' },
  empty: { padding: 18, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 12, backgroundColor: '#fff' }, message: { alignItems: 'center', gap: 8, padding: 24 }, muted: { color: '#68766e', fontSize: 11, lineHeight: 16, marginTop: 5 },
});
