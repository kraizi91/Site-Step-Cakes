const API_BASE = 'https://api.stepcakes.ru';
const TOKEN_KEY = 'stepcakes_admin_token';
const uploadedUrls = new Map();

function apiError(message, status = 500) { return { message: message || 'Ошибка запроса', status }; }
async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  try {
    const response = await fetch(API_BASE + path, { ...options, headers });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) return { data: null, error: apiError(data?.error || data?.message || 'Ошибка сервера', response.status) };
    return { data, error: null };
  } catch (error) { return { data: null, error: apiError(error.message || 'Нет связи с сервером', 0) }; }
}
class Query {
  constructor(table) {
    this.table=table; this.method='GET'; this.values=null; this.filters=[]; this.orders=[];
    this.columns='*'; this.returning=false; this.singleMode=''; this.countMode=''; this.head=false; this.conflict='';
  }
  select(columns='*', options={}) { this.columns=columns; this.returning=this.method!=='GET'; this.countMode=options.count||''; this.head=!!options.head; return this; }
  eq(column,value) { this.filters.push({op:'eq',column,value}); return this; }
  in(column,values) { this.filters.push({op:'in',column,values}); return this; }
  order(column,options={}) { this.orders.push({column,ascending:options.ascending!==false}); return this; }
  insert(values) { this.method='POST'; this.values=values; return this; }
  update(values) { this.method='PATCH'; this.values=values; return this; }
  delete() { this.method='DELETE'; return this; }
  upsert(values,options={}) { this.method='UPSERT'; this.values=values; this.conflict=options.onConflict||''; return this; }
  single() { this.singleMode='single'; return this; }
  maybeSingle() { this.singleMode='maybe'; return this; }
  then(resolve,reject) { return this.execute().then(resolve,reject); }
  async execute() {
    const params=new URLSearchParams(); params.set('select',this.columns||'*');
    this.filters.forEach(f=>params.append(f.op,f.op==='eq'?f.column+':'+String(f.value):f.column+':'+f.values.join(',')));
    this.orders.forEach(o=>params.append('order',o.column+':'+(o.ascending?'asc':'desc')));
    if(this.countMode)params.set('count',this.countMode); if(this.head)params.set('head','true');
    let path='/api/admin/data/'+encodeURIComponent(this.table), options={method:this.method};
    if(this.method==='POST')options.body=JSON.stringify({values:this.values,returning:this.returning});
    if(this.method==='PATCH'||this.method==='DELETE')options.body=JSON.stringify({values:this.values,filters:this.filters});
    if(this.method==='UPSERT'){path+='/upsert';options.body=JSON.stringify({values:this.values,onConflict:this.conflict});}
    if(this.method==='GET')path+='?'+params.toString();
    const result=await request(path,options);
    if(result.error)return {data:null,error:result.error,count:null};
    if(this.head)return {data:null,error:null,count:result.data?.count??0};
    let data=result.data?.data??result.data;
    if(this.singleMode){if(Array.isArray(data)){if(this.singleMode==='single'&&data.length!==1)return {data:null,error:apiError('Ожидалась одна запись',406)};data=data[0]??null;}if(this.singleMode==='single'&&!data)return {data:null,error:apiError('Запись не найдена',406)};}
    return {data,error:null,count:result.data?.count??null};
  }
}
function createAdminClient() {
  const listeners=new Set();
  const auth={
    async signInWithPassword({email,password}) {
      const result=await request('/api/auth/login',{method:'POST',body:JSON.stringify({email,password})});
      if(result.error)return {data:{user:null,session:null},error:result.error};
      const token=result.data.token;localStorage.setItem(TOKEN_KEY,token);
      const user=result.data.user||result.data.admin,session={access_token:token,user};
      listeners.forEach(fn=>fn('SIGNED_IN',session));return {data:{user,session},error:null};
    },
    async getSession() {
      const token=localStorage.getItem(TOKEN_KEY);if(!token)return {data:{session:null},error:null};
      const result=await request('/api/auth/me');
      if(result.error){localStorage.removeItem(TOKEN_KEY);return {data:{session:null},error:result.error};}
      const user=result.data.user||result.data;return {data:{session:{access_token:token,user}},error:null};
    },
    async signOut(){localStorage.removeItem(TOKEN_KEY);listeners.forEach(fn=>fn('SIGNED_OUT',null));return {error:null};},
    onAuthStateChange(callback){listeners.add(callback);return {data:{subscription:{unsubscribe:()=>listeners.delete(callback)}}};}
  };
  return {
    auth,from(table){return new Query(table);},
    storage:{from(bucket){return {
      async upload(path,file){
        const kind=path.startsWith('slides/')?'slides':'products',form=new FormData();form.append('file',file);
        const result=await request('/api/admin/upload/'+kind,{method:'POST',body:form});
        if(result.error)return {data:null,error:result.error};
        uploadedUrls.set(path,result.data.image_url);return {data:{path},error:null};
      },
      getPublicUrl(path){return {data:{publicUrl:uploadedUrls.get(path)||''}};},
      async remove(paths){
        const results=await Promise.all(paths.map(async path=>{
          const url=uploadedUrls.get(path);if(!url)return {error:null}; // Старые файлы Supabase не удаляем.
          const match=url.match(/\/uploads\/(products|slides)\/([^/?#]+)/);if(!match)return {error:null};
          const result=await request('/api/admin/upload/'+match[1]+'/'+encodeURIComponent(match[2]),{method:'DELETE'});
          uploadedUrls.delete(path);return {error:result.error};
        }));
        return {data:null,error:results.find(x=>x.error)?.error||null};
      }
    }}}
  };
}
export { createAdminClient };
