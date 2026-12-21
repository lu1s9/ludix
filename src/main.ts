import { createApp } from 'vue'
import App from './App.vue'
import { initNativeApp } from './core/nativeApp'
import { i18n } from './i18n'
import { router } from './router'
import './style.css'

initNativeApp(router)
createApp(App).use(i18n).use(router).mount('#app')
