import { createRouter, createWebHistory } from 'vue-router'
import ActivityLandingPage from './pages/ActivityLandingPage.vue'
import DownloadPlayPage from './pages/DownloadPlayPage.vue'
import DownloadsPage from './pages/DownloadsPage.vue'
import EditorPage from './pages/EditorPage.vue'
import ExploreActivityPage from './pages/ExploreActivityPage.vue'
import ExplorePage from './pages/ExplorePage.vue'
import HomePage from './pages/HomePage.vue'
import LegalPage from './pages/LegalPage.vue'
import LibraryPage from './pages/LibraryPage.vue'
import LoginPage from './pages/LoginPage.vue'
import PlayPage from './pages/PlayPage.vue'
import PrintPage from './pages/PrintPage.vue'

/** True when the app is being shown inside a frame on another page. */
export const framed = window.self !== window.top

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    {
      path: '/crear/:slug',
      name: 'activity-landing',
      component: ActivityLandingPage,
      props: true,
      meta: { ownSeo: true },
    },
    {
      path: '/explorar',
      name: 'explore',
      component: ExplorePage,
      meta: { title: 'explore.title' },
    },
    {
      path: '/explorar/:slug',
      name: 'explore-activity',
      component: ExploreActivityPage,
      props: true,
      meta: { ownSeo: true },
    },
    {
      path: '/descargas',
      name: 'downloads',
      component: DownloadsPage,
      meta: { title: 'downloads.title', noindex: true },
    },
    {
      path: '/descargas/:slug',
      name: 'download-play',
      component: DownloadPlayPage,
      props: true,
      meta: { title: 'downloads.title', noindex: true },
    },
    {
      path: '/activities',
      name: 'library',
      component: LibraryPage,
      meta: { title: 'library.title', noindex: true },
    },
    {
      path: '/edit/:id',
      name: 'edit',
      component: EditorPage,
      props: true,
      meta: { title: 'common.edit', wide: true, noindex: true },
    },
    {
      path: '/play/:id',
      name: 'play',
      component: PlayPage,
      props: true,
      meta: { title: 'common.play', noindex: true },
    },
    // The same player with nothing around it, to be shown inside other sites.
    {
      path: '/embed/:id',
      name: 'embed',
      component: PlayPage,
      props: (route) => ({ id: route.params.id, bare: true }),
      meta: { bare: true, noindex: true },
    },
    {
      path: '/print/:id',
      name: 'print',
      component: PrintPage,
      props: true,
      meta: { title: 'print.print', noindex: true },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginPage,
      meta: { title: 'login.title', noindex: true },
    },
    {
      path: '/privacy',
      name: 'privacy',
      component: LegalPage,
      props: { kind: 'privacy' },
      meta: { title: 'legal.privacy.title' },
    },
    {
      path: '/terms',
      name: 'terms',
      component: LegalPage,
      props: { kind: 'terms' },
      meta: { title: 'legal.terms.title' },
    },
    // Unknown paths fall back to home.
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// Only the embed view may be shown inside other sites. The server already
// refuses to be framed everywhere else, but a framed embed URL could still
// navigate client-side to the rest of the app; this closes that door.
router.beforeEach((to) => !framed || to.meta.bare === true)
