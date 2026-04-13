import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useState } from 'react';
import { router, Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { Eye, EyeOff } from 'lucide-react-native';
import { WebView } from 'react-native-webview';

const VIDEO_HTML = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#0c2340;height:100vh;overflow:hidden;position:relative;font-family:-apple-system,sans-serif}video{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover}.overlay{position:absolute;top:0;left:0;width:100%;height:100%;background:linear-gradient(160deg,rgba(2,100,180,0.45)0%,rgba(8,18,36,0.88)100%);display:flex;flex-direction:column;justify-content:flex-end;padding:18px 20px 22px}.badge{display:inline-block;background:rgba(56,189,248,0.22);border:1px solid rgba(56,189,248,0.45);border-radius:20px;color:#7dd3fc;font-size:11px;font-weight:600;padding:3px 10px;margin-bottom:10px;width:fit-content}.title{color:#fff;font-size:19px;font-weight:800;line-height:1.25;margin-bottom:14px;letter-spacing:-0.3px}.features{display:flex;flex-direction:column;gap:8px}.feature{display:flex;align-items:flex-start;gap:9px}.icon{width:18px;height:18px;border-radius:9px;background:rgba(56,189,248,0.25);display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;font-size:9px}.text{color:#cde9ff;font-size:12px;line-height:1.45}</style></head><body><video autoplay muted loop playsinline src="https://videos.pexels.com/video-files/5722217/5722217-uhd_2560_1440_25fps.mp4"></video><div class="overlay"><span class="badge">MedChat &mdash; Rețeaua Medicilor</span><div class="title">Colaborează instant cu colegii tăi medici</div><div class="features"><div class="feature"><div class="icon">&#9679;</div><span class="text">Răspunsuri rapide de la specialiști în aceeași ramură</span></div><div class="feature"><div class="icon">&#9679;</div><span class="text">Comunicare formală, verificată și securizată</span></div><div class="feature"><div class="icon">&#9679;</div><span class="text">Calculator medical, noutăți și resurse clinice</span></div></div></div></body></html>`;

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const signIn = useAuthStore((state) => state.signIn);

  const handleSignIn = async () => {
    if (!email || !password) {
      setError('Introdu email-ul și parola');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const profile = await signIn(email, password);
      const isAdmin = email === 'itrapidcn@gmail.com' || profile?.role === 'admin';
      if (isAdmin || profile?.verification_status === 'approved') {
        if (!isAdmin && !profile?.gdpr_accepted) {
          setRedirectTo('/(auth)/gdpr');
        } else {
          setRedirectTo('/(tabs)/feed');
        }
      } else if (!profile?.gdpr_accepted && profile?.verification_status !== 'unverified') {
        setRedirectTo('/(auth)/gdpr');
      } else {
        setRedirectTo('/(auth)/pending');
      }
    } catch (err: any) {
      setError(err.message || 'Autentificare eșuată');
      setLoading(false);
    }
  };

  if (redirectTo) {
    return <Redirect href={redirectTo as any} />;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {Platform.OS !== 'web' && (
        <WebView
          source={{ html: VIDEO_HTML }}
          style={styles.videoContainer}
          scrollEnabled={false}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
        />
      )}
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <View style={styles.header}>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>M</Text>
            </View>
            <Text style={styles.title}>Bun venit</Text>
            <Text style={styles.subtitle}>Accesează comunitatea medicală</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                placeholder="adresa@email.com"
                placeholderTextColor="#9ca3af"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
                style={styles.input}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Parolă</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  placeholder="••••••••"
                  placeholderTextColor="#9ca3af"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  editable={!loading}
                  style={[styles.input, styles.passwordInput]}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeButton}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  {showPassword
                    ? <EyeOff size={18} color="#9ca3af" />
                    : <Eye size={18} color="#9ca3af" />}
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSignIn}
              disabled={loading}
              style={[styles.button, loading && styles.buttonDisabled]}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Se conectează...' : 'Autentificare'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/(auth)/signup')} style={styles.linkRow}>
              <Text style={styles.linkText}>Nu ai cont? </Text>
              <Text style={styles.link}>Înregistrează-te</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  videoContainer: {
    width: '100%',
    height: 220,
  },
  container: {
    flexGrow: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
  },
  inner: {
    paddingHorizontal: 28,
    paddingVertical: 32,
  },
  passwordWrapper: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 46,
  },
  eyeButton: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  error: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
  },
  form: {
    gap: 18,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    backgroundColor: '#fff',
    color: '#0f172a',
  },
  button: {
    backgroundColor: '#0284c7',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    backgroundColor: '#94a3b8',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  linkText: {
    color: '#64748b',
    fontSize: 14,
  },
  link: {
    color: '#0284c7',
    fontSize: 14,
    fontWeight: '600',
  },
});
