import {readdirSync,readFileSync} from 'node:fs';
import {extname} from 'node:path';

const types={'.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
export const assets=new Map();
for(const file of readdirSync('public')) {
  const ext=extname(file);
  if(types[ext])assets.set('/'+file,['public/'+file,types[ext]]);
}
assets.set('/vendor/qrcode.js',['node_modules/qrcode-generator/qrcode.js',types['.js']]);
assets.set('/vendor/jsqr.js',['node_modules/jsqr/dist/jsQR.js',types['.js']]);
export function bundleAssets(){
  return Object.fromEntries(Array.from(assets,([name,[file,mime]])=>{
    const binary=mime==='image/jpeg'||mime==='image/png'||mime==='image/x-icon';
    return [name,[mime,readFileSync(file,binary?'base64':'utf8'),binary]];
  }));
}
