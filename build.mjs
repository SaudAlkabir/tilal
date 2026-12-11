import {readFileSync as read, writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
const text=file=>read(file,'utf8')
const {outputFiles}=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2020',write:false,legalComments:'inline'})
const css=text('src/style.css').replace('ART_DATA',read('assets/valley.webp').toString('base64')).replace('FONT_DATA',read('assets/cairo.woff2').toString('base64'))
const licenses=['Three','Cairo'].map(id=>text('assets/'+id+'-LICENSE.txt')).join('\n')
const page=text('src/page.html').replace('/*STYLE*/',()=>css).replace('/*GAME*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('</body>',()=>'<script type="text/plain" id="licenses">'+licenses+'</script>\n</body>')
const hash=createHash('sha256').update(page).digest('hex').slice(0,12)
write('index.html',page)
write('sw.js',text('src/offline.js').replace('VERSION_HASH',hash))
console.log('Tilal '+hash+' • '+Math.round(Buffer.byteLength(page)/1024)+' KiB')
