// Builds one standalone player bundle per activity type into public/players/.
// The app downloads these files and inlines them into exported HTML files.
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

// An exported file is opened straight from disk, so the limit is on raw size.
const MAX_BYTES = 150 * 1024

const root = fileURLToPath(new URL('..', import.meta.url))
const activitiesDir = join(root, 'src/activities')
const outDir = join(root, 'public/players')

const types = readdirSync(activitiesDir).filter((name) =>
  existsSync(join(activitiesDir, name, 'Player.vue')),
)

rmSync(outDir, { recursive: true, force: true })

let tooBig = false
for (const type of types) {
  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    plugins: [vue()],
    resolve: {
      alias: {
        'virtual:activity-player': join(activitiesDir, type, 'Player.vue'),
        '@': join(root, 'src'),
      },
    },
    define: {
      // Library builds do not set these; without them Vue ships its dev build.
      'process.env.NODE_ENV': '"production"',
      __VUE_OPTIONS_API__: 'false',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
    build: {
      outDir,
      emptyOutDir: false,
      lib: {
        entry: join(root, 'src/player/main.ts'),
        name: 'ActivityPlayer',
        formats: ['iife'],
        fileName: () => `${type}.js`,
        cssFileName: type,
      },
    },
  })

  const bytes = ['js', 'css']
    .map((extension) => statSync(join(outDir, `${type}.${extension}`)).size)
    .reduce((total, size) => total + size, 0)
  const over = bytes > MAX_BYTES
  tooBig ||= over
  console.log(`player ${type}: ${(bytes / 1024).toFixed(1)} KB${over ? ' (over the limit)' : ''}`)
}

if (tooBig) {
  console.error(`A player bundle is over ${MAX_BYTES / 1024} KB.`)
  process.exit(1)
}
