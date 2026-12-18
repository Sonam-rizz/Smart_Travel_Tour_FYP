import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

const requests = [
  ['REQ-304 · Tour Package', 'Langtang Valley 6D Custom Trek', 'Aarav Shrestha · 2 travelers · 20–25 Dec 2026'],
  ['REQ-303 · Transportation', 'Kathmandu–Pokhara–Jomsom 4WD', 'Maya Gurung · 5 travelers · 22–26 Dec 2026'],
  ['REQ-302 · Tour Package', 'Annapurna Base Camp 7D Group', 'Suman Rai · 4 travelers · 28 Dec 2026'],
];

export default function AgencyDashboard() {
  async function logout() {
    await SecureStore.deleteItemAsync('smartTravelToken');
    await SecureStore.deleteItemAsync('smartTravelRole');
    router.replace('/login');
  }
  return <View style={styles.page}><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.brandRow}><View style={styles.mark}><Text style={styles.markText}>▲</Text></View><View><Text style={styles.brand}>Smart Travel</Text><Text style={styles.caption}>Agency Portal</Text></View><Text style={styles.verified}>✓ Verified</Text></View>
    <Text style={styles.title}>Agency Control Center</Text><Text style={styles.subtitle}>Respond to trip requests and track your bookings.</Text>
    <View style={styles.stats}>{[['Open Requests', '3'], ['Active Listings', '10'], ['Bookings', '28'], ['eSewa Payouts', 'NPR 709,800']].map(([label, value]) => <View key={label} style={styles.stat}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>)}</View>
    <View style={styles.card}><View style={styles.cardHeading}><Text style={styles.cardTitle}>Custom Trip Requests</Text><Text style={styles.live}>Live queue</Text></View>{requests.map(([id, title, detail]) => <View key={id} style={styles.request}><Text style={styles.requestMeta}>{id}</Text><Text style={styles.requestTitle}>{title}</Text><Text style={styles.requestDetail}>{detail}</Text></View>)}</View>
    <View style={styles.card}><Text style={styles.cardTitle}>Proposal draft</Text><Text style={styles.requestTitle}>Langtang Valley 6D Custom Trek</Text><Text style={styles.requestDetail}>Private 4WD transfer, licensed guide, and twin-room teahouse stays.</Text><Text style={styles.inputLabel}>Quoted Total (NPR)</Text><View style={styles.input}><Text>94,000</Text></View><Text style={styles.inputLabel}>Assigned Guide / Vehicle</Text><View style={styles.input}><Text>Guide Pemba Sherpa · Scorpio 4WD</Text></View><Pressable style={styles.primary} onPress={() => {}}><Text style={styles.primaryText}>➤ Send Proposal</Text></Pressable></View>
    <View style={styles.card}><Text style={styles.cardTitle}>Your Active Listings</Text>{[['Langtang Valley 6D Package', 'NPR 48,500'], ['Annapurna Poon Hill 4D', 'NPR 32,500'], ['Kathmandu–Syabrubesi 4WD', 'NPR 18,000']].map(([service, price]) => <View key={service} style={styles.listRow}><Text style={styles.requestDetail}>{service}</Text><Text style={styles.price}>{price}</Text></View>)}</View>
    <Pressable style={styles.logout} onPress={() => void logout()}><Text style={styles.logoutText}>Log out</Text></Pressable>
  </ScrollView></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f7f5' }, content: { padding: 18, paddingTop: 24, paddingBottom: 36, gap: 12 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }, mark: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#004f43', alignItems: 'center', justifyContent: 'center' }, markText: { color: '#fff', fontSize: 14 }, brand: { color: '#18251f', fontSize: 13, fontWeight: '700' }, caption: { color: '#78847e', fontSize: 9 }, verified: { marginLeft: 'auto', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14, backgroundColor: '#e4f7ed', color: '#08724c', fontSize: 9, fontWeight: '700' }, title: { color: '#18251f', fontSize: 22, fontWeight: '800' }, subtitle: { color: '#62716b', fontSize: 12, marginTop: -8 }, stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, stat: { width: '48%', minHeight: 75, padding: 11, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 10, backgroundColor: '#fff' }, statLabel: { color: '#586a62', fontSize: 9 }, statValue: { color: '#13241c', fontSize: 16, fontWeight: '800', marginTop: 9 }, card: { padding: 13, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 11, backgroundColor: '#fff', gap: 8 }, cardHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 7, borderBottomWidth: 1, borderBottomColor: '#e0e7e3' }, cardTitle: { color: '#1b2b24', fontSize: 13, fontWeight: '700' }, live: { color: '#68766f', fontSize: 9 }, request: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5ebe8', gap: 3 }, requestMeta: { color: '#69776f', fontSize: 9 }, requestTitle: { color: '#21342b', fontSize: 12, fontWeight: '700' }, requestDetail: { color: '#68766e', fontSize: 10, lineHeight: 15 }, inputLabel: { color: '#5c6c64', fontSize: 10, marginTop: 4 }, input: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 10, borderWidth: 1, borderColor: '#d5dfd9', borderRadius: 8 }, primary: { alignSelf: 'flex-end', backgroundColor: '#004f43', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, marginTop: 3 }, primaryText: { color: '#fff', fontSize: 10, fontWeight: '700' }, listRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5ebe8' }, price: { color: '#075b49', fontSize: 10, fontWeight: '700' }, logout: { alignSelf: 'center', padding: 8 }, logoutText: { color: '#075b49', fontSize: 12, fontWeight: '700' },
});
