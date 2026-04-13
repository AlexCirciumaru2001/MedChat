import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/stores/authStore';
import { CircleCheck as CheckCircle, Circle as CircleIcon, ShieldCheck } from 'lucide-react-native';

const GDPR_VERSION = '1.0';

export default function GdprConsent() {
  const fetchProfile = useAuthStore((state) => state.fetchProfile);
  const [consent1, setConsent1] = useState(false);
  const [consent2, setConsent2] = useState(false);
  const [consent3, setConsent3] = useState(false);
  const [consent4, setConsent4] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const allChecked = consent1 && consent2 && consent3 && consent4;

  const handleAccept = async () => {
    if (!allChecked) {
      setError('Trebuie să accepti toate punctele pentru a continua.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Sesiune expirată.');
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          gdpr_accepted: true,
          gdpr_accepted_at: new Date().toISOString(),
          gdpr_version: GDPR_VERSION,
        })
        .eq('id', user.id);
      if (updateError) throw updateError;
      await fetchProfile();
      const { data: updatedProfile } = await supabase
        .from('profiles')
        .select('verification_status, role, email')
        .eq('id', user.id)
        .maybeSingle();
      const isAdmin = updatedProfile?.email === 'itrapidcn@gmail.com' || updatedProfile?.role === 'admin';
      if (isAdmin || updatedProfile?.verification_status === 'approved') {
        router.replace('/(tabs)/feed');
      } else {
        router.replace('/(auth)/pending');
      }
    } catch (err: any) {
      setError(err.message || 'A apărut o eroare. Încearcă din nou.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.iconWrap}>
            <ShieldCheck size={36} color="#0284c7" />
          </View>
          <Text style={styles.title}>Acord GDPR și Confidențialitate</Text>
          <Text style={styles.subtitle}>
            Înainte de a accesa platforma, citește și acceptă termenii de mai jos. Aceștia sunt
            obligatorii din punct de vedere legal.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Temei legal și scopul prelucrării</Text>
          <Text style={styles.body}>
            Platforma este operată de IT RAPID CN SRL, cu sediul în România, înregistrată conform
            legislației române. Prelucrăm datele tale cu caracter personal în baza:
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Art. 6(1)(b) GDPR</Text> – executarea contractului
            (contul și accesul la platformă);
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Art. 6(1)(f) GDPR</Text> – interese legitime (securitate,
            prevenirea fraudei);
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Art. 9(2)(a) GDPR</Text> – consimțământul tău explicit
            pentru datele din categoria specială (date profesionale medicale, documente de
            verificare).
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Datele colectate și durata păstrării</Text>
          <Text style={styles.body}>
            Colectăm și prelucrăm următoarele categorii de date:
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Date de cont</Text> – nume, email, specializare, spital
            afiliat. Păstrate pe durata contului activ + 5 ani după ștergere.
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Documente de verificare</Text> – foto diplomă, selfie.
            Șterse după verificarea manuală de admin, cel mai târziu la ștergerea contului + 1 an.
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Postări și mesaje</Text> – conținut publicat pe platformă.
            Păstrat pe durata contului; șters în 90 de zile de la ștergerea contului.
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Jurnale de securitate</Text> – activitate, IP, sesiuni.
            Maxim 1 an.
          </Text>
          <Text style={[styles.body, { marginTop: 8 }]}>
            Datele tale nu sunt vândute, nu sunt transmise unor terți în scopuri comerciale și nu
            sunt utilizate pentru publicitate.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Confidențialitatea datelor pacienților</Text>
          <Text style={styles.body}>
            În calitate de profesionist medical, ești supus obligației de secret profesional conform:
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Art. 21-25 din Legea nr. 46/2003</Text> privind drepturile
            pacientului – confidențialitatea datelor medicale este obligatorie inclusiv după decesul
            pacientului;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Art. 17-20 din Codul de Deontologie Medicală CMR</Text> –
            secretul profesional este o obligație fundamentală a medicului;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Art. 227 din Codul Penal Român</Text> – divulgarea fără
            drept a datelor private constituie infracțiune.
          </Text>
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Orice caz clinic postat pe platformă trebuie să fie complet anonimizat înainte de
              publicare. Este interzis să postezi: numele pacientului, CNP-ul, numărul fișei
              medicale, fotografii identificabile, sau orice combinație de date care ar putea duce la
              identificarea individului. Responsabilitatea anonimizării revine exclusiv medicului
              care postează.
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Drepturile tale (Art. 15-22 GDPR)</Text>
          <Text style={styles.body}>Ai dreptul la:</Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Acces</Text> – să soliciti o copie a datelor tale;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Rectificare</Text> – corectarea datelor inexacte;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Ștergere</Text> – "dreptul de a fi uitat", cu excepțiile
            legale aplicabile;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Restricționare</Text> – limitarea prelucrării în caz de
            contestație;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Portabilitate</Text> – primirea datelor în format
            structurat;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Opoziție</Text> – refuzul prelucrării în baza
            interesului legitim;
          </Text>
          <Text style={styles.bullet}>
            • <Text style={styles.bold}>Plângere la ANSPDCP</Text> – Autoritatea Națională de
            Supraveghere, anspdcp@dataprotection.ro, tel. +40 318 059 211.
          </Text>
          <Text style={[styles.body, { marginTop: 8 }]}>
            Pentru exercitarea drepturilor, contactează: <Text style={styles.bold}>contact@itrapid.ro</Text>
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. Cod de conduită și conținut interzis</Text>
          <Text style={styles.body}>
            Prin utilizarea platformei te obligi să:
          </Text>
          <Text style={styles.bullet}>
            • Respecți colegii medici – sunt interzise denigrarea, hărțuirea, limbajul jignitor
            sau comportamentul neadecvat față de orice utilizator;
          </Text>
          <Text style={styles.bullet}>
            • Nu postezi date identificabile ale pacienților (vezi secțiunea 3);
          </Text>
          <Text style={styles.bullet}>
            • Nu publici publicitate mascată pentru produse farmaceutice sau dispozitive medicale;
          </Text>
          <Text style={styles.bullet}>
            • Nu faci afirmații medicale nefondate sau promovezi off-label de medicamente;
          </Text>
          <Text style={styles.bullet}>
            • Nu uzurpezi identitatea altui medic sau a altei instituții;
          </Text>
          <Text style={styles.bullet}>
            • Raportezi imediat conținut care poate include date identificabile ale pacienților.
          </Text>
          <Text style={[styles.body, { marginTop: 8 }]}>
            Încălcarea acestor reguli poate duce la: suspendarea contului, sesizarea CMR pentru
            cercetare disciplinară, sesizarea ANSPDCP pentru încălcarea GDPR și/sau răspundere
            penală conform Codului Penal.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. Limitarea răspunderii platformei</Text>
          <Text style={styles.body}>
            IT RAPID CN SRL nu este furnizor de servicii medicale, nu operează un sistem de
            telemedicină și nu este operator de înregistrări medicale oficiale conform Legii
            nr. 95/2006. Platforma este un instrument de comunicare profesională între medici.
          </Text>
          <Text style={[styles.body, { marginTop: 8 }]}>
            Platforma nu răspunde pentru conținutul postat de utilizatori. Fiecare medic poartă
            responsabilitatea exclusivă pentru conformitatea postărilor sale cu legislația în vigoare.
          </Text>
          <Text style={[styles.body, { marginTop: 8 }]}>
            Legea aplicabilă: dreptul român, inclusiv GDPR, Legea nr. 190/2018, Legea nr. 46/2003,
            Legea nr. 365/2002. Instanța competentă: instanțele din România.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>7. Notificări și modificări</Text>
          <Text style={styles.body}>
            Modificările materiale ale acestor termeni vor fi comunicate cu cel puțin 30 de zile
            înainte prin email. Continuarea utilizării platformei după notificare constituie
            acceptul modificărilor. Modificările care necesită consimțământ explicit vor genera o
            nouă cerere de acord.
          </Text>
          <Text style={[styles.body, { marginTop: 8 }]}>
            <Text style={styles.bold}>Versiunea documentului:</Text> {GDPR_VERSION} —{' '}
            <Text style={styles.bold}>Data intrării în vigoare:</Text> 13 Aprilie 2026
          </Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.consentHeader}>Confirmă acordul tău</Text>
        <Text style={styles.consentSubtitle}>
          Toate punctele de mai jos sunt obligatorii pentru accesul la platformă:
        </Text>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <ConsentItem
          checked={consent1}
          onToggle={() => setConsent1(!consent1)}
          text="Am citit și înțeleg Politica de Confidențialitate. Îmi exprim consimțământul explicit (Art. 9(2)(a) GDPR) pentru prelucrarea datelor mele profesionale medicale (specializare, documente de verificare) în scopul funcționării platformei."
        />
        <ConsentItem
          checked={consent2}
          onToggle={() => setConsent2(!consent2)}
          text="Înțeleg și accept că sunt personal responsabil să anonimizez complet datele pacienților înainte de orice postare pe platformă, conform Legii nr. 46/2003, Codului de Deontologie Medicală CMR și Art. 227 din Codul Penal Român."
        />
        <ConsentItem
          checked={consent3}
          onToggle={() => setConsent3(!consent3)}
          text="Accept Codul de Conduită al platformei și mă oblig să nu adopt comportamente denigratoare, hărțuire sau limbaj neadecvat față de colegii medici sau față de orice utilizator al platformei."
        />
        <ConsentItem
          checked={consent4}
          onToggle={() => setConsent4(!consent4)}
          text="Am luat la cunoștință că această platformă nu constituie un serviciu de telemedicină, nu înlocuiește înregistrările medicale oficiale și că IT RAPID CN SRL nu răspunde pentru conținutul postat de utilizatori."
        />

        <TouchableOpacity
          onPress={handleAccept}
          disabled={loading || !allChecked}
          style={[styles.button, (!allChecked || loading) && styles.buttonDisabled]}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Accept și continui</Text>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            IT RAPID CN SRL • contact@itrapid.ro • ANSPDCP: anspdcp@dataprotection.ro
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function ConsentItem({
  checked,
  onToggle,
  text,
}: {
  checked: boolean;
  onToggle: () => void;
  text: string;
}) {
  return (
    <TouchableOpacity style={styles.consentItem} onPress={onToggle} activeOpacity={0.7}>
      <View style={styles.checkbox}>
        {checked ? (
          <CheckCircle size={24} color="#0284c7" />
        ) : (
          <CircleIcon size={24} color="#cbd5e1" />
        )}
      </View>
      <Text style={styles.consentText}>{text}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 10,
  },
  body: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 21,
  },
  bullet: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 21,
    marginTop: 5,
    paddingLeft: 4,
  },
  bold: {
    fontWeight: '700',
    color: '#0f172a',
  },
  warningBox: {
    backgroundColor: '#fef3c7',
    borderRadius: 10,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  warningText: {
    fontSize: 13,
    color: '#92400e',
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 24,
  },
  consentHeader: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 6,
  },
  consentSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 20,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
    color: '#dc2626',
    textAlign: 'center',
  },
  consentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    marginBottom: 10,
  },
  checkbox: {
    marginTop: 1,
  },
  consentText: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    lineHeight: 21,
  },
  button: {
    backgroundColor: '#0284c7',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  buttonDisabled: {
    backgroundColor: '#94a3b8',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  footerText: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
  },
});
