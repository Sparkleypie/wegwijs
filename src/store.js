import { computed, reactive } from 'vue';

export const store = reactive({ data: null, personId: Number(localStorage.getItem('wegwijs-wie')) || null, offline: false, locked: false, toast: null });

const people = computed(() => new Map(store.data?.people.map((person) => [person.id, person])));
const pages = computed(() => new Map(store.data?.pages.map((page) => [page.id, page])));
export const personOf = (id) => people.value.get(id);
export const nameOf = (id) => people.value.get(id)?.name ?? 'niemand';
export const pageOf = (id) => pages.value.get(id);

export const me = computed(() => people.value.get(store.personId));
export const isNew = computed(() => Boolean(me.value?.buddyId));
// Whoever started last comes first.
export const newcomers = computed(() => store.data.people.filter((person) => person.buddyId).sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
export const openQuestions = computed(() => store.data.questions.filter((question) => !question.answeredAt)
  .sort((a, b) => b.alsoAskedBy.length - a.alsoAskedBy.length || b.id - a.id));

// Everyone has at most one visit at a time.
export const myTrip = computed(() => store.data.trips.find((trip) => trip.personId === me.value?.id));

const PHASE_ORDER = { dag: 0, week: 1, maand: 2 };
export function planOf(personId) {
  const done = new Set(store.data.done.filter((entry) => entry.personId === personId).map((entry) => entry.taskId));
  const tasks = store.data.tasks.map((task) => ({ ...task, isDone: done.has(task.id) })).sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || a.id - b.id);
  return { tasks, done: tasks.filter((task) => task.isDone).length, total: tasks.length, next: tasks.filter((task) => !task.isDone) };
}

export function become(id) {
  store.personId = id;
  localStorage.setItem('wegwijs-wie', id);
}

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { 'X-Person': store.personId ?? '', ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body)
    });
  } catch {
    throw new Error('Geen verbinding. Staat Wegwijs nog aan?');
  }
  const data = response.status === 204 || response.headers.get('content-length') === '0' ? null : await response.json().catch(() => null);
  if (response.status === 401) store.locked = true;
  if (!response.ok) throw new Error(data?.error ?? 'Dat ging mis. Probeer het nog een keer.');
  return data;
}

let latest = 0;
export async function refresh() {
  const mine = ++latest;
  try {
    const data = await request('GET', '/state');
    store.offline = false;
    if (mine !== latest) return; // a newer answer is on its way
    // Only touch the screen when something changed, so nothing jumps while someone reads.
    if (JSON.stringify(data) !== JSON.stringify(store.data)) store.data = data;
    if (!me.value) become((newcomers.value[0] ?? data.people[0]).id);
  } catch {
    store.offline = !store.locked;
  }
}

// Returns what went wrong, or nothing when the password was right.
export async function enter(password) {
  try {
    await request('POST', '/enter', { password });
    store.locked = false;
    await refresh();
  } catch (error) {
    return error.message;
  }
}

// Changes something and shows the result. Returns the answer, or undefined after telling what went wrong.
export async function change(method, path, body, message) {
  try {
    const result = await request(method, path, body);
    await refresh();
    if (message) say(message);
    return result ?? true;
  } catch (error) {
    say(error.message, 'error');
    await refresh();
  }
}

let toastTimer;
export function say(message, kind = 'info') {
  clearTimeout(toastTimer);
  store.toast = { message, kind };
  toastTimer = setTimeout(() => { store.toast = null; }, 5000);
}

// Colleagues work in it at the same time, so keep up with them.
const catchUp = () => { if (!document.hidden && !store.locked) refresh(); };
setInterval(catchUp, 5000);
document.addEventListener('visibilitychange', catchUp);
