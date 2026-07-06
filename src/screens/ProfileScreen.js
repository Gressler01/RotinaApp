import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../lib/supabase';

export default function ProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [user, setUser] = useState(null);

  const loadUser = useCallback(async () => {
    setLoading(true);

    try {
      const {
        data: { user: currentUser },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        Alert.alert('Erro ao carregar perfil', error.message);
        return;
      }

      setUser(currentUser);
    } catch (error) {
      Alert.alert('Erro ao carregar perfil', error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadUser();
    }, [loadUser])
  );

  async function handleSignOut() {
    setSigningOut(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        Alert.alert('Erro ao sair', error.message);
      }
    } catch (error) {
      Alert.alert('Erro ao sair', error.message);
    } finally {
      setSigningOut(false);
    }
  }

  const userName = user?.user_metadata?.name || 'Usuário do RotinaApp';
  const userEmail = user?.email || 'E-mail não disponível';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.appName}>RotinaApp</Text>
          <Text style={styles.title}>Perfil</Text>
          <Text style={styles.subtitle}>
            Gerencie sua sessão e acompanhe os recursos ativos do aplicativo.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color="#26735D" />
            <Text style={styles.loadingText}>Carregando perfil...</Text>
          </View>
        ) : (
          <>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.name}>{userName}</Text>
                <Text style={styles.email}>{userEmail}</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Alertas de proximidade</Text>
              <Text style={styles.infoText}>
                As tarefas pendentes com localização podem gerar notificações quando você estiver
                próximo do ponto salvo no mapa.
              </Text>
            </View>

            <Pressable
              disabled={signingOut}
              onPress={handleSignOut}
              style={[styles.signOutButton, signingOut ? styles.buttonDisabled : null]}
            >
              <Text style={styles.signOutButtonText}>
                {signingOut ? 'Saindo...' : 'Sair da conta'}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#F7F8FA',
    flex: 1,
  },
  content: {
    flex: 1,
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
  loadingCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 24,
  },
  loadingText: {
    color: '#52606D',
    fontSize: 14,
    fontWeight: '700',
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 16,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#26735D',
    borderRadius: 26,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    color: '#1F2933',
    fontSize: 18,
    fontWeight: '800',
  },
  email: {
    color: '#52606D',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
    padding: 16,
  },
  infoTitle: {
    color: '#1F2933',
    fontSize: 16,
    fontWeight: '800',
  },
  infoText: {
    color: '#52606D',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  signOutButton: {
    alignItems: 'center',
    backgroundColor: '#C94848',
    borderRadius: 8,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 52,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  signOutButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
