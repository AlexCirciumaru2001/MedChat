import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useState, useEffect } from 'react';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/services/supabase';
import { Upload, Camera, FileText, CircleCheck as CheckCircle } from 'lucide-react-native';

export default function Verify() {
  const [diplomaFile, setDiplomaFile] = useState<{ uri: string; base64: string; name: string } | null>(null);
  const [selfieFile, setSelfieFile] = useState<{ uri: string; base64: string; name: string } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError || !data.session) {
        setError('Sesiune expirată. Te rugăm să te autentifici din nou.');
        setTimeout(() => router.replace('/(auth)/signin'), 2000);
      }
    });
  }, []);

  const pickDiploma = async () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/pdf,image/*';
      input.onchange = (e: any) => {
        const file: File = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            setDiplomaFile({ uri: URL.createObjectURL(file), base64, name: file.name });
            setError('');
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]?.base64) {
      const asset = result.assets[0];
      const ext = asset.uri.split('.').pop() || 'jpg';
      setDiplomaFile({ uri: asset.uri, base64: asset.base64!, name: `diploma.${ext}` });
    }
  };

  const pickSelfie = async () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: any) => {
        const file: File = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            setSelfieFile({ uri: URL.createObjectURL(file), base64, name: file.name });
            setError('');
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
      return;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      const libStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (libStatus.status !== 'granted') return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        base64: true,
      });
      if (!result.canceled && result.assets[0]?.base64) {
        const asset = result.assets[0];
        setSelfieFile({ uri: asset.uri, base64: asset.base64!, name: 'selfie.jpg' });
      }
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]?.base64) {
      const asset = result.assets[0];
      setSelfieFile({ uri: asset.uri, base64: asset.base64!, name: 'selfie.jpg' });
    }
  };

  const uploadBase64 = async (base64: string, fileName: string, bucket: string): Promise<string> => {
    const ext = fileName.split('.').pop()?.toLowerCase() || 'jpg';
    const contentType = ext === 'png' ? 'image/png' : ext === 'pdf' ? 'application/pdf' : 'image/jpeg';
    const base64Data = base64.includes(',') ? base64.split(',')[1] : base64;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, decode(base64Data), { contentType, upsert: true });

    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(data.path);
    return publicUrl;
  };

  const decode = (base64: string): Uint8Array => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let bufferLength = base64.length * 0.75;
    if (base64[base64.length - 1] === '=') bufferLength--;
    if (base64[base64.length - 2] === '=') bufferLength--;
    const bytes = new Uint8Array(bufferLength);
    let p = 0;
    for (let i = 0; i < base64.length; i += 4) {
      const encoded1 = chars.indexOf(base64[i]);
      const encoded2 = chars.indexOf(base64[i + 1]);
      const encoded3 = chars.indexOf(base64[i + 2]);
      const encoded4 = chars.indexOf(base64[i + 3]);
      bytes[p++] = (encoded1 << 2) | (encoded2 >> 4);
      bytes[p++] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
      bytes[p++] = ((encoded3 & 3) << 6) | (encoded4 & 63);
    }
    return bytes;
  };

  const handleSubmit = async () => {
    if (!diplomaFile || !selfieFile) {
      setError('Te rugăm să încarci atât diploma cât și selfie-ul');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Utilizator negăsit');

      const diplomaUrl = await uploadBase64(
        diplomaFile.base64,
        `${user.id}/diploma-${Date.now()}.${diplomaFile.name.split('.').pop() || 'jpg'}`,
        'verification-docs'
      );

      const selfieUrl = await uploadBase64(
        selfieFile.base64,
        `${user.id}/selfie-${Date.now()}.jpg`,
        'verification-docs'
      );

      await supabase.from('verification_documents').insert([
        { user_id: user.id, document_url: diplomaUrl, document_type: 'diploma', status: 'pending' },
        { user_id: user.id, document_url: selfieUrl, document_type: 'selfie', status: 'pending' },
      ]);

      await supabase.from('profiles').update({ verification_status: 'pending' }).eq('id', user.id);

      setSuccess(true);
      setTimeout(() => router.replace('/(auth)/gdpr'), 2000);
    } catch (err: any) {
      setError(err.message || 'Încărcare eșuată');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <CheckCircle size={56} color="#16a34a" />
        </View>
        <Text style={styles.successTitle}>Documente trimise!</Text>
        <Text style={styles.successText}>Vei fi redirectionat automat...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Verificare identitate</Text>
        <Text style={styles.subtitle}>
          Incarca diploma medicala si un selfie pentru a-ti verifica identitatea
        </Text>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <FileText size={20} color="#0284c7" />
          <Text style={styles.sectionTitle}>1. Diploma medicală</Text>
        </View>
        <Text style={styles.sectionDesc}>Fotografie sau scan după diploma/certificatul medical</Text>

        {diplomaFile ? (
          <View style={styles.filePreview}>
            {diplomaFile.name.endsWith('.pdf') ? (
              <View style={styles.pdfPreview}>
                <FileText size={32} color="#0284c7" />
                <Text style={styles.pdfName}>{diplomaFile.name}</Text>
              </View>
            ) : (
              <Image source={{ uri: diplomaFile.uri }} style={styles.previewImage} resizeMode="cover" />
            )}
            <TouchableOpacity onPress={() => setDiplomaFile(null)} style={styles.changeBtn}>
              <Text style={styles.changeBtnText}>Schimbă</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={pickDiploma} style={styles.uploadBox}>
            <Upload size={32} color="#0284c7" />
            <Text style={styles.uploadText}>Alege fișier</Text>
            <Text style={styles.uploadHint}>PDF sau imagine</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Camera size={20} color="#0284c7" />
          <Text style={styles.sectionTitle}>2. Selfie cu legitimatie</Text>
        </View>
        <Text style={styles.sectionDesc}>O fotografie cu tine tinand diploma/cardul medical vizibil</Text>

        {selfieFile ? (
          <View style={styles.filePreview}>
            <Image source={{ uri: selfieFile.uri }} style={styles.previewImage} resizeMode="cover" />
            <TouchableOpacity onPress={() => setSelfieFile(null)} style={styles.changeBtn}>
              <Text style={styles.changeBtnText}>Schimbă</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={pickSelfie} style={styles.uploadBox}>
            <Camera size={32} color="#0284c7" />
            <Text style={styles.uploadText}>
              {Platform.OS !== 'web' ? 'Fă o fotografie / Alege din galerie' : 'Alege imagine'}
            </Text>
            <Text style={styles.uploadHint}>Fotografie clară, față vizibilă</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading || !diplomaFile || !selfieFile}
        style={[
          styles.submitButton,
          (loading || !diplomaFile || !selfieFile) && styles.submitButtonDisabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Trimite pentru verificare</Text>
        )}
      </TouchableOpacity>

      <View style={styles.noteBox}>
        <Text style={styles.noteText}>
          Documentele sunt procesate confidential si folosite exclusiv pentru verificarea calitatii de medic.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 48,
    backgroundColor: '#f8fafc',
  },
  header: {
    marginBottom: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 22,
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
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  sectionDesc: {
    fontSize: 13,
    color: '#64748b',
  },
  uploadBox: {
    borderWidth: 2,
    borderColor: '#bfdbfe',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f0f9ff',
  },
  uploadText: {
    color: '#0284c7',
    fontSize: 14,
    fontWeight: '600',
  },
  uploadHint: {
    color: '#94a3b8',
    fontSize: 12,
  },
  filePreview: {
    gap: 10,
  },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  pdfPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    padding: 16,
  },
  pdfName: {
    fontSize: 13,
    color: '#0284c7',
    flex: 1,
  },
  changeBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
  },
  changeBtnText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  submitButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  noteBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  noteText: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
  },
  successContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 40,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#16a34a',
  },
  successText: {
    fontSize: 14,
    color: '#64748b',
  },
});
