
<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/secureApi.js';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();

const kind = ref('tasks');
const rows = ref([]);
const projects = ref([]);
const editing = ref(null);

const title = ref('');
const description = ref('');
const status = ref('todo');
const priority = ref('medium');
const projectId = ref(null);
const dueDate = ref('');

const error = ref('');
const busy = ref(false);

function reset() {
  editing.value = null;
  title.value = '';
  description.value = '';
  status.value = 'todo';
  priority.value = 'medium';
  projectId.value = null;
  dueDate.value = '';
}

async function load() {
  projects.value = await api('/projects');

  rows.value = kind.value === 'projects'
    ? projects.value
    : await api('/tasks');
}

async function run(action) {
  if (busy.value) return;

  busy.value = true;
  error.value = '';

  try {
    await action();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}

function changeKind() {
  reset();
  rows.value = [];
  return run(load);
}

function edit(row) {
  editing.value = row.id;
  title.value = row.title ?? row.name;
  description.value = row.description ?? '';
  status.value = row.status ?? 'todo';
  priority.value = row.priority ?? 'medium';
  projectId.value = row.projectId ?? null;
  dueDate.value = row.dueDate ?? '';
}

function save() {
  return run(async () => {
    const data = kind.value === 'projects'
      ? {
          name: title.value,
          description: description.value
        }
      : {
          title: title.value,
          description: description.value,
          status: status.value,
          priority: priority.value,
          projectId: projectId.value,
          dueDate: dueDate.value
        };

    const base = `/${kind.value}`;

    await api(
      editing.value === null
        ? base
        : `${base}/${editing.value}`,
      editing.value === null ? 'POST' : 'PUT',
      data
    );

    reset();
    await load();
  });
}

function remove(id) {
  if (!window.confirm('Видалити цей запис?')) return;

  return run(async () => {
    await api(`/${kind.value}/${id}`, 'DELETE');
    reset();
    await load();
  });
}

function projectName(id) {
  return projects.value.find(p => p.id === id)?.name
    || 'Без проєкту';
}

onMounted(() => run(load));
</script>

<template>
  <f7-block strong class="workspace">
    <h2>Приватний робочий простір</h2>

    <p>Користувач: {{ auth.user?.email }}</p>

    <f7-button
      :disabled="busy"
      @click="run(() => auth.logout())"
    >
      Вийти
    </f7-button>

    <label>
      Розділ
      <select
        v-model="kind"
        :disabled="busy"
        @change="changeKind"
      >
        <option value="tasks">Завдання</option>
        <option value="projects">Проєкти</option>
      </select>
    </label>

    <form @submit.prevent="save">
      <fieldset :disabled="busy">
        <p>
          <label>
            Назва
            <input
              v-model="title"
              required
              :maxlength="kind === 'tasks' ? 150 : 100"
            />
          </label>
        </p>

        <p>
          <label>
            Опис
            <textarea
              v-model="description"
              maxlength="2000"
            />
          </label>
        </p>

        <template v-if="kind === 'tasks'">
          <p>
            <label>
              Статус
              <select v-model="status">
                <option value="todo">До виконання</option>
                <option value="in_progress">У роботі</option>
                <option value="done">Виконано</option>
              </select>
            </label>
          </p>

          <p>
            <label>
              Пріоритет
              <select v-model="priority">
                <option value="low">Низький</option>
                <option value="medium">Середній</option>
                <option value="high">Високий</option>
              </select>
            </label>
          </p>

          <p>
            <label>
              Проєкт
              <select v-model="projectId">
                <option :value="null">Без проєкту</option>

                <option
                  v-for="p in projects"
                  :key="p.id"
                  :value="p.id"
                >
                  {{ p.name }}
                </option>
              </select>
            </label>
          </p>

          <p>
            <label>
              Дедлайн
              <input
                v-model="dueDate"
                type="date"
              />
            </label>
          </p>
        </template>

        <button
          class="button button-fill"
          type="submit"
        >
          {{ editing === null
            ? 'Створити'
            : 'Зберегти' }}
        </button>

        <button
          class="button"
          type="button"
          @click="reset"
        >
          Скасувати
        </button>
      </fieldset>
    </form>

    <f7-button
      :disabled="busy"
      @click="run(load)"
    >
      Оновити дані
    </f7-button>

    <p v-if="error" role="alert">
      {{ error }}
    </p>

    <p v-if="busy">Завантаження...</p>
    <p v-else-if="!rows.length">Немає записів</p>

    <article
      v-for="row in rows"
      :key="row.id"
    >
      <strong>{{ row.title ?? row.name }}</strong>

      <p>{{ row.description }}</p>

      <template v-if="kind === 'tasks'">
        <p>Статус: {{ row.status }}</p>
        <p>Пріоритет: {{ row.priority }}</p>
        <p>Проєкт: {{ projectName(row.projectId) }}</p>
        <p>Дедлайн: {{ row.dueDate || 'Не встановлено' }}</p>
      </template>

      <f7-button
        :disabled="busy"
        @click="edit(row)"
      >
        Редагувати
      </f7-button>

      <f7-button
        :disabled="busy"
        @click="remove(row.id)"
      >
        Видалити
      </f7-button>
    </article>
  </f7-block>
</template>

<style scoped>
.workspace input,
.workspace textarea,
.workspace select {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
  border: 1px solid #999;
  border-radius: 6px;
}

fieldset {
  border: 0;
  padding: 0;
  margin: 0;
}

article {
  border: 1px solid #999;
  border-radius: 8px;
  padding: 12px;
  margin: 12px 0;
}

p[role="alert"] {
  color: #d32f2f;
}
</style>
