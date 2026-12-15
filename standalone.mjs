import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Inline the Vite bundle for opening directly from disk without a local server.
const html=await readFile('dist/index.html','utf8')
const script=/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/
const match=html.match(script)
if(!match) throw Error("Could not find the Vite entry script")
const code=await readFile('dist/'+match[1],'utf8')
const offline=html.replace(script,()=>'<script type="module">'+code.replaceAll('</script','<\\/script')+'</script>')
const license=await readFile('node_modules/three/LICENSE','utf8')
const notice='\n<!-- Three.js\n'+license+'\n-->\n'
await writeFile('dist/DALER.html',offline+notice)
await writeFile('dist/index.html',html+notice)

// GitHub Pages serves this directory directly from the main branch.
await mkdir('docs', {recursive:true})
await writeFile('docs/index.html',offline+notice)

