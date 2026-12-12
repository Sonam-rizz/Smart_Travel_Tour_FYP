import { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const fewaLake = require('../../assets/fewa.jpg');

const tabs = [
  { label: 'Home', icon: '◆' },
  { label: 'Transport', icon: '▣' },
  { label: 'Tours', icon: '♜' },
  { label: 'Profile', icon: '♙' },
];

export default function WelcomeScreen() {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Home');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.avatar}><Text style={styles.avatarText}>S</Text></View>
            <View style={styles.greeting}>
              <Text style={styles.location}><Text style={styles.pin}>⌖ </Text>Kathmandu, Nepal</Text>
              <Text style={styles.title}>Hello, Sonam</Text>
            </View>
            <Pressable style={styles.notification} accessibilityRole="button" accessibilityLabel="Notifications">
              <Text style={styles.bell}>♧</Text>
              <View style={styles.notificationDot} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search destinations..."
              placeholderTextColor="#7c8987"
              style={styles.searchInput}
              returnKeyType="search"
              accessibilityLabel="Search destinations"
            />
            <Pressable style={styles.filterButton} accessibilityRole="button" accessibilityLabel="Search filters">
              <Text style={styles.filterIcon}>☷</Text>
            </Pressable>
          </View>

          <View style={styles.quickActions}>
            <Pressable style={styles.actionCard} accessibilityRole="button">
              <View style={[styles.actionIcon, styles.transportIcon]}><Text style={styles.busIcon}>▣</Text></View>
              <Text style={styles.actionTitle}>Transportation</Text>
              <Text style={styles.actionDescription}>Find vehicles &amp; transport services</Text>
            </Pressable>
            <Pressable style={styles.actionCard} accessibilityRole="button">
              <View style={[styles.actionIcon, styles.tourIcon]}><Text style={styles.trekIcon}>♟</Text></View>
              <Text style={styles.actionTitle}>Tour Packages</Text>
              <Text style={styles.actionDescription}>Discover amazing tours</Text>
            </Pressable>
          </View>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Featured Destination</Text>
            <Pressable accessibilityRole="button"><Text style={styles.seeAll}>See all</Text></Pressable>
          </View>

          <View style={styles.destinationCard}>
            <Image source={fewaLake} style={styles.destinationImage} accessibilityLabel="Boats on Fewa Lake with the Annapurna mountains" />
            <View style={styles.destinationInfo}>
              <View style={styles.destinationMeta}>
                <View>
                  <Text style={styles.category}>Seasonal Pick • Kaski</Text>
                  <Text style={styles.destinationTitle}>Pokhara &amp; Phewa Lake</Text>
                </View>
                <View style={styles.rating}><Text style={styles.star}>★</Text><Text style={styles.ratingText}>4.9</Text></View>
              </View>
              <Text style={styles.description}>3 Days • 2 Nights with Kathmandu–Pokhara tourist coach, lakeside stay, and Sarangkot sunrise.</Text>
              <View style={styles.cardDivider} />
              <View style={styles.cardFooter}>
                <View><Text style={styles.priceLabel}>Starting from</Text><Text style={styles.price}>NPR 18,900</Text></View>
                <Pressable style={styles.exploreButton} accessibilityRole="button">
                  <Text style={styles.exploreIcon}>◉</Text><Text style={styles.exploreText}>Explore Package</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomNav}>
          {tabs.map((tab) => {
            const selected = activeTab === tab.label;
            return (
              <Pressable
                key={tab.label}
                style={styles.tab}
                onPress={() => setActiveTab(tab.label)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.tabIcon, selected && styles.selectedTabIcon]}>{tab.icon}</Text>
                <Text style={[styles.tabLabel, selected && styles.selectedTabLabel]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f7f8f6' },
  screen: { flex: 1, backgroundColor: '#f7f8f6' },
  content: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#dce8e4', alignItems: 'center', justifyContent: 'center', marginRight: 11, borderWidth: 1, borderColor: '#c3d4cf' },
  avatarText: { color: '#145f59', fontSize: 18, fontWeight: '700' },
  greeting: { flex: 1 },
  location: { color: '#586562', fontSize: 11, marginBottom: 2 },
  pin: { color: '#007875', fontSize: 15, fontWeight: '700' },
  title: { color: '#202322', fontSize: 24, lineHeight: 29, fontWeight: '800', letterSpacing: -0.8 },
  notification: { width: 40, height: 40, borderWidth: 1, borderColor: '#cbd4d1', borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  bell: { color: '#273735', fontSize: 22, lineHeight: 26 },
  notificationDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#e78458', position: 'absolute', top: 9, right: 10 },
  searchBox: { height: 46, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd6d2', borderRadius: 26, paddingLeft: 14, paddingRight: 8, marginBottom: 19 },
  searchIcon: { color: '#334440', fontSize: 25, lineHeight: 30, marginRight: 7 },
  searchInput: { flex: 1, color: '#273330', fontSize: 13, paddingVertical: 0 },
  filterButton: { height: 29, width: 29, backgroundColor: '#f0f3f1', borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  filterIcon: { color: '#007875', fontSize: 19, lineHeight: 22 },
  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  actionCard: { flex: 1, minHeight: 116, backgroundColor: '#fff', borderColor: '#cbd6d2', borderWidth: 1, borderRadius: 14, padding: 12 },
  actionIcon: { width: 33, height: 33, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  transportIcon: { backgroundColor: '#dcebe8' },
  tourIcon: { backgroundColor: '#ffebe3' },
  busIcon: { color: '#007875', fontSize: 20 },
  trekIcon: { color: '#bd4b28', fontSize: 19 },
  actionTitle: { color: '#202624', fontSize: 13, fontWeight: '700', marginBottom: 4 },
  actionDescription: { color: '#586562', fontSize: 10.5, lineHeight: 14 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { color: '#202624', fontSize: 15, fontWeight: '700' },
  seeAll: { color: '#007875', fontSize: 11, fontWeight: '600' },
  destinationCard: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd6d2', borderRadius: 14, padding: 10, overflow: 'hidden' },
  destinationImage: { width: '100%', height: 150, borderRadius: 11, backgroundColor: '#dbe6e2' },
  destinationInfo: { paddingTop: 10, paddingHorizontal: 3 },
  destinationMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: { color: '#b55230', fontSize: 10, fontWeight: '600', marginBottom: 3 },
  destinationTitle: { color: '#202624', fontSize: 14, fontWeight: '700' },
  rating: { backgroundColor: '#f3f3f1', borderRadius: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, gap: 4 },
  star: { color: '#bd4b17', fontSize: 13 },
  ratingText: { color: '#343c39', fontSize: 11 },
  description: { color: '#5a6662', fontSize: 11.5, lineHeight: 17, marginTop: 8 },
  cardDivider: { height: 1, backgroundColor: '#d6dfdc', marginTop: 8, marginBottom: 7 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  priceLabel: { color: '#68736f', fontSize: 10 },
  price: { color: '#075f5b', fontSize: 11, fontWeight: '700', marginTop: 1 },
  exploreButton: { minHeight: 29, borderRadius: 18, backgroundColor: '#006b68', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  exploreIcon: { color: '#fff', fontSize: 13 },
  exploreText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  bottomNav: { height: 61, borderTopWidth: 1, borderTopColor: '#cbd4d1', backgroundColor: '#fff', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 5 },
  tab: { flex: 1, height: 54, justifyContent: 'center', alignItems: 'center', gap: 3 },
  tabIcon: { color: '#485450', fontSize: 18, lineHeight: 20 },
  selectedTabIcon: { color: '#006d69' },
  tabLabel: { color: '#404b47', fontSize: 10 },
  selectedTabLabel: { color: '#006d69', fontWeight: '700' },
});
