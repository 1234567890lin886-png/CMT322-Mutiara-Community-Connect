import {build} from 'esbuild';
import {bundleAssets} from './assets.mjs';
await build({
  entryPoints:['server/worker.js'],format:'esm',platform:'browser',target:'es2022',bundle:true,
  outfile:'dist/server/index.js',logLevel:'info',plugins:[{
    name:'community-assets',setup(builder){
      builder.onResolve({filter:/^mcc:assets$/},()=>({path:'assets.json',namespace:'app'}));
      builder.onLoad({filter:/.*/,namespace:'app'},()=>({loader:'json',contents:JSON.stringify(bundleAssets())}));
    }
  }]
});
