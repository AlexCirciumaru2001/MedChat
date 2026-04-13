import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase';
import { useAuthStore } from '@/stores/authStore';
import { Search } from 'lucide-react-native';

export default function HospitalScreen() {
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [filteredHospitals, setFilteredHospitals] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);
  const [hospitalPosts, setHospitalPosts] = useState<any[]>([]);
  const profile = useAuthStore((state) => state.profile);

  useEffect(() => {
    fetchHospitals();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredHospitals(
        hospitals.filter(h =>
          h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          h.city.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    } else {
      setFilteredHospitals(hospitals);
    }
  }, [searchQuery, hospitals]);

  useEffect(() => {
    if (selectedHospitalId) {
      fetchHospitalPosts(selectedHospitalId);
    }
  }, [selectedHospitalId]);

  const fetchHospitals = async () => {
    try {
      const { data } = await supabase
        .from('hospitals')
        .select('*')
        .order('city');
      setHospitals(data || []);
      setFilteredHospitals(data || []);
    } catch (err) {
      console.error('Error fetching hospitals:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHospitalPosts = async (hospitalId: string) => {
    try {
      const { data } = await supabase
        .from('posts')
        .select('*, comments(count)')
        .eq('hospital_id', hospitalId)
        .order('created_at', { ascending: false });
      setHospitalPosts(data || []);
    } catch (err) {
      console.error('Error fetching posts:', err);
    }
  };

  const renderHospitalItem = ({ item }: any) => (
    <TouchableOpacity
      onPress={() => setSelectedHospitalId(item.id)}
      style={[
        styles.hospitalItem,
        selectedHospitalId === item.id && styles.hospitalItemActive,
      ]}
    >
      <Text
        style={[
          styles.hospitalName,
          selectedHospitalId === item.id && styles.hospitalNameActive,
        ]}
      >
        {item.name}
      </Text>
      <Text
        style={[
          styles.hospitalCity,
          selectedHospitalId === item.id && styles.hospitalCityActive,
        ]}
      >
        {item.city}
      </Text>
    </TouchableOpacity>
  );

  const getCommentCount = (item: any) => {
    if (Array.isArray(item.comments) && item.comments.length > 0) {
      if (typeof item.comments[0] === 'object' && 'count' in item.comments[0]) {
        return item.comments[0].count;
      }
    }
    return 0;
  };

  const renderPostItem = ({ item }: any) => (
    <View style={styles.postCard}>
      <View style={styles.postSpecBadge}>
        <Text style={styles.postSpecText}>{item.specialization}</Text>
      </View>
      <Text style={styles.postTitle}>{item.title}</Text>
      <Text style={styles.postContent}>{item.content.substring(0, 150)}{item.content.length > 150 ? '...' : ''}</Text>
      <Text style={styles.postMeta}>
        {getCommentCount(item)} comentarii · {new Date(item.created_at).toLocaleDateString('ro-RO')}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Rețea de Spitale</Text>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#6b7280" />
        <TextInput
          placeholder="Caută spitale..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={styles.searchInput}
          placeholderTextColor="#9ca3af"
        />
      </View>

      <View style={styles.content}>
        <FlatList
          data={filteredHospitals}
          renderItem={renderHospitalItem}
          keyExtractor={(item) => item.id}
          style={styles.hospitalsList}
          nestedScrollEnabled
        />

        {selectedHospitalId && (
          <View style={styles.postsContainer}>
            <Text style={styles.postsTitle}>Cazuri din Spital</Text>
            {hospitalPosts.length > 0 ? (
              <FlatList
                data={hospitalPosts}
                renderItem={renderPostItem}
                keyExtractor={(item) => item.id}
                style={styles.postsList}
                nestedScrollEnabled
              />
            ) : (
              <Text style={styles.noPostsText}>Niciun caz încă</Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
    fontSize: 14,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
  hospitalsList: {
    width: '40%',
    backgroundColor: '#fff',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  hospitalItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  hospitalItemActive: {
    backgroundColor: '#e0f2fe',
  },
  hospitalName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1f2937',
    marginBottom: 4,
  },
  hospitalNameActive: {
    color: '#0284c7',
  },
  hospitalCity: {
    fontSize: 11,
    color: '#6b7280',
  },
  hospitalCityActive: {
    color: '#0284c7',
  },
  postsContainer: {
    flex: 1,
    padding: 16,
  },
  postsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  postsList: {
    flex: 1,
  },
  postCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  postSpecBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
    marginBottom: 8,
  },
  postSpecText: { fontSize: 10, fontWeight: '600', color: '#0284c7' },
  postTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  postContent: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 18,
    marginBottom: 6,
  },
  postMeta: { fontSize: 11, color: '#9ca3af' },
  noPostsText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 32,
  },
});
