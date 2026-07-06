import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { deleteTask, listTasks, updateTask } from '../lib/tasks';

const priorityLabels = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

const priorityColors = {
  alta: '#C94848',
  media: '#C27A1A',
  baixa: '#26735D',
};

const priorityFilters = [
  { label: 'Todas', value: 'todas' },
  { label: 'Alta', value: 'alta' },
  { label: 'Média', value: 'media' },
  { label: 'Baixa', value: 'baixa' },
];

export default function HomeScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState('todas');
  const [deletingTaskId, setDeletingTaskId] = useState(null);

  const pendingCount = tasks.filter((task) => !task.concluida).length;
  const completedCount = tasks.filter((task) => task.concluida).length;
  const mappedCount = tasks.filter(
    (task) =>
      task.latitude !== null &&
      task.latitude !== '' &&
      task.longitude !== null &&
      task.longitude !== ''
  ).length;

  const loadTasks = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error } = await listTasks({ prioridade: priorityFilter });

      if (error) {
        Alert.alert('Erro ao carregar tarefas', error.message);
        return;
      }

      setTasks(data || []);
    } catch (error) {
      Alert.alert('Erro ao carregar tarefas', error.message);
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  async function handleToggleTaskStatus(task) {
    try {
      const { error } = await updateTask(task.id, { concluida: !task.concluida });

      if (error) {
        Alert.alert('Erro ao alterar status', error.message);
        return;
      }

      loadTasks();
    } catch (error) {
      Alert.alert('Erro ao alterar status', error.message);
    }
  }

  function handleDeleteTask(task) {
    Alert.alert(
      'Excluir tarefa',
      `Deseja excluir a tarefa "${task.titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            setDeletingTaskId(task.id);

            try {
              const { error } = await deleteTask(task.id);

              if (error) {
                Alert.alert('Erro ao excluir tarefa', error.message);
                return;
              }

              setTasks((currentTasks) =>
                currentTasks.filter((currentTask) => currentTask.id !== task.id)
              );
            } catch (error) {
              Alert.alert('Erro ao excluir tarefa', error.message);
            } finally {
              setDeletingTaskId(null);
            }
          },
        },
      ]
    );
  }

  function renderTask({ item }) {
    const priorityColor = priorityColors[item.prioridade] || '#8A94A6';

    return (
      <View style={styles.taskCard}>
        <View style={styles.taskHeader}>
          <View style={styles.taskTitleGroup}>
            <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
            <Text style={[styles.taskTitle, item.concluida ? styles.doneTaskTitle : null]}>
              {item.titulo}
            </Text>
          </View>
          <Text style={[styles.statusText, item.concluida ? styles.doneStatusText : null]}>
            {item.concluida ? 'Concluída' : 'Pendente'}
          </Text>
        </View>

        {item.descricao ? <Text style={styles.taskDescription}>{item.descricao}</Text> : null}

        <View style={styles.taskMetaRow}>
          <Text style={styles.taskMeta}>
            Prioridade: {priorityLabels[item.prioridade] || item.prioridade}
          </Text>
          {item.nome_local ? <Text style={styles.taskMeta}>Local: {item.nome_local}</Text> : null}
        </View>

        <View style={styles.taskActions}>
          <Pressable onPress={() => handleToggleTaskStatus(item)} style={styles.completeButton}>
            <Text style={styles.completeButtonText}>
              {item.concluida ? 'Marcar como pendente' : 'Marcar como concluída'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityLabel={`Excluir tarefa ${item.titulo}`}
            disabled={deletingTaskId === item.id}
            onPress={() => handleDeleteTask(item)}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed ? styles.deleteButtonPressed : null,
              deletingTaskId === item.id ? styles.deleteButtonDisabled : null,
            ]}
          >
            <Ionicons color="#FFFFFF" name="trash-outline" size={20} />
          </Pressable>
        </View>
      </View>
    );
  }

  function renderHeader() {
    return (
      <View>
        <View style={styles.header}>
          <Text style={styles.appName}>RotinaApp</Text>
          <Text style={styles.title}>Minhas tarefas</Text>
          <Text style={styles.subtitle}>
            Acompanhe suas tarefas cadastradas e os locais importantes da sua rotina.
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{pendingCount}</Text>
            <Text style={styles.summaryLabel}>Pendentes</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{completedCount}</Text>
            <Text style={styles.summaryLabel}>Concluídas</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{mappedCount}</Text>
            <Text style={styles.summaryLabel}>No mapa</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Tarefas</Text>

        <View style={styles.filterRow}>
          {priorityFilters.map((filter) => {
            const selected = priorityFilter === filter.value;

            return (
              <Pressable
                key={filter.value}
                onPress={() => setPriorityFilter(filter.value)}
                style={[styles.filterButton, selected ? styles.filterButtonActive : null]}
              >
                <Text
                  style={[styles.filterButtonText, selected ? styles.filterButtonTextActive : null]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  function renderEmptyList() {
    if (loading) {
      return (
        <View style={styles.emptyState}>
          <ActivityIndicator color="#26735D" />
          <Text style={styles.emptyText}>Carregando tarefas...</Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyTitle}>Nenhuma tarefa cadastrada</Text>
        <Text style={styles.emptyText}>Toque no botão + para criar sua primeira tarefa.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <FlatList
          contentContainerStyle={styles.listContent}
          data={tasks}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmptyList}
          ListHeaderComponent={renderHeader}
          renderItem={renderTask}
        />

        <Pressable
          accessibilityLabel="Adicionar tarefa"
          onPress={() => navigation.navigate('AddTask')}
          style={styles.fab}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F8FA',
  },
  container: {
    flex: 1,
  },
  listContent: {
    padding: 24,
    paddingBottom: 112,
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
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
    width: '100%',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: 0,
    flexGrow: 1,
    minWidth: 0,
    minHeight: 92,
    padding: 16,
    justifyContent: 'center',
  },
  summaryNumber: {
    color: '#26735D',
    fontSize: 34,
    fontWeight: '800',
  },
  summaryLabel: {
    color: '#52606D',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: 4,
  },
  sectionTitle: {
    color: '#1F2933',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
    marginTop: 4,
  },
  filterRow: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterButton: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minWidth: 70,
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  filterButtonActive: {
    backgroundColor: '#26735D',
    borderColor: '#26735D',
  },
  filterButtonText: {
    color: '#52606D',
    fontSize: 13,
    fontWeight: '800',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  taskCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  taskHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  taskTitleGroup: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  priorityDot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  taskTitle: {
    color: '#1F2933',
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  doneTaskTitle: {
    color: '#8A94A6',
    textDecorationLine: 'line-through',
  },
  statusText: {
    color: '#C27A1A',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 20,
  },
  doneStatusText: {
    color: '#26735D',
  },
  taskDescription: {
    color: '#52606D',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
  },
  taskMetaRow: {
    gap: 4,
    marginTop: 12,
  },
  taskMeta: {
    color: '#52606D',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  taskActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    marginTop: 14,
  },
  completeButton: {
    alignItems: 'center',
    borderColor: '#26735D',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 12,
  },
  completeButtonText: {
    color: '#26735D',
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: '#C94848',
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  deleteButtonPressed: {
    backgroundColor: '#A93636',
  },
  deleteButtonDisabled: {
    opacity: 0.55,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D9E2EC',
    borderRadius: 8,
    borderWidth: 1,
    padding: 24,
  },
  emptyTitle: {
    color: '#1F2933',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyText: {
    color: '#52606D',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },
  fab: {
    alignItems: 'center',
    backgroundColor: '#26735D',
    borderRadius: 28,
    bottom: 24,
    elevation: 5,
    height: 56,
    justifyContent: 'center',
    position: 'absolute',
    right: 24,
    shadowColor: '#1F2933',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    width: 56,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '600',
    lineHeight: 40,
  },
});
