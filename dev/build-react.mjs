/* Bundle React + ReactDOM into dev/harness/react-bundle.js for the fake host.
 *
 * The harness needs the exact React build the running DSH Web app uses, so this
 * script reads a DSH checkout instead of pinning versions here:
 *
 *   DSH_CHECKOUT=/path/to/dsh-checkout node dev/build-react.mjs
 *   # or: node dev/build-react.mjs /path/to/dsh-checkout
 *
 * The checkout must have its dependencies installed (pnpm install) and expose
 * esbuild, react and react-dom under apps/web/node_modules.
 */
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const CHECKOUT = process.env.DSH_CHECKOUT || process.argv[2]
if (!CHECKOUT) {
  console.error('missing DSH checkout: pass DSH_CHECKOUT=<dir> or the directory as the first argument')
  process.exit(1)
}
const ROOT = path.resolve(CHECKOUT)
const WEB = path.join(ROOT, 'apps', 'web')
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'harness', 'react-bundle.js')

const req = createRequire(path.join(WEB, 'package.json'))
const requireFromWeb = (id) => {
  try {
    return req(id)
  } catch {
    throw new Error(`cannot resolve ${id} from ${WEB}; run pnpm install in the checkout`)
  }
}
const esbuild = requireFromWeb('esbuild')
const reactDir = path.dirname(req.resolve('react/package.json'))
const reactDomDir = path.dirname(req.resolve('react-dom/package.json'))
console.log('react', req(path.join(reactDir, 'package.json')).version, '| react-dom', req(path.join(reactDomDir, 'package.json')).version)

const res = await esbuild.build({
  stdin: {
    contents: `
      import * as React from 'react'
      import * as ReactDOMClient from 'react-dom/client'
      window.React = React
      window.ReactDOMClient = ReactDOMClient
    `,
    resolveDir: WEB,
    loader: 'js',
  },
  bundle: true,
  format: 'iife',
  absWorkingDir: WEB,
  define: { 'process.env.NODE_ENV': '"development"' },
  outfile: OUT,
  logLevel: 'info',
})
console.log('bundled ->', OUT, res.outputFile && res.outputFile.length)