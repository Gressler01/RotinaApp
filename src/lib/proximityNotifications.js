import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

export const TASK_PROXIMITY_GEOFENCE = 'ROTINA_TASK_PROXIMITY_GEOFENCE';

const NOTIFICATION_CHANNEL_ID = 'task-proximity';
const GEOFENCE_METADATA_KEY = '@rotinaapp/task-geofence-metadata';
const NOTIFICATION_COOLDOWN_KEY = '@rotinaapp/task-geofence-cooldowns';
const GEOFENCE_RADIUS_METERS = 200;
const NOTIFICATION_COOLDOWN_MS = 60 * 60 * 1000;
const MAX_ACTIVE_GEOFENCES = Platform.OS === 'ios' ? 20 : 100;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function isValidCoordinate(latitude, longitude) {
  return Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
}

function getTaskIdFromRegionIdentifier(identifier) {
  if (!identifier || typeof identifier !== 'string') {
    return null;
  }

  return identifier.replace('task:', '');
}

function getPendingMappedTasks(tasks) {
  return tasks
    .filter(
      (task) =>
        !task.concluida &&
        isValidCoordinate(task.latitude, task.longitude)
    )
    .slice(0, MAX_ACTIVE_GEOFENCES);
}

function buildRegions(tasks) {
  return getPendingMappedTasks(tasks).map((task) => ({
    identifier: `task:${task.id}`,
    latitude: Number(task.latitude),
    longitude: Number(task.longitude),
    radius: GEOFENCE_RADIUS_METERS,
    notifyOnEnter: true,
    notifyOnExit: false,
  }));
}

function buildMetadata(tasks) {
  return getPendingMappedTasks(tasks).reduce((metadata, task) => {
    metadata[task.id] = {
      id: task.id,
      title: task.titulo || 'Tarefa',
      placeName: task.nome_local || '',
    };

    return metadata;
  }, {});
}

async function ensureAndroidNotificationChannel() {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
    name: 'Alertas de tarefas próximas',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#26735D',
  });
}

export async function requestTaskProximityPermissions() {
  if (Platform.OS === 'web') {
    return { granted: false, reason: 'web' };
  }

  await ensureAndroidNotificationChannel();

  const notificationPermission = await Notifications.requestPermissionsAsync();

  if (notificationPermission.status !== 'granted') {
    return { granted: false, reason: 'notifications' };
  }

  const foregroundPermission = await Location.requestForegroundPermissionsAsync();

  if (foregroundPermission.status !== 'granted') {
    return { granted: false, reason: 'foreground-location' };
  }

  const backgroundPermission = await Location.requestBackgroundPermissionsAsync();

  if (backgroundPermission.status !== 'granted') {
    return { granted: false, reason: 'background-location' };
  }

  return { granted: true };
}

export async function syncTaskProximityGeofences(tasks) {
  if (Platform.OS === 'web') {
    return { started: false, count: 0 };
  }

  const backgroundAvailable = await Location.isBackgroundLocationAvailableAsync();

  if (!backgroundAvailable) {
    return { started: false, count: 0, reason: 'background-unavailable' };
  }

  const [{ status: foregroundStatus }, { status: backgroundStatus }, notificationStatus] =
    await Promise.all([
      Location.getForegroundPermissionsAsync(),
      Location.getBackgroundPermissionsAsync(),
      Notifications.getPermissionsAsync(),
    ]);

  if (
    foregroundStatus !== 'granted' ||
    backgroundStatus !== 'granted' ||
    notificationStatus.status !== 'granted'
  ) {
    return { started: false, count: 0, reason: 'missing-permissions' };
  }

  await ensureAndroidNotificationChannel();

  const regions = buildRegions(tasks);
  const metadata = buildMetadata(tasks);

  await AsyncStorage.setItem(GEOFENCE_METADATA_KEY, JSON.stringify(metadata));

  if (regions.length === 0) {
    const hasStarted = await Location.hasStartedGeofencingAsync(TASK_PROXIMITY_GEOFENCE);

    if (hasStarted) {
      await Location.stopGeofencingAsync(TASK_PROXIMITY_GEOFENCE);
    }

    return { started: false, count: 0 };
  }

  await Location.startGeofencingAsync(TASK_PROXIMITY_GEOFENCE, regions);

  return { started: true, count: regions.length };
}

export async function stopTaskProximityNotifications() {
  if (Platform.OS === 'web') {
    return;
  }

  const hasStarted = await Location.hasStartedGeofencingAsync(TASK_PROXIMITY_GEOFENCE);

  if (hasStarted) {
    await Location.stopGeofencingAsync(TASK_PROXIMITY_GEOFENCE);
  }

  await AsyncStorage.removeItem(GEOFENCE_METADATA_KEY);
}

export async function enableTaskProximityNotifications(tasks) {
  const permissionResult = await requestTaskProximityPermissions();

  if (!permissionResult.granted) {
    return permissionResult;
  }

  const syncResult = await syncTaskProximityGeofences(tasks);

  return { ...syncResult, granted: true };
}

async function shouldNotifyTask(taskId) {
  const cooldowns = JSON.parse((await AsyncStorage.getItem(NOTIFICATION_COOLDOWN_KEY)) || '{}');
  const lastNotificationAt = cooldowns[taskId] || 0;
  const now = Date.now();

  if (now - lastNotificationAt < NOTIFICATION_COOLDOWN_MS) {
    return false;
  }

  cooldowns[taskId] = now;
  await AsyncStorage.setItem(NOTIFICATION_COOLDOWN_KEY, JSON.stringify(cooldowns));

  return true;
}

if (!TaskManager.isTaskDefined(TASK_PROXIMITY_GEOFENCE)) {
  TaskManager.defineTask(TASK_PROXIMITY_GEOFENCE, async ({ data, error }) => {
    if (error || data?.eventType !== Location.GeofencingEventType.Enter) {
      return;
    }

    const taskId = getTaskIdFromRegionIdentifier(data.region?.identifier);

    if (!taskId || !(await shouldNotifyTask(taskId))) {
      return;
    }

    const metadata = JSON.parse((await AsyncStorage.getItem(GEOFENCE_METADATA_KEY)) || '{}');
    const task = metadata[taskId] || {};
    const title = task.title || 'Tarefa próxima';
    const placeSuffix = task.placeName ? ` em ${task.placeName}` : '';

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Você está perto de uma tarefa',
        body: `${title}${placeSuffix}`,
        data: { taskId },
      },
      trigger: null,
    });
  });
}
