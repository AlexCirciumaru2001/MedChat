import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Zap, X, Check } from 'lucide-react-native';

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
  remaining: number;
}

export default function PaywallModal({ visible, onClose, remaining }: PaywallModalProps) {
  const isAtLimit = remaining <= 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={20} color="#6b7280" />
          </TouchableOpacity>

          <View style={styles.iconWrapper}>
            <Zap size={36} color="#0284c7" />
          </View>

          <Text style={styles.title}>
            {isAtLimit ? 'Limită gratuită atinsă' : `${remaining} acțiuni gratuite rămase`}
          </Text>

          <Text style={styles.subtitle}>
            {isAtLimit
              ? 'Ai folosit toate cele 50 de acțiuni gratuite. Fă upgrade pentru a continua să publici, comentezi și trimiți mesaje.'
              : `Îți mai rămân ${remaining} acțiuni gratuite. Fă upgrade pentru acces nelimitat.`}
          </Text>

          <View style={styles.featureList}>
            {['Postări și comentarii nelimitate', 'Mesaje nelimitate', 'Acces grup spital', 'Suport prioritar'].map((f) => (
              <View key={f} style={styles.featureRow}>
                <Check size={16} color="#0284c7" />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>

          <View style={styles.plansRow}>
            <View style={styles.planCard}>
              <Text style={styles.planPrice}>1 €</Text>
              <Text style={styles.planPeriod}>/ lună</Text>
              <Text style={styles.planLabel}>Plan lunar</Text>
            </View>
            <View style={[styles.planCard, styles.planCardBest]}>
              <View style={styles.bestBadge}>
                <Text style={styles.bestBadgeText}>Mai avantajos</Text>
              </View>
              <Text style={[styles.planPrice, styles.planPriceBest]}>12 €</Text>
              <Text style={[styles.planPeriod, styles.planPeriodBest]}>/ an</Text>
              <Text style={[styles.planLabel, styles.planLabelBest]}>Plan anual</Text>
            </View>
          </View>

          <View style={styles.webNote}>
            <Text style={styles.webNoteText}>
              Contactează-ne la{' '}
              <Text style={styles.webNoteEmail}>itrapidcn@gmail.com</Text>
              {' '}pentru a activa abonamentul.
            </Text>
          </View>

          {!isAtLimit && (
            <TouchableOpacity onPress={onClose} style={styles.laterButton}>
              <Text style={styles.laterButtonText}>Continuă cu planul gratuit</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 28,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 4,
  },
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  featureList: {
    width: '100%',
    gap: 10,
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    fontSize: 14,
    color: '#374151',
  },
  plansRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 16,
  },
  planCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  planCardBest: {
    borderColor: '#0284c7',
    backgroundColor: '#eff6ff',
    position: 'relative',
  },
  bestBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  bestBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '700',
  },
  planPrice: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1f2937',
    marginTop: 8,
  },
  planPriceBest: {
    color: '#0284c7',
  },
  planPeriod: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },
  planPeriodBest: {
    color: '#0284c7',
  },
  planLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
  planLabelBest: {
    color: '#0284c7',
    fontWeight: '600',
  },
  webNote: {
    backgroundColor: '#f0f9ff',
    borderRadius: 8,
    padding: 12,
    width: '100%',
    marginBottom: 12,
  },
  webNoteText: {
    fontSize: 13,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 19,
  },
  webNoteEmail: {
    color: '#0284c7',
    fontWeight: '600',
  },
  laterButton: {
    paddingVertical: 10,
  },
  laterButtonText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
});
