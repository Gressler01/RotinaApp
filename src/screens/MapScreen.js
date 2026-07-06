import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { listTasks } from '../lib/tasks';
import {
  enableTaskProximityNotifications,
  syncTaskProximityGeofences,
} from '../lib/proximityNotifications';

const defaultRegion = {
  latitude: -23.55052,
  longitude: -46.633308,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

const priorityColors = {
  alta: '#C94848',
  media: '#C27A1A',
  baixa: '#26735D',
};

function hasValidCoordinates(task) {
  return (
    task.latitude !== null &&
    task.latitude !== '' &&
    task.longitude !== null &&
    task.longitude !== '' &&
    Number.isFinite(Number(task.latitude)) &&
    Number.isFinite(Number(task.longitude))
  );
}

export default function MapScreen() {
  const mapRef = useRef(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [locationGranted, setLocationGranted] = useState(false);
  const [proximityAlertsCount, setProximityAlertsCount] = useState(0);
  const [userLocation, setUserLocation] = useState(null);

  const mappedTasks = useMemo(() => tasks.filter(hasValidCoordinates), [tasks]);

  const loadMapData = useCallback(async () => {
    setLoading(true);

    try {
      const [{ data, error }, permission] = await Promise.all([
        listTasks(),
        Location.getForegroundPermissionsAsync(),
      ]);

      if (error) {
        Alert.alert('Erro ao carregar tarefas', error.message);
        return;
      }

      const loadedTasks = data || [];

      setTasks(loadedTasks);
      setLocationGranted(permission.status === 'granted');

      const proximityResult = await syncTaskProximityGeofences(loadedTasks);
      setProximityAlertsCount(proximityResult.count || 0);

      if (permission.status === 'granted') {
        const lastLocation = await Location.getLastKnownPositionAsync({ maxAge: 60000 });

        if (lastLocation) {
          setUserLocation({
            latitude: lastLocation.coords.latitude,
            longitude: lastLocation.coords.longitude,
          });
        }
      }
    } catch (error) {
      Alert.alert('Erro ao carregar o mapa', error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMapData();
    }, [loadMapData])
  );

  useEffect(() => {
    if (!mapReady) {
      return;
    }

    const coordinates = mappedTasks.map((task) => ({
      latitude: Number(task.latitude),
      longitude: Number(task.longitude),
    }));

    if (coordinates.length > 1) {
      mapRef.current?.fitToCoordinates(coordinates, {
        animated: true,
        edgePadding: { top: 96, right: 50, bottom: 160, left: 50 },
      });
    } else if (coordinates.length === 1) {
      mapRef.current?.animateToRegion(
        { ...coordinates[0], latitudeDelta: 0.02, longitudeDelta: 0.02 },
        500
      );
    } else if (userLocation) {
      mapRef.current?.animateToRegion(
        { ...userLocation, latitudeDelta: 0.03, longitudeDelta: 0.03 },
        500
      );
    }
  }, [mapReady, mappedTasks, userLocation]);

  async function handleCenterOnUser() {
    try {
      const permission = locationGranted
        ? { status: 'granted' }
        : await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Localização não autorizada',
          'Autorize o acesso para centralizar o mapa na sua posição.'
        );
        return;
      }

      setLocationGranted(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const coordinate = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setUserLocation(coordinate);
      mapRef.current?.animateToRegion(
        { ...coordinate, latitudeDelta: 0.015, longitudeDelta: 0.015 },
        500
      );
    } catch (error) {
      Alert.alert('Erro ao obter localização', error.message);
    }
  }

  async function handleEnableProximityAlerts() {
    try {
      const result = await enableTaskProximityNotifications(tasks);

      if (!result.granted && result.reason === 'notifications') {
        Alert.alert(
          'Notificações não autorizadas',
          'Autorize as notificações para receber alertas quando estiver perto de uma tarefa.'
        );
        return;
      }

      if (!result.granted && result.reason === 'web') {
        Alert.alert(
          'Alertas indisponíveis',
          'Os alertas de proximidade precisam ser testados em um celular com build do aplicativo.'
        );
        return;
      }

      if (!result.granted && result.reason?.includes('location')) {
        Alert.alert(
          'Localização em segundo plano não autorizada',
          'Autorize a localização em segundo plano para o RotinaApp avisar quando você passar perto de uma tarefa.'
        );
        return;
      }

      if (result.reason === 'background-unavailable') {
        Alert.alert(
          'Alertas indisponíveis neste ambiente',
          'A localização em segundo plano precisa de um build instalado no celular para monitorar tarefas quando o app não estiver aberto.'
        );
        return;
      }

      setProximityAlertsCount(result.count || 0);

      if (!result.count) {
        Alert.alert(
          'Sem tarefas para monitorar',
          'Cadastre tarefas pendentes com localização para ativar alertas de proximidade.'
        );
        return;
      }

      Alert.alert(
        'Alertas ativados',
        `Vou avisar quando você entrar em um raio de 200 metros de ${result.count} tarefa(s) pendente(s).`
      );
    } catch (error) {
      Alert.alert('Erro ao ativar alertas', error.message);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerInfo}>
            <Text style={styles.title}>Mapa de tarefas</Text>
            <Text style={styles.subtitle}>
              Visualize suas tarefas por localização e ative lembretes de proximidade.
            </Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable onPress={handleCenterOnUser} style={styles.locationButton}>
              <Text style={styles.locationButtonText}>Minha localização</Text>
            </Pressable>

            <Pressable onPress={handleEnableProximityAlerts} style={styles.alertButton}>
              <Text style={styles.alertButtonText}>
                {proximityAlertsCount > 0
                  ? `Alertas ativos (${proximityAlertsCount})`
                  : 'Ativar alertas'}
              </Text>
            </Pressable>
          </View>
        </View>

        <MapView
          initialRegion={defaultRegion}
          onMapReady={() => setMapReady(true)}
          ref={mapRef}
          showsUserLocation={locationGranted}
          style={styles.map}
        >
          {mappedTasks.map((task) => (
            <Marker
              coordinate={{
                latitude: Number(task.latitude),
                longitude: Number(task.longitude),
              }}
              description={task.descricao || task.nome_local || 'Sem descrição'}
              key={task.id}
              pinColor={priorityColors[task.prioridade] || '#26735D'}
              title={task.titulo}
            />
          ))}
        </MapView>

        {loading ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator color="#26735D" />
            <Text style={styles.loadingText}>Carregando tarefas...</Text>
          </View>
        ) : null}

        {!loading && mappedTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nenhuma tarefa no mapa</Text>
            <Text style={styles.emptyText}>
              Cadastre uma tarefa e selecione um ponto para ela aparecer aqui.
            </Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#F7F8FA',
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#D9E2EC',
    borderBottomWidth: 1,
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerInfo: {
    gap: 3,
  },
  title: {
    color: '#1F2933',
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: '#52606D',
    fontSize: 13,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  locationButton: {
    alignItems: 'center',
    borderColor: '#26735D',
    borderRadius: 8,
    borderWidth: 1,
    flexGrow: 1,
    justifyContent: 'center',
    minHeight: 38,
    minWidth: 148,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  locationButtonText: {
    color: '#26735D',
    fontSize: 12,
    fontWeight: '800',
  },
  alertButton: {
    alignItems: 'center',
    backgroundColor: '#26735D',
    borderRadius: 8,
    flexGrow: 1,
    justifyContent: 'center',
    minHeight: 38,
    minWidth: 148,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  alertButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    alignItems: 'center',
    backgroundColor: '#FFFFFFEE',
    borderRadius: 8,
    gap: 10,
    left: 24,
    padding: 18,
    position: 'absolute',
    right: 24,
    top: 132,
  },
  loadingText: {
    color: '#52606D',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#FFFFFFEE',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    bottom: 24,
    left: 24,
    padding: 16,
    position: 'absolute',
    right: 24,
  },
  emptyTitle: {
    color: '#1F2933',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    color: '#52606D',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
});
