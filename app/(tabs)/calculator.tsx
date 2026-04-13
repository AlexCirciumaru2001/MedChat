import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, FlatList } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';

interface Drug {
  id: string;
  drug_name: string;
  generic_name: string;
  age_range: string;
  dose_per_kg: string;
  frequency: string;
  max_dose: string;
  max_daily_dose: string;
  notes: string;
  source: string;
}

export default function CalculatorScreen() {
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [filteredDrugs, setFilteredDrugs] = useState<Drug[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [childWeight, setChildWeight] = useState('');
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);
  const [calculatedDose, setCalculatedDose] = useState<string | null>(null);

  useEffect(() => {
    fetchDrugs();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredDrugs(
        drugs.filter(d =>
          d.drug_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.generic_name.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    } else {
      setFilteredDrugs(drugs);
    }
  }, [searchQuery, drugs]);

  const fetchDrugs = async () => {
    try {
      const { data } = await supabase
        .from('calculator_drugs')
        .select('*')
        .order('drug_name');
      setDrugs(data || []);
      setFilteredDrugs(data || []);
    } catch (err) {
      console.error('Error fetching drugs:', err);
    }
  };

  const calculateDose = (drug: Drug, weight: number) => {
    if (!weight || weight <= 0) return null;

    try {
      const doseMatch = drug.dose_per_kg.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
      if (!doseMatch) return null;

      const minDose = parseFloat(doseMatch[1]);
      const maxDose = parseFloat(doseMatch[2]);

      const calculatedMin = (minDose * weight).toFixed(1);
      const calculatedMax = (maxDose * weight).toFixed(1);

      return `${calculatedMin} - ${calculatedMax} mg`;
    } catch {
      return null;
    }
  };

  const handleSelectDrug = (drug: Drug) => {
    setSelectedDrug(drug);
    if (childWeight) {
      const weight = parseFloat(childWeight);
      setCalculatedDose(calculateDose(drug, weight));
    }
  };

  const handleWeightChange = (weight: string) => {
    setChildWeight(weight);
    if (selectedDrug && weight) {
      const w = parseFloat(weight);
      setCalculatedDose(calculateDose(selectedDrug, w));
    }
  };

  const renderDrugItem = ({ item }: any) => (
    <TouchableOpacity
      onPress={() => handleSelectDrug(item)}
      style={[
        styles.drugItem,
        selectedDrug?.id === item.id && styles.drugItemActive,
      ]}
    >
      <Text style={styles.drugName}>{item.drug_name}</Text>
      <Text style={styles.genericName}>{item.generic_name}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Calculator Pediatric</Text>
        <Text style={styles.subtitle}>Dozare Antibiotice</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Selectează Medicamentul</Text>
        <TextInput
          placeholder="Caută antibiotice..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={styles.searchInput}
          placeholderTextColor="#9ca3af"
        />
        <FlatList
          data={filteredDrugs}
          renderItem={renderDrugItem}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          nestedScrollEnabled={false}
          style={styles.drugsList}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Greutatea copilului (kg)</Text>
        <TextInput
          placeholder="Introdu greutatea"
          value={childWeight}
          onChangeText={handleWeightChange}
          keyboardType="decimal-pad"
          style={styles.input}
        />
      </View>

      {selectedDrug && calculatedDose && (
        <View style={styles.resultSection}>
          <Text style={styles.resultTitle}>{selectedDrug.drug_name}</Text>
          <Text style={styles.resultLabel}>Doză calculată:</Text>
          <Text style={styles.resultValue}>{calculatedDose}</Text>

          <View style={styles.detailsBox}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Frecvență:</Text>
              <Text style={styles.detailValue}>{selectedDrug.frequency}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Doză zilnică maximă:</Text>
              <Text style={styles.detailValue}>{selectedDrug.max_daily_dose}</Text>
            </View>
            {selectedDrug.notes && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Notițe:</Text>
                <Text style={styles.detailValue}>{selectedDrug.notes}</Text>
              </View>
            )}
          </View>

          <View style={styles.disclaimerBox}>
            <Text style={styles.disclaimerTitle}>Avertisment clinic</Text>
            <Text style={styles.disclaimerText}>
              Acesta este un calculator de referință. Consultați întotdeauna literatura medicală actuală și ghidurile clinice. Judecata profesionistului medical este obligatorie pentru orice decizie de prescriere.
            </Text>
            <Text style={styles.source}>Sursă: {selectedDrug.source}</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
    backgroundColor: '#fff',
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#f9fafb',
    marginBottom: 12,
  },
  drugsList: {
    maxHeight: 250,
  },
  drugItem: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    marginBottom: 8,
    backgroundColor: '#f9fafb',
  },
  drugItemActive: {
    borderColor: '#0284c7',
    backgroundColor: '#e0f2fe',
  },
  drugName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  genericName: {
    fontSize: 12,
    color: '#6b7280',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#f9fafb',
  },
  resultSection: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0284c7',
    marginTop: 24,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0284c7',
    marginBottom: 16,
  },
  resultLabel: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0284c7',
    marginBottom: 20,
  },
  detailsBox: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6b7280',
    flex: 1,
  },
  detailValue: {
    fontSize: 13,
    color: '#1f2937',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  disclaimerBox: {
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  disclaimerTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 6,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#78350f',
    lineHeight: 18,
    marginBottom: 6,
  },
  source: {
    fontSize: 11,
    color: '#92400e',
    fontStyle: 'italic',
  },
});
