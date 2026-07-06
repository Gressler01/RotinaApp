import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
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

const PROXIMITY_RADIUS_METERS = 100;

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

function getDistanceInMeters(origin, destination) {
  const earthRadiusMeters = 6371000;
  const toRadians = (value) => (value * Math.PI) / 180;
  const latitudeDistance = toRadians(destination.latitude - origin.latitude);
  const longitudeDistance = toRadians(destination.longitude - origin.longitude);
  const originLatitude = toRadians(origin.latitude);
  const destinationLatitude = toRadians(destination.latitude);

  const haversine =
    Math.sin(latitudeDistance / 2) * Math.sin(latitudeDistance / 2) +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDistance / 2) *
      Math.sin(longitudeDistance / 2);

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export default function MapScreen() {
  const mapRef = useRef(null);
  const locationWatchRef = useRef(null);
  const notifiedTaskIdsRef = useRef(new Set());
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [locationGranted, setLocationGranted] = useState(false);
  const [proximityAlertsActive, setProximityAlertsActive] = useState(false);
  const [proximityAlertsCount, setProximityAlertsCount] = useState(0);
  const [userLocation, setUserLocation] = useState(null);

  const mappedTasks = useMemo(() => tasks.filter(hasValidCoordinates), [tasks]);
  const pendingMappedTasks = useMemo(
    () => mappedTasks.filter((task) => !task.concluida),
    [mappedTasks]
  );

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

      setTasks(data || []);
      setLocationGranted(permission.status === 'granted');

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
    return () => {
      locationWatchRef.current?.remove();
      locationWatchRef.current = null;
    };
  }, []);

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
          'Localizacao nao autorizada',
          'Autorize o acesso para centralizar o mapa na sua posicao.'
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
      Alert.alert('Erro ao obter localizacao', error.message);
    }
  }

  async function handleEnableProximityAlerts() {
    try {
      if (locationWatchRef.current) {
        locationWatchRef.current.remove();
        locationWatchRef.current = null;
        notifiedTaskIdsRef.current = new Set();
        setProximityAlertsActive(false);
        setProximityAlertsCount(0);
        Alert.alert('Alertas pausados', 'O monitoramento foi desligado.');
        return;
      }

      if (pendingMappedTasks.length === 0) {
        Alert.alert(
          'Sem tarefas para monitorar',
          'Cadastre tarefas pendentes com localizacao para ativar alertas de proximidade.'
        );
        return;
      }

      const notificationPermission = await Notifications.requestPermissionsAsync();

      if (notificationPermission.status !== 'granted') {
        Alert.alert(
          'Notificacoes nao autorizadas',
          'Autorize as notificacoes para receber alertas quando estiver perto de uma tarefa.'
        );
        return;
      }

      const locationPermission = locationGranted
        ? { status: 'granted' }
        : await Location.requestForegroundPermissionsAsync();

      if (locationPermission.status !== 'granted') {
        Alert.alert(
          'Localizacao nao autorizada',
          'Autorize a localizacao enquanto usa o app para receber alertas com o app aberto.'
        );
        return;
      }

      setLocationGranted(true);
      notifiedTaskIdsRef.current = new Set();

      const checkNearbyTasks = async (location) => {
        const coordinate = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        setUserLocation(coordinate);

        for (const task of pendingMappedTasks) {
          if (notifiedTaskIdsRef.current.has(task.id)) {
            continue;
          }

          const distance = getDistanceInMeters(coordinate, {
            latitude: Number(task.latitude),
            longitude: Number(task.longitude),
          });

          if (distance <= PROXIMITY_RADIUS_METERS) {
            notifiedTaskIdsRef.current.add(task.id);
            const placeSuffix = task.nome_local ? ` em ${task.nome_local}` : '';

            await Notifications.scheduleNotificationAsync({
              content: {
                title: 'Voce esta perto de uma tarefa',
                body: `${task.titulo}${placeSuffix}`,
                data: { taskId: task.id },
              },
              trigger: null,
            });
          }
        }
      };

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      await checkNearbyTasks(currentLocation);

      locationWatchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10,
          timeInterval: 10000,
        },
        checkNearbyTasks
      );

      setProximityAlertsActive(true);
      setProximityAlertsCount(pendingMappedTasks.length);

      Alert.alert(
        'Alertas ativados',
        `Enquanto o app estiver aberto, vou avisar quando voce chegar a 100 metros de ${pendingMappedTasks.length} tarefa(s) pendente(s).`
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
              Visualize suas tarefas por localizacao e ative lembretes de proximidade.
            </Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable onPress={handleCenterOnUser} style={styles.locationButton}>
              <Text style={styles.locationButtonText}>Minha localizacao</Text>
            </Pressable>

            <Pressable onPress={handleEnableProximityAlerts} style={styles.alertButton}>
              <Text style={styles.alertButtonText}>
                {proximityAlertsActive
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
              description={task.descricao || task.nome_local || 'Sem descricao'}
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
