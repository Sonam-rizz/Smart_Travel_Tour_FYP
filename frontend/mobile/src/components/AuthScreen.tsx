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
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

type Mode = 'login' | 'register';
type Role = 'traveler' | 'travel-agency';
type Notice = { kind: 'error' | 'success'; text: string } | null;
type OtpPurpose = 'registration' | 'password-reset';
type OtpStep = 'sent' | 'verify' | 'reset' | null;
type AgencyDocument = { uri: string; name: string; mimeType: string; size: number };

const host = Constants.expoConfig?.hostUri?.split(':')[0];
const API_BASE = (process.env.EXPO_PUBLIC_API_URL || `http://${host || 'localhost'}:4000/api`).replace(/\/$/, '');

function passwordRequirementsMet(value: string) {
  return /[0-9]/.test(value) && /[^A-Za-z0-9\s]/.test(value);
}

function passwordRequirementMessage(value: string) {
  const missing = [];
  if (!/[0-9]/.test(value)) missing.push('number');
  if (!/[^A-Za-z0-9\s]/.test(value)) missing.push('special character');
  return missing.length ? `Add a ${missing.join(' and a ')}.` : 'Requirements met';
}

export default function AuthScreen({ mode }: { mode: Mode }) {
  const [role, setRole] = useState<Role>('traveler');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState<OtpPurpose>('registration');
  const [otpStep, setOtpStep] = useState<OtpStep>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpDestination, setOtpDestination] = useState('your email address');
  const [developmentCode, setDevelopmentCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agencyDocument, setAgencyDocument] = useState<AgencyDocument | null>(null);
  const [agencyPendingComplete, setAgencyPendingComplete] = useState(false);

  async function chooseAgencyDocument() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], copyToCacheDirectory: true, multiple: false });
      if (result.canceled) return;
      const file = result.assets[0];
      const mimeType = file.mimeType || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
      if (file.size && file.size > 3 * 1024 * 1024) {
        setNotice({ kind: 'error', text: 'Choose a company document smaller than 3 MB.' });
        return;
      }
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(mimeType)) {
        setNotice({ kind: 'error', text: 'Choose a PDF, JPG, or PNG company document.' });
        return;
      }
      setAgencyDocument({ uri: file.uri, name: file.name, mimeType, size: file.size || 0 });
      setNotice(null);
    } catch {
      setNotice({ kind: 'error', text: 'The company document could not be selected. Please try again.' });
    }
  }

  async function submit() {
    setNotice(null);
    if (mode === 'register' && password !== confirmPassword) {
      setNotice({ kind: 'error', text: 'Your passwords do not match.' });
      return;
    }
    if (mode === 'register' && !passwordRequirementsMet(password)) {
      setNotice({ kind: 'error', text: 'Include at least one number and one special character in your password.' });
      return;
    }
    if (mode === 'register' && role === 'travel-agency' && !agencyDocument) {
      setNotice({ kind: 'error', text: 'Attach your company document before signing up.' });
      return;
    }
    setBusy(true);
    try {
      const endpoint = mode === 'register' ? 'register' : forgotPassword ? 'forgot-password' : 'login';
      const payload: Record<string, string> = mode === 'register'
        ? { fullName: fullName.trim(), email: email.trim(), phone, password, confirmPassword, role }
        : forgotPassword ? { email: email.trim() } : { email: email.trim(), password };
      if (mode === 'register' && role === 'travel-agency' && agencyDocument) {
        payload.documentName = agencyDocument.name;
        payload.documentType = agencyDocument.mimeType;
        payload.documentData = await new File(agencyDocument.uri).base64();
      }
      const response = await fetch(`${API_BASE}/auth/${endpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Something went wrong. Please try again.');
      if (mode === 'register' || forgotPassword) {
        setOtpPurpose(mode === 'register' ? 'registration' : 'password-reset');
        setOtpDestination(result.destination ?? 'your email address');
        setDevelopmentCode(result.developmentCode ?? '');
        setOtpCode('');
        setOtpStep('sent');
        return;
      }
      if (result.user?.role === 'travel-agency' && result.user.agencyApprovalStatus !== 'approved') {
        throw new Error('Your agency application is awaiting admin review. We will email you after a decision.');
      }
      await SecureStore.setItemAsync('smartTravelToken', result.token);
      await SecureStore.setItemAsync('smartTravelName', result.user?.fullName || 'Traveler');
      await SecureStore.setItemAsync('smartTravelRole', result.user?.role || 'traveler');
      router.replace('/dashboard' as never);
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not reach the server.' });
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setNotice(null);
    if (!/^\d{6}$/.test(otpCode)) {
      setNotice({ kind: 'error', text: 'Enter the six-digit verification code.' });
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/auth/verify-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), code: otpCode, purpose: otpPurpose }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'The code could not be verified.');
      if (otpPurpose === 'password-reset') {
        setResetToken(result.resetToken);
        setOtpStep('reset');
      } else {
        if (result.agencyApprovalPending) {
          setAgencyPendingComplete(true);
          setOtpStep(null);
          return;
        }
        await SecureStore.setItemAsync('smartTravelToken', result.token);
        await SecureStore.setItemAsync('smartTravelName', result.user?.fullName || 'Traveler');
        await SecureStore.setItemAsync('smartTravelRole', 'traveler');
        router.replace('/dashboard' as never);
      }
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'The code could not be verified.' });
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/auth/resend-otp`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), purpose: otpPurpose }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'A new code could not be sent.');
      setOtpDestination(result.destination ?? otpDestination);
      setDevelopmentCode(result.developmentCode ?? '');
      setOtpCode('');
      setNotice({ kind: 'success', text: 'A new code has been sent.' });
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'A new code could not be sent.' });
    } finally {
      setBusy(false);
    }
  }

  async function saveNewPassword() {
    setNotice(null);
    if (newPassword.length < 8) {
      setNotice({ kind: 'error', text: 'Password must be at least 8 characters.' });
      return;
    }
    if (!passwordRequirementsMet(newPassword)) {
      setNotice({ kind: 'error', text: 'Include at least one number and one special character in your password.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setNotice({ kind: 'error', text: 'Your passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resetToken}` }, body: JSON.stringify({ password: newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Your password could not be updated.');
      router.replace('/login');
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Your password could not be updated.' });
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

  if (otpStep) {
    return (
      <View style={styles.page}>
        <ScrollView contentContainerStyle={styles.otpPage} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.backButton} onPress={() => { setOtpStep(otpStep === 'sent' ? null : 'sent'); setNotice(null); }} accessibilityRole="button" accessibilityLabel="Go back">
            <Text style={styles.backLabel}>‹</Text>
          </Pressable>
          {otpStep === 'sent' ? <View style={styles.otpContent}>
            <Text style={styles.otpTitle}>{developmentCode ? 'Development code ready' : 'Code sent!'}</Text>
            <Text style={styles.otpSubtitle}>{developmentCode ? 'SMTP isn’t configured, so no email was sent. Use the local code below to continue.' : `We’ve sent a 6-digit verification code to ${otpDestination}.`}</Text>
            {developmentCode ? <Text style={styles.devCode}>Local development code: {developmentCode}</Text> : null}
            <Pressable style={styles.otpButton} onPress={() => { setOtpStep('verify'); setNotice(null); }}><Text style={styles.otpButtonText}>Enter verification code</Text></Pressable>
            <Text style={styles.otpFootnote}>Check your inbox to continue</Text>
          </View> : otpStep === 'verify' ? <View style={styles.otpContent}>
            <Text style={styles.otpTitle}>Verify your email</Text>
            <Text style={styles.otpSubtitle}>Enter the 6-digit code we sent to {otpDestination}</Text>
            <Text style={styles.otpLabel}>Verification code</Text>
            <View style={styles.otpInputs}>
              {Array.from({ length: 6 }, (_, index) => <TextInput key={index} value={otpCode[index] ?? ''} onChangeText={(value) => {
                const digits = value.replace(/\D/g, '');
                if (digits.length > 1 && index === 0) setOtpCode(digits.slice(0, 6));
                else { const next = otpCode.split(''); next[index] = digits.slice(-1); setOtpCode(next.join('').slice(0, 6)); }
              }} style={styles.otpInput} keyboardType="number-pad" maxLength={index === 0 ? 6 : 1} accessibilityLabel={`Digit ${index + 1}`} />)}
            </View>
            {notice && <Text style={[styles.notice, notice.kind === 'error' ? styles.error : styles.success]}>{notice.text}</Text>}
            <Pressable style={[styles.otpButton, busy && styles.disabled]} onPress={verifyCode} disabled={busy}><Text style={styles.otpButtonText}>{busy ? 'Verifying…' : 'Verify code'}</Text></Pressable>
            <View style={styles.otpLinkRow}><Text style={styles.otpFootnote}>Didn’t receive an email? </Text><Pressable onPress={resendCode} disabled={busy}><Text style={styles.link}>Resend code</Text></Pressable></View>
            {developmentCode ? <Text style={styles.devCode}>Local development code: {developmentCode}</Text> : null}
            <View style={styles.otpLinkRow}><Text style={styles.otpFootnote}>Wrong email? </Text><Pressable onPress={() => { setOtpStep(null); setForgotPassword(otpPurpose === 'password-reset'); }}><Text style={styles.link}>Change email</Text></Pressable></View>
          </View> : <View style={styles.otpContent}>
            <Text style={styles.otpTitle}>Create a new password</Text>
            <Text style={styles.otpSubtitle}>Choose a new password for your account.</Text>
            <TextInput style={styles.field} value={newPassword} onChangeText={(value) => { setNewPassword(value); if (!passwordRequirementsMet(value)) setConfirmNewPassword(''); }} placeholder="New password" placeholderTextColor="#7d899c" secureTextEntry={!showPassword} autoCapitalize="none" />
            <TextInput style={[styles.field, !passwordRequirementsMet(newPassword) && styles.fieldDisabled]} value={confirmNewPassword} onChangeText={setConfirmNewPassword} placeholder="Confirm new password" placeholderTextColor="#7d899c" secureTextEntry={!showPassword} autoCapitalize="none" editable={passwordRequirementsMet(newPassword)} />
            {newPassword.length > 0 && <Text style={[styles.passwordHint, passwordRequirementsMet(newPassword) && styles.passwordRequirementMet]}>{passwordRequirementMessage(newPassword)}</Text>}
            {notice && <Text style={[styles.notice, notice.kind === 'error' ? styles.error : styles.success]}>{notice.text}</Text>}
            <Pressable style={[styles.otpButton, (busy || !passwordRequirementsMet(newPassword)) && styles.disabled]} onPress={saveNewPassword} disabled={busy || !passwordRequirementsMet(newPassword)}><Text style={styles.otpButtonText}>{busy ? 'Updating…' : 'Update password'}</Text></Pressable>
          </View>}
        </ScrollView>
      </View>
    );
  }

  if (agencyPendingComplete) {
    return <View style={styles.page}><View style={styles.pendingContent}><Text style={styles.pendingIcon}>✓</Text><Text style={styles.otpTitle}>Application sent for review</Text><Text style={styles.otpSubtitle}>Your email is verified and your company document was sent to the admin. We’ll email you when your agency is approved.</Text><Pressable style={styles.otpButton} onPress={() => router.replace('/login')}><Text style={styles.otpButtonText}>Go to log in</Text></Pressable></View></View>;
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
              <Text style={styles.title}>{forgotPassword ? 'Reset Password' : mode === 'login' ? 'Welcome Back!' : 'Create Account'}</Text>
              <Text style={styles.subtitle}>{forgotPassword ? 'We’ll send a verification code to your email' : mode === 'login' ? 'Log in to continue your journey' : role === 'travel-agency' ? 'Register your travel agency for verification' : 'Start planning your next trip'}</Text>
            </View>
            {mode === 'register' && <Field value={fullName} onChangeText={setFullName} placeholder={role === 'travel-agency' ? 'Full Name / Agency Name' : 'Full Name'} autoCapitalize="words" />}
            <Field value={email} onChangeText={setEmail} placeholder="example@email.com" keyboardType="email-address" autoCapitalize="none" />
            {mode === 'register' && <Field value={phone} onChangeText={(value) => setPhone(value.replace(/\D/g, '').slice(0, 10))} placeholder="Phone Number" keyboardType="number-pad" maxLength={10} />}
            {!(mode === 'login' && forgotPassword) && <PasswordInput value={password} onChangeText={(value) => { setPassword(value); if (!passwordRequirementsMet(value)) setConfirmPassword(''); }} placeholder="Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} />}
            {mode === 'register' && <PasswordInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} disabled={!passwordRequirementsMet(password)} />}
            {mode === 'register' && password.length > 0 && <Text style={[styles.passwordHint, passwordRequirementsMet(password) && styles.passwordRequirementMet]}>{passwordRequirementMessage(password)}</Text>}
            {mode === 'register' ? (
              <View style={styles.roleArea}>
                <Text style={styles.roleLabel}>I am a:</Text>
                <View style={styles.roleRow}>
                  <RoleButton title="Traveler" selected={role === 'traveler'} onPress={() => { setRole('traveler'); setAgencyDocument(null); }} />
                  <RoleButton title="Travel Agency" selected={role === 'travel-agency'} onPress={() => setRole('travel-agency')} />
                </View>
              </View>
            ) : !forgotPassword ? (
              <Pressable style={styles.forgot} onPress={() => { setForgotPassword(true); setNotice(null); }}>
                <Text style={styles.link}>Forgot Password?</Text>
              </Pressable>
            ) : <Pressable style={styles.forgot} onPress={() => setForgotPassword(false)}><Text style={styles.link}>Back to log in</Text></Pressable>}
            {mode === 'register' && role === 'travel-agency' && <View style={styles.documentArea}>
              <Text style={styles.roleLabel}>Company Document</Text>
              <Pressable style={styles.documentButton} onPress={() => void chooseAgencyDocument()} accessibilityRole="button"><Text numberOfLines={1} style={styles.documentName}>{agencyDocument?.name || 'Upload Company Document (PDF / JPG)'}</Text><Text style={styles.documentAttach}>{agencyDocument ? 'Change' : 'Attach'}</Text></Pressable>
            </View>}
            {notice && <Text style={[styles.notice, notice.kind === 'error' ? styles.error : styles.success]}>{notice.text}</Text>}
              <Pressable style={[styles.primaryButton, (busy || (mode === 'register' && (!passwordRequirementsMet(password) || (role === 'travel-agency' && !agencyDocument)))) && styles.disabled]} onPress={submit} disabled={busy || (mode === 'register' && (!passwordRequirementsMet(password) || (role === 'travel-agency' && !agencyDocument)))} accessibilityRole="button">
              {busy ? <ActivityIndicator color="#fff" /> : <><Text style={styles.primaryLabel}>{forgotPassword ? 'Send verification code' : mode === 'login' ? 'Log In' : 'Sign Up'}</Text>{!forgotPassword && <Text style={styles.arrow}>→</Text>}</>}
            </Pressable>
            {!forgotPassword && <View style={styles.switchRow}>
              <Text style={styles.switchText}>{mode === 'login' ? 'Don’t have an account?' : 'Already have an account?'}</Text>
              <Pressable onPress={changeMode}><Text style={styles.link}>{mode === 'login' ? 'Sign Up' : 'Log In'}</Text></Pressable>
            </View>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput {...props} style={styles.field} placeholderTextColor="#7d899c" autoCorrect={false} />;
}

function PasswordInput({ value, onChangeText, placeholder, visible, onToggle, disabled = false }: { value: string; onChangeText: (value: string) => void; placeholder: string; visible: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <View style={[styles.passwordWrap, disabled && styles.fieldDisabled]}>
      <TextInput style={styles.passwordField} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#7d899c" secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} editable={!disabled} />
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
  otpPage: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 25, paddingTop: 60, paddingBottom: 30 },
  otpContent: { width: '100%', alignItems: 'center', gap: 12 },
  otpTitle: { color: '#202624', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  otpSubtitle: { color: '#65716e', fontSize: 12, lineHeight: 17, textAlign: 'center', marginBottom: 5 },
  otpButton: { width: '100%', minHeight: 44, borderRadius: 24, backgroundColor: '#005e5a', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  otpButtonText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  otpFootnote: { color: '#65716e', fontSize: 10 },
  devCode: { color: '#00645f', fontSize: 11, fontWeight: '600' },
  otpLabel: { alignSelf: 'flex-start', color: '#394643', fontSize: 10 },
  otpInputs: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', gap: 5 },
  otpInput: { flex: 1, height: 43, minWidth: 0, borderWidth: 1, borderColor: '#d5dfdc', borderRadius: 11, textAlign: 'center', color: '#183d39', fontSize: 17, fontWeight: '600' },
  otpLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  passwordHint: { alignSelf: 'flex-start', color: '#65716e', fontSize: 10, lineHeight: 14, marginTop: -5 }, passwordRequirementMet: { color: '#08765b' },
  backButton: { position: 'absolute', top: 14, left: 17, zIndex: 1, width: 40, height: 40, justifyContent: 'center' },
  backLabel: { color: '#145f4d', fontSize: 38, lineHeight: 42 },
  authContent: { width: '100%', gap: 13 },
  pendingContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, gap: 14 }, pendingIcon: { width: 54, height: 54, borderRadius: 27, overflow: 'hidden', backgroundColor: '#e4f7ed', color: '#08724c', textAlign: 'center', textAlignVertical: 'center', fontSize: 30, fontWeight: '800' },
  intro: { alignItems: 'center', marginBottom: 12 },
  title: { color: '#086247', fontSize: 29, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: '#273349', fontSize: 15, marginTop: 5, textAlign: 'center' },
  field: { height: 52, borderWidth: 1, borderColor: '#d6dddf', borderRadius: 28, paddingHorizontal: 18, color: '#172033', fontSize: 15 }, fieldDisabled: { opacity: 0.55 },
  passwordWrap: { height: 52, borderWidth: 1, borderColor: '#d6dddf', borderRadius: 28, paddingLeft: 18, paddingRight: 17, flexDirection: 'row', alignItems: 'center' },
  passwordField: { flex: 1, height: '100%', color: '#172033', fontSize: 15 }, visibility: { color: '#435468', fontSize: 12, fontWeight: '600' },
  forgot: { alignSelf: 'flex-end', paddingVertical: 2 }, link: { color: '#086247', fontSize: 13, fontWeight: '700' },
  roleArea: { gap: 8, marginTop: 2 }, roleLabel: { color: '#273349', fontSize: 13 }, roleRow: { flexDirection: 'row', gap: 9 },
  roleButton: { flex: 1, minHeight: 43, paddingHorizontal: 8, borderRadius: 24, borderWidth: 1, borderColor: '#b8d1c8', alignItems: 'center', justifyContent: 'center' },
  documentArea: { gap: 7 }, documentButton: { height: 48, borderWidth: 1, borderColor: '#d0d9d4', borderRadius: 26, backgroundColor: '#f4f6f4', paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }, documentName: { flex: 1, color: '#496057', fontSize: 12 }, documentAttach: { color: '#005d49', fontSize: 12, fontWeight: '700' },
  roleSelected: { backgroundColor: '#087356', borderColor: '#087356' }, roleText: { color: '#145d49', fontSize: 12, fontWeight: '600' }, roleSelectedText: { color: '#fff' },
  notice: { borderRadius: 12, padding: 11, fontSize: 13, lineHeight: 18 }, error: { color: '#8c2f2f', backgroundColor: '#fff0f0' }, success: { color: '#17613d', backgroundColor: '#effaf3' },
  primaryButton: { minHeight: 54, borderRadius: 30, backgroundColor: '#087356', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
  primaryLabel: { color: '#fff', fontSize: 16, fontWeight: '700' }, arrow: { color: '#fff', fontSize: 23, lineHeight: 25 }, disabled: { opacity: 0.65 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 5, flexWrap: 'wrap' }, switchText: { color: '#273349', fontSize: 13 },
});
