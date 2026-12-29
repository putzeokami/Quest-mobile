// Junta tudo em um único index.html e copia para o projeto Android.
import {build} from 'esbuild';import fs from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',legalComments:'none',charset:'utf8'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'),font=fs.readFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64');
const css=fs.readFileSync('src/style.css','utf8').replace('FONT',()=>font);
const html=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>css).replace('/*JS*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/VR-Home-Mobile.html',html);
const a='../android/app/src/main/assets';if(fs.existsSync('../android')){fs.mkdirSync(a,{recursive:true});fs.writeFileSync(a+'/index.html',html);}
console.log((html.length/1024|0)+' KB');
