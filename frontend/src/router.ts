import { createRouter, createWebHistory } from 'vue-router'
import Home from './pages/Home.vue'
import Explore from './pages/Explore.vue'
import Stats from './pages/Stats.vue'
import Login from './pages/Login.vue'
import Terms from './pages/Terms.vue'
import NotFound from './pages/NotFound.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/explore', name: 'explore', component: Explore },
    { path: '/stats', name: 'stats', component: Stats },
    { path: '/login', name: 'login', component: Login },
    // The section is part of the address, so a reload or a shared link lands on
    // the same one. Loaded on demand: visitors never need the admin panel.
    { path: '/my/:tab?', name: 'my', component: () => import('./pages/My.vue') },
    { path: '/admin/:tab?', name: 'admin', component: () => import('./pages/Admin.vue') },
    { path: '/terms', name: 'terms', component: Terms },
    // catch-all: an unknown path used to render the chrome with a blank body
    { path: '/:pathMatch(.*)*', name: 'notfound', component: NotFound },
  ],
  scrollBehavior: (to, from, saved) => saved || (to.name === from.name && to.path === from.path ? undefined : { top: 0 }),
})
