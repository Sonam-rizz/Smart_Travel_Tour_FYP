import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

export default function WelcomeScreen() {
  return (
    <View style={styles.screen}>
      <View style={styles.brandSpace} />
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>SMART TRAVEL NEPAL</Text>
        <Text style={styles.title}>Explore Nepal{'\n'}Your Way</Text>
        <Text style={styles.description}>Discover amazing destinations with ease.</Text>
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.primary} onPress={() => router.push('/login')}>
          <Text style={styles.primaryText}>Log In</Text><Text style={styles.arrow}>→</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={() => router.push('/signup')}>
          <Text style={styles.secondaryText}>Sign Up</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 26, paddingTop: 48, paddingBottom: 32 },
  brandSpace: { height: '17%' },
  copy: { flex: 1, justifyContent: 'center' },
  eyebrow: { color: '#147456', fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 14 },
  title: { color: '#145f4d', fontSize: 46, fontWeight: '800', lineHeight: 50, letterSpacing: -1.4 },
  description: { maxWidth: 270, marginTop: 14, color: '#536174', fontSize: 17, lineHeight: 25 },
  actions: { gap: 12 },
  primary: { minHeight: 54, borderRadius: 30, backgroundColor: '#087356', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  arrow: { color: '#fff', fontSize: 23, lineHeight: 25 },
  secondary: { minHeight: 52, borderRadius: 30, borderWidth: 1.3, borderColor: '#087356', justifyContent: 'center', alignItems: 'center' },
  secondaryText: { color: '#086247', fontSize: 15, fontWeight: '700' },
});
