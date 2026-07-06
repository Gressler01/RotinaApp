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

import { supabase } from '../lib/supabase';

const initialErrors = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
};

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState(initialErrors);
  const [loading, setLoading] = useState(false);

  function updateField(field, value) {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setErrors((currentErrors) => ({ ...currentErrors, [field]: '' }));
  }

  function validateForm() {
    const nextErrors = { ...initialErrors };

    if (!form.name.trim()) {
      nextErrors.name = 'Informe seu nome.';
    } else if (form.name.trim().length < 3) {
      nextErrors.name = 'O nome precisa ter pelo menos 3 caracteres.';
    }

    if (!form.email.trim()) {
      nextErrors.email = 'Informe seu e-mail.';
    } else if (!validateEmail(form.email)) {
      nextErrors.email = 'Digite um e-mail válido.';
    }

    if (!form.password) {
      nextErrors.password = 'Crie uma senha.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'A senha precisa ter pelo menos 6 caracteres.';
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Confirme sua senha.';
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'As senhas não conferem.';
    }

    setErrors(nextErrors);
    return Object.values(nextErrors).every((error) => !error);
  }

  async function handleRegister() {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            name: form.name.trim(),
          },
        },
      });

      if (error) {
        Alert.alert('Erro ao cadastrar', error.message);
        return;
      }

      Alert.alert('Cadastro realizado', 'Usuário criado com sucesso.', [
        { text: 'Ir para login', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (error) {
      Alert.alert('Erro ao cadastrar', error.message);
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
            <Text style={styles.title}>Crie seu cadastro</Text>
            <Text style={styles.subtitle}>
              Prepare sua conta para receber lembretes quando chegar perto dos locais cadastrados.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nome</Text>
              <TextInput
                autoCapitalize="words"
                autoComplete="name"
                onChangeText={(value) => updateField('name', value)}
                placeholder="Seu nome"
                placeholderTextColor="#8A94A6"
                style={[styles.input, errors.name ? styles.inputError : null]}
                value={form.name}
              />
              {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
            </View>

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
                autoComplete="password-new"
                onChangeText={(value) => updateField('password', value)}
                placeholder="Mínimo de 6 caracteres"
                placeholderTextColor="#8A94A6"
                secureTextEntry
                style={[styles.input, errors.password ? styles.inputError : null]}
                value={form.password}
              />
              {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirmar senha</Text>
              <TextInput
                autoCapitalize="none"
                autoComplete="password-new"
                onChangeText={(value) => updateField('confirmPassword', value)}
                placeholder="Repita sua senha"
                placeholderTextColor="#8A94A6"
                secureTextEntry
                style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
                value={form.confirmPassword}
              />
              {errors.confirmPassword ? (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              ) : null}
            </View>

            <Pressable
              disabled={loading}
              style={[styles.primaryButton, loading ? styles.buttonDisabled : null]}
              onPress={handleRegister}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Cadastrando...' : 'Cadastrar'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Já tem conta?</Text>
            <Pressable onPress={() => navigation.navigate('Login')}>
              <Text style={styles.linkText}>Entrar</Text>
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
    marginBottom: 28,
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
  inputError: {
    borderColor: '#C94848',
  },
  errorText: {
    color: '#C94848',
    fontSize: 13,
    lineHeight: 18,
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
    marginTop: 24,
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
