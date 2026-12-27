import { summary } from '../tripRequests';
import { watchRequests, type Inbox } from '../tripRequests';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { API_BASE, type Listing } from '../api';

type ListingType = Listing['type'];

export default function AgencyDashboard() {
  const [expanded, setExpanded] = useState(false);
  const [inbox, setInbox] = useState<Inbox>();
  useEffect(() => watchRequests(API_BASE, () => SecureStore.getItemAsync('smartTravelToken'), setInbox), [expanded]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ListingType>('Tour package');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [imageName, setImageName] = useState('');
  const activeCount = useMemo(() => listings.filter((item) => item.active).length, [listings]);

  useEffect(() => {
    const loadListings = async () => {
      try {
        const token = await SecureStore.getItemAsync('smartTravelToken');
        const response = await fetch(`${API_BASE}/listings/mine`, { headers: { Authorization: `Bearer ${token || ''}` } });
        const result = await response.json() as { listings?: Listing[]; message?: string };
        if (!response.ok) throw new Error(result.message || 'Could not load your listings.');
        setListings(result.listings || []);
      } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load your listings.'); }
      finally { setLoading(false); }
    };
    void loadListings();
  }, []);

  async function addListing() {
    setError(''); setSuccess('');
    const amount = Number(price);
    if (title.trim().length < 3) { setError('Enter a service name with at least 3 characters.'); return; }
    if (!Number.isSafeInteger(amount) || amount < 1) { setError('Enter a valid price in NPR.'); return; }
    setBusy(true);
    try {
      const token = await SecureStore.getItemAsync('smartTravelToken');
      const response = await fetch(`${API_BASE}/listings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` }, body: JSON.stringify({ title: title.trim(), type, price: amount, description: description.trim(), image }) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not publish this service.');
      setListings((items) => [result.listing!, ...items]); setTitle(''); setPrice(''); setDescription(''); setImage(''); setImageName(''); setShowForm(false); setSuccess('Published. Travelers can now see this service on their dashboard.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not publish this service.'); }
    finally { setBusy(false); }
  }

  async function chooseImage() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png', 'image/webp'], copyToCacheDirectory: true, multiple: false });
      if (result.canceled) return;
      const file = result.assets[0];
      const mimeType = file.mimeType || (file.name.toLowerCase().endsWith('.png') ? 'image/png' : file.name.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || (file.size || 0) > 1.5 * 1024 * 1024) {
        setError('Choose a JPG, PNG, or WebP image under 1.5 MB.');
        return;
      }
      const data = await new File(file.uri).base64();
      setImage(`data:${mimeType};base64,${data}`); setImageName(file.name); setError(''); setSuccess('');
    } catch { setError('Could not read that image. Please choose another file.'); }
  }

  async function toggleListing(listing: Listing) {
    setError(''); setSuccess(''); setBusy(true);
    try {
      const token = await SecureStore.getItemAsync('smartTravelToken');
      const response = await fetch(`${API_BASE}/listings/${listing._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` }, body: JSON.stringify({ active: !listing.active }) });
      const result = await response.json() as { listing?: Listing; message?: string };
      if (!response.ok || !result.listing) throw new Error(result.message || 'Could not update this service.');
      setListings((items) => items.map((item) => item._id === listing._id ? result.listing! : item));
      setSuccess(result.listing.active ? 'Published and visible to travelers.' : 'Hidden from traveler search.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update this service.'); }
    finally { setBusy(false); }
  }

  async function logout() {
    await SecureStore.deleteItemAsync('smartTravelToken');
    await SecureStore.deleteItemAsync('smartTravelRole');
    router.replace('/login');
  }

  return <View style={styles.page}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text style={styles.eyebrow}>AGENCY WORKSPACE</Text><Text style={styles.title}>Your packages & services</Text><Text style={styles.subtitle}>List what your agency offers. Published services appear in traveler search.</Text>
    <Pressable style={styles.form} onPress={() => setExpanded(!expanded)} accessibilityState={{expanded}}>
      <Text style={styles.formTitle}>Trip Requests ({inbox?.requests.length ?? '…'})</Text>
      <Text style={styles.toggleText}>{expanded ? 'Hide requests' : 'View traveler itineraries'}</Text>
    </Pressable>
    {expanded && <>
      {(!inbox || inbox.message || !inbox.requests.length) && <Text style={styles.muted}>{inbox?.message || (inbox ? 'No requests yet' : 'Loading…')}</Text>}
      {inbox?.requests.map(item => <View key={item._id} style={styles.card}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.muted}>{item.traveler?.fullName || 'Traveler'} · {item.service ? summary(item) : item.date}</Text>
        <Text style={styles.price}>NPR {item.budget.toLocaleString('en-IN')}</Text>
        {item.stops.map((stop,i) => <Text key={i} style={styles.muted}>{i+1}. {stop.title} {stop.note}</Text>)}
        {!!item.preferences.length && <Text style={styles.label}>{item.preferences.join(' · ')}</Text>}
      </View>)}
    </>}
    <View style={styles.stats}><View style={styles.stat}><Text style={styles.statLabel}>Published services</Text><Text style={styles.statValue}>{activeCount}</Text></View><View style={styles.stat}><Text style={styles.statLabel}>Total listings</Text><Text style={styles.statValue}>{listings.length}</Text></View></View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}{success ? <Text accessibilityRole="status" style={styles.success}>{success}</Text> : null}
    <Pressable style={styles.primary} onPress={() => { setShowForm((value) => !value); setError(''); setSuccess(''); }}><Text style={styles.primaryText}>{showForm ? 'Cancel' : '+ Add a package or service'}</Text></Pressable>
    {showForm && <View style={styles.form}><Text style={styles.formTitle}>New listing</Text><Text style={styles.label}>Service name</Text><TextInput value={title} onChangeText={setTitle} placeholder="e.g. Everest View Trek 5D" maxLength={120} style={styles.input} />
      <Text style={styles.label}>What do you offer?</Text><View style={styles.typeRow}>{(['Tour package', 'Transportation'] as const).map((option) => <Pressable key={option} onPress={() => setType(option)} style={[styles.typeOption, type === option && styles.typeOptionSelected]}><Text style={[styles.typeOptionText, type === option && styles.typeOptionTextSelected]}>{option}</Text></Pressable>)}</View>
      <Text style={styles.label}>Price (NPR)</Text><TextInput value={price} onChangeText={setPrice} placeholder="45000" keyboardType="numeric" style={styles.input} />
      <Text style={styles.label}>Details and inclusions</Text><TextInput value={description} onChangeText={setDescription} placeholder="Describe the itinerary, transport, guide, meals, or other inclusions." multiline maxLength={2000} textAlignVertical="top" style={[styles.input, styles.descriptionInput]} />
      <Text style={styles.label}>Package photo (JPG, PNG, or WebP, up to 1.5 MB)</Text><Pressable onPress={() => void chooseImage()} style={styles.photoButton}><Text style={styles.toggleText}>{imageName || 'Choose photo'}</Text></Pressable>{image ? <Image source={{ uri: image }} style={styles.photoPreview} accessibilityLabel="Selected package photo preview" /> : null}
      <Pressable style={[styles.primary, busy && styles.disabled]} disabled={busy} onPress={() => void addListing()}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Save and publish</Text>}</Pressable>
    </View>}
    <View style={styles.listHeading}><Text style={styles.sectionTitle}>Your listings</Text>{loading ? <ActivityIndicator color="#075b49" /> : null}</View>
    {!loading && listings.length === 0 ? <View style={styles.empty}><Text style={styles.cardTitle}>No packages or services yet</Text><Text style={styles.muted}>Add your first listing to make your agency’s offering available to travelers.</Text></View> : listings.map((listing) => <View key={listing._id} style={styles.card}><View style={styles.cardTop}><Text style={styles.type}>{listing.type}</Text><Text style={[styles.status, listing.active ? styles.published : styles.hidden]}>{listing.active ? 'Published' : 'Hidden'}</Text></View>{listing.image ? <Image source={{ uri: listing.image }} style={styles.photoPreview} accessibilityLabel={`${listing.title} photo`} /> : null}<Text style={styles.cardTitle}>{listing.title}</Text>{listing.description ? <Text style={styles.muted}>{listing.description}</Text> : null}<View style={styles.cardBottom}><Text style={styles.price}>NPR {listing.price.toLocaleString('en-IN')}</Text><Pressable disabled={busy} onPress={() => void toggleListing(listing)} style={styles.toggle}><Text style={styles.toggleText}>{listing.active ? 'Hide listing' : 'Publish'}</Text></Pressable></View></View>)}
    <Pressable onPress={() => void logout()} style={styles.logout}><Text style={styles.logoutText}>Log out</Text></Pressable>
  </ScrollView></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f4f7f5' }, content: { padding: 18, paddingTop: 24, paddingBottom: 36 }, eyebrow: { color: '#08724c', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 7 }, title: { color: '#18251f', fontSize: 24, fontWeight: '800' }, subtitle: { color: '#62716b', fontSize: 12, lineHeight: 18, marginTop: 5 }, stats: { flexDirection: 'row', gap: 9, marginVertical: 16 }, stat: { flex: 1, padding: 13, backgroundColor: '#fff', borderColor: '#d9e1dc', borderWidth: 1, borderRadius: 11 }, statLabel: { color: '#68766e', fontSize: 10 }, statValue: { color: '#13241c', fontSize: 20, fontWeight: '800', marginTop: 6 },
  primary: { minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, backgroundColor: '#075b49', borderRadius: 10, marginBottom: 12 }, primaryText: { color: '#fff', fontSize: 12, fontWeight: '700' }, disabled: { opacity: 0.65 }, form: { padding: 14, marginBottom: 18, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 12, backgroundColor: '#fff' }, formTitle: { color: '#1b2b24', fontSize: 15, fontWeight: '700', marginBottom: 8 }, label: { color: '#42544b', fontSize: 10, fontWeight: '600', marginTop: 8, marginBottom: 5 }, input: { minHeight: 41, paddingHorizontal: 11, borderWidth: 1, borderColor: '#d5dfd9', borderRadius: 8, color: '#18251f', fontSize: 12 }, descriptionInput: { minHeight: 88, paddingTop: 10 }, typeRow: { flexDirection: 'row', gap: 7 }, typeOption: { flex: 1, alignItems: 'center', paddingVertical: 10, borderWidth: 1, borderColor: '#d5dfd9', borderRadius: 8 }, typeOptionSelected: { borderColor: '#075b49', backgroundColor: '#e4f7ed' }, typeOptionText: { color: '#42544b', fontSize: 10, fontWeight: '600' }, typeOptionTextSelected: { color: '#075b49' },
  listHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5, marginBottom: 10 }, sectionTitle: { color: '#18251f', fontSize: 16, fontWeight: '700' }, card: { padding: 13, marginBottom: 9, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 11, backgroundColor: '#fff' }, cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, type: { color: '#08724c', fontSize: 9, fontWeight: '700' }, status: { fontSize: 9, fontWeight: '700' }, published: { color: '#08724c' }, hidden: { color: '#a15a34' }, cardTitle: { color: '#1b2b24', fontSize: 13, fontWeight: '700', marginTop: 6 }, muted: { color: '#68766e', fontSize: 10, lineHeight: 15, marginTop: 5 }, cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 11, paddingTop: 9, borderTopWidth: 1, borderTopColor: '#e5ebe8' }, price: { color: '#075b49', fontSize: 11, fontWeight: '700' }, toggle: { padding: 5 }, toggleText: { color: '#075b49', fontSize: 10, fontWeight: '700' }, photoButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 11, borderWidth: 1, borderColor: '#d5dfd9', borderRadius: 8 }, photoPreview: { width: '100%', height: 170, borderRadius: 9, marginTop: 8, backgroundColor: '#e8eeea' }, empty: { padding: 16, borderWidth: 1, borderColor: '#d9e1dc', borderRadius: 11, backgroundColor: '#fff' }, error: { color: '#a52a2a', backgroundColor: '#fff0ef', padding: 10, borderRadius: 8, marginBottom: 10, fontSize: 11 }, success: { color: '#08724c', backgroundColor: '#e4f7ed', padding: 10, borderRadius: 8, marginBottom: 10, fontSize: 11 }, logout: { alignSelf: 'center', padding: 12, marginTop: 8 }, logoutText: { color: '#075b49', fontSize: 12, fontWeight: '700' },
});
