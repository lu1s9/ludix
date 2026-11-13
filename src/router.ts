import { createRouter, createWebHistory } from 'vue-router'
import EditorPage from './pages/EditorPage.vue'
import HomePage from './pages/HomePage.vue'
import LibraryPage from './pages/LibraryPage.vue'
import PlayPage from './pages/PlayPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/activities', name: 'library', component: LibraryPage },
    { path: '/edit/:id', name: 'edit', component: EditorPage, props: true },
    { path: '/play/:id', name: 'play', component: PlayPage, props: true },
    // Unknown paths fall back to home.
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
