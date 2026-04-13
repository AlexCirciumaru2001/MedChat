import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react-native';

const SPECIALIZATIONS_RO = [
  'Medicină de familie',
  'Medicină internă',
  'Cardiologie',
  'Neurologie',
  'Pediatrie',
  'Neonatologie',
  'Chirurgie generală',
  'Chirurgie cardiovasculară',
  'Chirurgie toracică',
  'Ortopedie și traumatologie',
  'Neurochirurgie',
  'Urologie',
  'Ginecologie-obstetrică',
  'Oftalmologie',
  'ORL (Oto-rino-laringologie)',
  'Dermatologie',
  'Psihiatrie',
  'Psihiatrie pediatrică',
  'Oncologie medicală',
  'Radioterapie',
  'Hematologie',
  'Endocrinologie',
  'Reumatologie',
  'Gastroenterologie',
  'Hepatologie',
  'Nefrologie',
  'Pneumologie',
  'Boli infecțioase',
  'Alergologie și imunologie',
  'Anestezie și terapie intensivă',
  'Radiologie și imagistică medicală',
  'Medicină de urgență',
  'Medicină legală',
  'Medicina muncii',
  'Geriatrie și gerontologie',
  'Reabilitare medicală',
  'Nutriție și dietetică',
  'Stomatologie / Medicină dentară',
  'Laborator clinic',
  'Anatomie patologică',
  'Altele',
];
import { router } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { supabase } from '@/services/supabase';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [showSpecPicker, setShowSpecPicker] = useState(false);
  const [hospitalId, setHospitalId] = useState('');
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [showHospitalList, setShowHospitalList] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const signUp = useAuthStore((state) => state.signUp);

  useEffect(() => {
    fetchHospitals();
  }, []);

  const fetchHospitals = async () => {
    try {
      const { data } = await supabase.from('hospitals').select('id, name, city').order('city');
      setHospitals(data || []);
    } catch {
      setError('Nu s-au putut încărca spitalele');
    }
  };

  const isValidEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  };

  const handleSignUp = async () => {
    if (!email || !password || !fullName || !specialization) {
      setError('Completează toate câmpurile obligatorii');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Adresa de email nu este validă. Exemplu corect: nume@domeniu.ro');
      return;
    }
    if (password.length < 6) {
      setError('Parola trebuie să aibă minim 6 caractere');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await signUp(email, password, fullName, specialization, hospitalId);
      router.push('/(auth)/verify');
    } catch (err: any) {
      setError(err.message || 'Înregistrare eșuată');
    } finally {
      setLoading(false);
    }
  };

  const selectedHospital = hospitals.find((h) => h.id === hospitalId);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <View style={styles.header}>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>M</Text>
            </View>
            <Text style={styles.title}>Creare cont</Text>
            <Text style={styles.subtitle}>Înregistrare profesionist medical</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email *</Text>
              <TextInput
                placeholder="adresa@email.com"
                placeholderTextColor="#9ca3af"
                value={email}
                onChangeText={(v) => { setEmail(v); setEmailTouched(true); }}
                onBlur={() => setEmailTouched(true)}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
                style={[
                  styles.input,
                  emailTouched && email.length > 0 && !isValidEmail(email) && styles.inputError,
                ]}
              />
              {emailTouched && email.length > 0 && !isValidEmail(email) && (
                <Text style={styles.fieldError}>Format invalid. Exemplu: nume@domeniu.ro</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nume complet *</Text>
              <TextInput
                placeholder="Dr. Ionescu Maria"
                placeholderTextColor="#9ca3af"
                value={fullName}
                onChangeText={setFullName}
                editable={!loading}
                style={styles.input}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Specializare *</Text>
              <TouchableOpacity
                onPress={() => setShowSpecPicker(true)}
                style={[styles.selectInput, { flexDirection: 'row', alignItems: 'center' }]}
                disabled={loading}
              >
                <Text style={[styles.selectText, !specialization && styles.selectPlaceholder, { flex: 1 }]}>
                  {specialization || 'Selectează specializarea'}
                </Text>
                <ChevronDown size={16} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Spital (opțional)</Text>
              <TouchableOpacity
                onPress={() => setShowHospitalList(!showHospitalList)}
                style={styles.selectInput}
              >
                <Text style={[styles.selectText, !selectedHospital && styles.selectPlaceholder]}>
                  {selectedHospital
                    ? `${selectedHospital.name} (${selectedHospital.city})`
                    : 'Selectează spitalul'}
                </Text>
              </TouchableOpacity>
              {showHospitalList && (
                <ScrollView style={styles.hospitalList} nestedScrollEnabled>
                  {hospitals.map((h) => (
                    <TouchableOpacity
                      key={h.id}
                      onPress={() => {
                        setHospitalId(h.id);
                        setShowHospitalList(false);
                      }}
                      style={styles.hospitalOption}
                    >
                      <Text style={styles.hospitalText}>{h.name} — {h.city}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Parolă *</Text>
              <TextInput
                placeholder="minim 6 caractere"
                placeholderTextColor="#9ca3af"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
                style={styles.input}
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                Dupa inregistrare vei fi redirectionat catre verificarea identitatii medicale. Contul tau va fi activat dupa aprobarea de catre administrator.
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleSignUp}
              disabled={loading}
              style={[styles.button, loading && styles.buttonDisabled]}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Se creează contul...' : 'Creare cont'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/(auth)/signin')} style={styles.linkRow}>
              <Text style={styles.linkText}>Ai deja cont? </Text>
              <Text style={styles.link}>Autentifică-te</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <Modal visible={showSpecPicker} transparent animationType="slide" onRequestClose={() => setShowSpecPicker(false)}>
        <View style={styles.specModalOverlay}>
          <View style={styles.specModalContainer}>
            <View style={styles.specModalHeader}>
              <Text style={styles.specModalTitle}>Selectează specializarea</Text>
              <TouchableOpacity onPress={() => setShowSpecPicker(false)} style={styles.specModalClose}>
                <Text style={styles.specModalCloseText}>Închide</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={SPECIALIZATIONS_RO}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.specOption, specialization === item && styles.specOptionActive]}
                  onPress={() => { setSpecialization(item); setShowSpecPicker(false); }}
                >
                  <Text style={[styles.specOptionText, specialization === item && styles.specOptionTextActive]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f8fafc',
  },
  inner: {
    paddingHorizontal: 28,
    paddingVertical: 48,
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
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
    gap: 16,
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
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fff5f5',
  },
  fieldError: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 2,
  },
  selectInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#fff',
  },
  selectText: {
    fontSize: 15,
    color: '#0f172a',
  },
  selectPlaceholder: {
    color: '#9ca3af',
  },
  hospitalList: {
    maxHeight: 200,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    marginTop: 4,
  },
  hospitalOption: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  hospitalText: {
    fontSize: 14,
    color: '#374151',
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 10,
    padding: 12,
  },
  infoText: {
    fontSize: 13,
    color: '#1d4ed8',
    lineHeight: 20,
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
  specModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  specModalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 32,
  },
  specModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  specModalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  specModalClose: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  specModalCloseText: {
    fontSize: 14,
    color: '#0284c7',
    fontWeight: '600',
  },
  specOption: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f8fafc',
  },
  specOptionActive: {
    backgroundColor: '#eff6ff',
  },
  specOptionText: {
    fontSize: 15,
    color: '#374151',
  },
  specOptionTextActive: {
    color: '#0284c7',
    fontWeight: '600',
  },
});
