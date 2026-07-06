import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import AppTabs from './src/navigation/AppTabs';
import AddTaskScreen from './src/screens/AddTaskScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import {
  stopTaskProximityNotifications,
  syncTaskProximityGeofences,
} from './src/lib/proximityNotifications';
import { supabase } from './src/lib/supabase';
import { listTasks } from './src/lib/tasks';

const Stack = createNativeStackNavigator();

export default function App() {
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoadingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoadingSession(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      stopTaskProximityNotifications().catch(() => {});
      return;
    }

    async function syncGeofences() {
      try {
        const { data, error } = await listTasks({ status: 'pendentes' });

        if (!error) {
          await syncTaskProximityGeofences(data || []);
        }
      } catch {
        // Geofence syncing is best-effort and should not block app startup.
      }
    }

    syncGeofences();
  }, [session]);

  if (loadingSession) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#26735D" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#F7F8FA' },
        }}
      >
        {session ? (
          <>
            <Stack.Screen name="AppTabs" component={AppTabs} />
            <Stack.Screen name="AddTask" component={AddTaskScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    alignItems: 'center',
    backgroundColor: '#F7F8FA',
    flex: 1,
    justifyContent: 'center',
  },
});
