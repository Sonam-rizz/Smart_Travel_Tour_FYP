import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

type Mode = 'login' | 'register';
type Role = 'traveler' | 'travel-agency';
type Notice = { kind: 'error' | 'success'; text: string } | null;

const host = Constants.expoConfig?.hostUri?.split(':')[0];
const API_BASE = (process.env.EXPO_PUBLIC_API_URL || `http://${host || 'localhost'}:4000/api`).replace(/\/$/, '');

export default function AuthScreen({ mode }: { mode: Mode }) {
  const [role, setRole] = useState<Role>('traveler');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function submit() {
    setNotice(null);
    if (mode === 'register' && password !== confirmPassword) {
      setNotice({ kind: 'error', text: 'Your passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      const payload = mode === 'login'
        ? { email: email.trim(), password }
        : { fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password, confirmPassword, role };
      const response = await fetch(`${API_BASE}/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Something went wrong. Please try again.');
      await SecureStore.setItemAsync('smartTravelToken', result.token);
      setNotice({ kind: 'success', text: mode === 'login' ? `Welcome back, ${result.user.fullName}!` : 'Your account is ready. You are signed in.' });
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not reach the server.' });
    } finally {
      setBusy(false);
    }
  }

  function changeMode() {
    setNotice(null);
    router.replace(mode === 'login' ? '/signup' : '/login');
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.backButton} onPress={goBack} accessibilityRole="button" accessibilityLabel="Back to welcome page">
            <Text style={styles.backLabel}>‹</Text>
          </Pressable>
          <View style={styles.authContent}>
            <View style={styles.intro}>
              <Text style={styles.title}>{mode === 'login' ? 'Welcome Back!' : 'Create Account'}</Text>
              <Text style={styles.subtitle}>{mode === 'login' ? 'Log in to continue your journey' : 'Start planning your next trip'}</Text>
            </View>
            {mode === 'register' && <Field value={fullName} onChangeText={setFullName} placeholder="Full Name" autoCapitalize="words" />}
            <Field value={email} onChangeText={setEmail} placeholder="Email Address" keyboardType="email-address" autoCapitalize="none" />
            {mode === 'register' && <Field value={phone} onChangeText={setPhone} placeholder="Phone Number" keyboardType="phone-pad" />}
            <PasswordInput value={password} onChangeText={setPassword} placeholder="Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} />
            {mode === 'register' && <PasswordInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
            {mode === 'register' ? (
              <View style={styles.roleArea}>
                <Text style={styles.roleLabel}>I am a:</Text>
                <View style={styles.roleRow}>
                  <RoleButton title="Traveler" selected={role === 'traveler'} onPress={() => setRole('traveler')} />
                  <RoleButton title="Travel Agency" selected={role === 'travel-agency'} onPress={() => setRole('travel-agency')} />
                </View>
              </View>
            ) : (
              <Pressable style={styles.forgot} onPress={() => setNotice({ kind: 'error', text: 'Password reset is not available yet. Please contact the administrator.' })}>
                <Text style={styles.link}>Forgot Password?</Text>
              </Pressable>
            )}
            {notice && <Text style={[styles.notice, notice.kind === 'error' ? styles.error : styles.success]}>{notice.text}</Text>}
            <Pressable style={[styles.primaryButton, busy && styles.disabled]} onPress={submit} disabled={busy} accessibilityRole="button">
              {busy ? <ActivityIndicator color="#fff" /> : <><Text style={styles.primaryLabel}>{mode === 'login' ? 'Log In' : 'Sign Up'}</Text><Text style={styles.arrow}>→</Text></>}
            </Pressable>
            <View style={styles.switchRow}>
              <Text style={styles.switchText}>{mode === 'login' ? 'Don’t have an account?' : 'Already have an account?'}</Text>
              <Pressable onPress={changeMode}><Text style={styles.link}>{mode === 'login' ? 'Sign Up' : 'Log In'}</Text></Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput {...props} style={styles.field} placeholderTextColor="#7d899c" autoCorrect={false} />;
}

function PasswordInput({ value, onChangeText, placeholder, visible, onToggle }: { value: string; onChangeText: (value: string) => void; placeholder: string; visible: boolean; onToggle: () => void }) {
  return (
    <View style={styles.passwordWrap}>
      <TextInput style={styles.passwordField} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#7d899c" secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} />
      <Pressable onPress={onToggle} hitSlop={10}><Text style={styles.visibility}>{visible ? 'Hide' : 'Show'}</Text></Pressable>
    </View>
  );
}

function RoleButton({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.roleButton, selected && styles.roleSelected]}><Text style={[styles.roleText, selected && styles.roleSelectedText]}>{title}</Text></Pressable>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, page: { flex: 1, backgroundColor: '#fff' },
  authScroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 25, paddingTop: 48, paddingBottom: 28 },
  backButton: { position: 'absolute', top: 14, left: 17, zIndex: 1, width: 40, height: 40, justifyContent: 'center' },
  backLabel: { color: '#145f4d', fontSize: 38, lineHeight: 42 },
  authContent: { width: '100%', gap: 13 },
  intro: { alignItems: 'center', marginBottom: 12 },
  title: { color: '#086247', fontSize: 29, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: '#273349', fontSize: 15, marginTop: 5, textAlign: 'center' },
  field: { height: 52, borderWidth: 1, borderColor: '#d6dddf', borderRadius: 28, paddingHorizontal: 18, color: '#172033', fontSize: 15 },
  passwordWrap: { height: 52, borderWidth: 1, borderColor: '#d6dddf', borderRadius: 28, paddingLeft: 18, paddingRight: 17, flexDirection: 'row', alignItems: 'center' },
  passwordField: { flex: 1, height: '100%', color: '#172033', fontSize: 15 }, visibility: { color: '#435468', fontSize: 12, fontWeight: '600' },
  forgot: { alignSelf: 'flex-end', paddingVertical: 2 }, link: { color: '#086247', fontSize: 13, fontWeight: '700' },
  roleArea: { gap: 8, marginTop: 2 }, roleLabel: { color: '#273349', fontSize: 13 }, roleRow: { flexDirection: 'row', gap: 9 },
  roleButton: { flex: 1, minHeight: 43, paddingHorizontal: 8, borderRadius: 24, borderWidth: 1, borderColor: '#b8d1c8', alignItems: 'center', justifyContent: 'center' },
  roleSelected: { backgroundColor: '#087356', borderColor: '#087356' }, roleText: { color: '#145d49', fontSize: 12, fontWeight: '600' }, roleSelectedText: { color: '#fff' },
  notice: { borderRadius: 12, padding: 11, fontSize: 13, lineHeight: 18 }, error: { color: '#8c2f2f', backgroundColor: '#fff0f0' }, success: { color: '#17613d', backgroundColor: '#effaf3' },
  primaryButton: { minHeight: 54, borderRadius: 30, backgroundColor: '#087356', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
  primaryLabel: { color: '#fff', fontSize: 16, fontWeight: '700' }, arrow: { color: '#fff', fontSize: 23, lineHeight: 25 }, disabled: { opacity: 0.65 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 5, flexWrap: 'wrap' }, switchText: { color: '#273349', fontSize: 13 },
});
