import { useState } from 'react';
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

import { setRememberSessionPreference, supabase } from '../lib/supabase';

const initialErrors = {
  email: '',
  password: '',
};

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default function LoginScreen({ navigation }) {
  const [form, setForm] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState(initialErrors);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setErrors((currentErrors) => ({ ...currentErrors, [field]: '' }));
  }

  function validateForm() {
    const nextErrors = { ...initialErrors };

    if (!form.email.trim()) {
      nextErrors.email = 'Informe seu e-mail.';
    } else if (!validateEmail(form.email)) {
      nextErrors.email = 'Digite um e-mail válido.';
    }

    if (!form.password) {
      nextErrors.password = 'Informe sua senha.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'A senha precisa ter pelo menos 6 caracteres.';
    }

    setErrors(nextErrors);
    return !nextErrors.email && !nextErrors.password;
  }

  async function handleLogin() {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      await setRememberSessionPreference(rememberMe);

      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      });

      if (error) {
        Alert.alert('Erro ao entrar', error.message);
      }
    } catch (error) {
      Alert.alert('Erro ao entrar', error.message);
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
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.appName}>RotinaApp</Text>
            <Text style={styles.title}>Entre na sua conta</Text>
            <Text style={styles.subtitle}>
              Acesse suas tarefas vinculadas aos lugares importantes da sua rotina.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>E-mail</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                onChangeText={(value) => updateField('email', value)}
                placeholder="seu@email.com"
                placeholderTextColor="#8A94A6"
                style={[styles.input, errors.email ? styles.inputError : null]}
                value={form.email}
              />
              {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Senha</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="password"
                onChangeText={(value) => updateField('password', value)}
                placeholder="Sua senha"
                placeholderTextColor="#8A94A6"
                secureTextEntry
                style={[styles.input, errors.password ? styles.inputError : null]}
                value={form.password}
              />
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            <Pressable
              onPress={() => setRememberMe((currentValue) => !currentValue)}
              style={styles.rememberRow}
            >
              <View style={[styles.checkbox, rememberMe ? styles.checkboxActive : null]}>
                {rememberMe ? <View style={styles.checkboxMark} /> : null}
              </View>
              <Text style={styles.rememberText}>Lembrar de mim</Text>
            </Pressable>

            <Pressable
              disabled={loading}
              style={[styles.primaryButton, loading ? styles.buttonDisabled : null]}
              onPress={handleLogin}
            >
              <Text style={styles.primaryButtonText}>{loading ? 'Entrando...' : 'Entrar'}</Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Ainda não tem conta?</Text>
            <Pressable onPress={() => navigation.navigate('Register')}>
              <Text style={styles.linkText}>Criar cadastro</Text>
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
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    marginBottom: 32,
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
    gap: 18,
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
  inputError: {
    borderColor: '#C94848',
  },
  errorText: {
    color: '#C94848',
    fontSize: 13,
    lineHeight: 18,
  },
  rememberRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  checkbox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 6,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  checkboxActive: {
    backgroundColor: '#26735D',
    borderColor: '#26735D',
  },
  checkboxMark: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  rememberText: {
    color: '#323F4B',
    fontSize: 15,
    fontWeight: '700',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#26735D',
    borderRadius: 8,
    minHeight: 52,
    justifyContent: 'center',
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    color: '#52606D',
    fontSize: 15,
  },
  linkText: {
    color: '#26735D',
    fontSize: 15,
    fontWeight: '800',
  },
});
