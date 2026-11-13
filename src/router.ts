import { createRouter, createWebHistory } from 'vue-router'
import HomePage from './pages/HomePage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    // Unknown paths fall back to home until more pages exist.
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
