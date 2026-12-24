import {readdirSync} from 'node:fs';
import {extname} from 'node:path';

const types={'.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon'};
export const assets=new Map();
for(const file of readdirSync('public')) {
  const ext=extname(file);
  if(types[ext])assets.set('/'+file,['public/'+file,types[ext]]);
}
