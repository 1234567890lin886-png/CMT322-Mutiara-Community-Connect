import {handle,protect} from './api.js';
import files from 'mcc:assets';

export default {
  async fetch(request,bindings) {
    const url=new URL(request.url);
    if(url.protocol!=='https:') {
      url.protocol='https:';
      return Response.redirect(url.toString(),308);
    }
    if(url.pathname.startsWith('/api/')) {
      const env={DB:bindings.DB,ADMIN_PASSWORD:bindings.ADMIN_PASSWORD,
        REVIEWER_PASSWORD:bindings.REVIEWER_PASSWORD,ITERATIONS:100000};
      return handle(request,env,request.headers.get('CF-Connecting-IP')||'edge');
    }
    const name=url.pathname==='/'?'/index.html':url.pathname;
    const item=files[name];
    if(!item || !['GET','HEAD'].includes(request.method)) return protect(new Response('Page not found',{status:404}));
    const [mime,content,isBinary]=item;
    const body=isBinary?Uint8Array.from(atob(content),v=>v.charCodeAt(0)):content;
    return protect(new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':mime}}));
  }
};
