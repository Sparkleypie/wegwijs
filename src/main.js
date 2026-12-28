import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import App from './App.vue';
import './style.css';
import AnswersView from './views/AnswersView.vue';
import ContactsView from './views/ContactsView.vue';
import EditPageView from './views/EditPageView.vue';
import HomeView from './views/HomeView.vue';
import PageView from './views/PageView.vue';
import PagesView from './views/PagesView.vue';
import PlanView from './views/PlanView.vue';
import SearchView from './views/SearchView.vue';
import TripView from './views/TripView.vue';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, saved) => (to.path === from.path ? undefined : saved ?? { top: 0 }),
  routes: [
    { path: '/', component: HomeView },
    { path: '/startplan', component: PlanView },
    { path: '/uitleg', component: PagesView },
    { path: '/uitleg/nieuw', component: EditPageView },
    { path: '/uitleg/:id(\\d+)', component: PageView },
    { path: '/uitleg/:id(\\d+)/wijzigen', component: EditPageView },
    { path: '/wie', component: ContactsView },
    { path: '/vragen', component: AnswersView },
    { path: '/op-pad/:id(\\d+)?', component: TripView },
    { path: '/zoeken', component: SearchView },
    { path: '/:rest(.*)*', redirect: '/' }
  ]
});

createApp(App).use(router).mount('#app');
