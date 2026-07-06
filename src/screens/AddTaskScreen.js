import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';

import { createTask } from '../lib/tasks';

const priorities = [
  { label: 'Alta', value: 'alta' },
  { label: 'Média', value: 'media' },
  { label: 'Baixa', value: 'baixa' },
];

const defaultRegion = {
  latitude: -23.55052,
  longitude: -46.633308,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export default function AddTaskScreen({ navigation }) {
  const mapRef = useRef(null);
  const [form, setForm] = useState({
    titulo: '',
    descricao: '',
    prioridade: 'media',
    nome_local: '',
  });
  const [loading, setLoading] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
  }

  function selectLocation(coordinate) {
    setSelectedLocation({
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
    });
  }

  async function handleUseCurrentLocation() {
    setLoadingLocation(true);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Localização não autorizada',
          'Permita o acesso ou escolha manualmente um ponto no mapa.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const coordinate = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setSelectedLocation(coordinate);
      mapRef.current?.animateToRegion(
        { ...coordinate, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        500
      );
    } catch (error) {
      Alert.alert('Erro ao obter localização', error.message);
    } finally {
      setLoadingLocation(false);
    }
  }

  async function handleSave() {
    if (!form.titulo.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o título da tarefa.');
      return;
    }

    if (!selectedLocation) {
      Alert.alert('Local obrigatório', 'Escolha um ponto no mapa para esta tarefa.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await createTask({
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim(),
        prioridade: form.prioridade,
        nome_local: form.nome_local.trim(),
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
      });

      if (error) {
        Alert.alert('Erro ao salvar', error.message);
        return;
      }

      navigation.goBack();
    } catch (error) {
      Alert.alert('Erro ao salvar', error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.appName}>RotinaApp</Text>
            <Text style={styles.title}>Nova tarefa</Text>
            <Text style={styles.subtitle}>
              Cadastre uma tarefa para depois vincular a um local no mapa.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Título</Text>
              <TextInput
                onChangeText={(value) => updateField('titulo', value)}
                placeholder="Ex: Passar no mercado"
                placeholderTextColor="#8A94A6"
                style={styles.input}
                value={form.titulo}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Descrição</Text>
              <TextInput
                multiline
                onChangeText={(value) => updateField('descricao', value)}
                placeholder="Detalhes da tarefa"
                placeholderTextColor="#8A94A6"
                style={[styles.input, styles.textArea]}
                textAlignVertical="top"
                value={form.descricao}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Prioridade</Text>
              <View style={styles.priorityRow}>
                {priorities.map((priority) => {
                  const selected = form.prioridade === priority.value;

                  return (
                    <Pressable
                      key={priority.value}
                      onPress={() => updateField('prioridade', priority.value)}
                      style={[styles.priorityButton, selected ? styles.priorityButtonActive : null]}
                    >
                      <Text
                        style={[
                          styles.priorityButtonText,
                          selected ? styles.priorityButtonTextActive : null,
                        ]}
                      >
                        {priority.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nome do local</Text>
              <TextInput
                onChangeText={(value) => updateField('nome_local', value)}
                placeholder="Ex: Mercado do bairro"
                placeholderTextColor="#8A94A6"
                style={styles.input}
                value={form.nome_local}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Localização da tarefa</Text>
              <Text style={styles.locationHint}>Toque no mapa para posicionar o marcador.</Text>

              <Pressable
                disabled={loadingLocation}
                onPress={handleUseCurrentLocation}
                style={[styles.locationButton, loadingLocation ? styles.buttonDisabled : null]}
              >
                <Text style={styles.locationButtonText}>
                  {loadingLocation ? 'Localizando...' : 'Usar minha localização'}
                </Text>
              </Pressable>

              <View style={styles.mapContainer}>
                <MapView
                  initialRegion={defaultRegion}
                  onPress={(event) => selectLocation(event.nativeEvent.coordinate)}
                  ref={mapRef}
                  style={styles.map}
                >
                  {selectedLocation ? (
                    <Marker
                      coordinate={selectedLocation}
                      draggable
                      onDragEnd={(event) => selectLocation(event.nativeEvent.coordinate)}
                      title={form.titulo.trim() || 'Nova tarefa'}
                    />
                  ) : null}
                </MapView>
              </View>

              <Text style={styles.coordinatesText}>
                {selectedLocation
                  ? `${selectedLocation.latitude.toFixed(6)}, ${selectedLocation.longitude.toFixed(6)}`
                  : 'Nenhum ponto selecionado.'}
              </Text>
            </View>

            <Pressable
              disabled={loading}
              onPress={handleSave}
              style={[styles.primaryButton, loading ? styles.buttonDisabled : null]}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Salvando...' : 'Salvar tarefa'}
              </Text>
            </Pressable>

            <Pressable onPress={() => navigation.goBack()} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Cancelar</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    padding: 24,
  },
  header: {
    marginBottom: 24,
    marginTop: 12,
  },
  appName: {
    color: '#26735D',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  title: {
    color: '#1F2933',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
  subtitle: {
    color: '#52606D',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 10,
  },
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    color: '#323F4B',
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1F2933',
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  textArea: {
    minHeight: 110,
    paddingTop: 14,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityButton: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 46,
    justifyContent: 'center',
  },
  priorityButtonActive: {
    backgroundColor: '#26735D',
    borderColor: '#26735D',
  },
  priorityButtonText: {
    color: '#52606D',
    fontSize: 14,
    fontWeight: '800',
  },
  priorityButtonTextActive: {
    color: '#FFFFFF',
  },
  locationHint: {
    color: '#52606D',
    fontSize: 13,
    lineHeight: 18,
  },
  locationButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: '#26735D',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 12,
  },
  locationButtonText: {
    color: '#26735D',
    fontSize: 13,
    fontWeight: '800',
  },
  mapContainer: {
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    height: 260,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  coordinatesText: {
    color: '#52606D',
    fontSize: 13,
    fontWeight: '700',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#26735D',
    borderRadius: 8,
    minHeight: 52,
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#26735D',
    fontSize: 15,
    fontWeight: '800',
  },
});
