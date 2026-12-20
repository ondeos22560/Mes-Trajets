const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
require('esbuild').buildSync({entryPoints:['deps.js'],bundle:true,minify:true,outfile:'bundle.js',legalComments:'inline'})
fs.mkdirSync('docs',{recursive:true})
const html=read('ui.html').replace('<style>','<style>'+read('node_modules/leaflet/dist/leaflet.css').replace(/url\(images[^)]+\)/g,'none')+'\n')+['config.js','node_modules/leaflet/dist/leaflet.js','node_modules/leaflet.heat/dist/leaflet-heat.js','bundle.js','full.js','app.js'].map(x=>'<script>\n'+read(x).replaceAll('</script','<\\/script')+'\n</script>').join('')+'</html>'
fs.writeFileSync('docs/index.html',html)
