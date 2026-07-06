import { supabase } from './supabase';

async function getCurrentUserId() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  if (!user) {
    throw new Error('Usuário não autenticado.');
  }

  return user.id;
}

export async function listTasks(filters = {}) {
  const userId = await getCurrentUserId();

  let query = supabase
    .from('tarefas')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (filters.prioridade && filters.prioridade !== 'todas') {
    query = query.eq('prioridade', filters.prioridade);
  }

  if (filters.status === 'pendentes') {
    query = query.eq('concluida', false);
  }

  if (filters.status === 'concluidas') {
    query = query.eq('concluida', true);
  }

  return query;
}

export async function createTask(task) {
  const userId = await getCurrentUserId();

  return supabase
    .from('tarefas')
    .insert({
      user_id: userId,
      titulo: task.titulo,
      descricao: task.descricao || null,
      prioridade: task.prioridade,
      concluida: task.concluida ?? false,
      latitude: task.latitude ?? null,
      longitude: task.longitude ?? null,
      nome_local: task.nome_local || null,
    })
    .select()
    .single();
}

export async function updateTask(id, changes) {
  const userId = await getCurrentUserId();

  return supabase
    .from('tarefas')
    .update(changes)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single();
}

export async function markTaskAsCompleted(id) {
  return updateTask(id, { concluida: true });
}

export async function deleteTask(id) {
  const userId = await getCurrentUserId();

  return supabase.from('tarefas').delete().eq('id', id).eq('user_id', userId);
}
