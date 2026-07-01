import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function TestTwoScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.title}>Teste 2</Text>
        <Text style={styles.subtitle}>Segunda aba temporaria para validacoes de layout e fluxo.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#1F2933',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: '#52606D',
    fontSize: 16,
    lineHeight: 24,
  },
});
