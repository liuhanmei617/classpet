/* No private keys, no stored passwords; session token stays in memory. */
window.PetCloud = (()=>{
 let session=null;
 function config(){const c=window.PET_CLOUD||{};const url=String(c.url||'').trim().replace(/\/$/,'');const key=String(c.key||'').trim();if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!key||key.startsWith('sb_secret_'))throw Error('尚未设置 Supabase：请填写 config.js 的项目 URL 和公开密钥。');if(!key.startsWith('sb_publishable_')){try{const p=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(p.role!=='anon')throw Error()}catch{throw Error('只允许 Publishable 或 anon 密钥，禁止使用私密密钥。')}}return {url,key}}
 async function request(path,method='GET',body,auth=true){const c=config();if(auth&&!session)throw Error('请先登录。');if(auth&&session.expires_at&&Date.now()/1000>=session.expires_at-10){session=null;throw Error('登录已过期，请重新登录。')};const headers={apikey:c.key,'Content-Type':'application/json'};if(auth)headers.Authorization='Bearer '+session.access_token;const r=await fetch(c.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});let d;try{d=await r.json()}catch{d=null};if(!r.ok){if(r.status===401)session=null;throw Error(r.status===401?'登录无效或已过期，请重新登录。':r.status===403?'没有访问权限。':(d?.msg||d?.message||d?.error_description||'请求失败 '+r.status))}return d}
 async function login(email,password){session=null;const d=await request('/auth/v1/token?grant_type=password','POST',{email,password},false);if(!d?.access_token||!d?.user?.id)throw Error('登录失败。');session={...d,expires_at:d.expires_at||Date.now()/1000+d.expires_in};return d.user.id}
 async function logout(){try{if(session)await request('/auth/v1/logout','POST')}finally{session=null}}
 return {login,logout,request,clear:()=>{session=null},id:()=>session?.user?.id||null,configured:()=>{try{config();return true}catch{return false}}};
})();

// The first eight random characters identify a reserved example.com alias; the remaining 20 are a 100-bit random secret. No credentials are persisted.
window.PetCodes = (()=>{
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 function parse(input){const raw=String(input).toUpperCase().replace(/[\s-]/g,'');if(raw.length!==28||[...raw].some(c=>!alphabet.includes(c)))throw Error('请输入老师给你的完整登录码。');return {email:'pet-'+raw.slice(0,8).toLowerCase()+'@example.com',password:raw+'a1!',code:raw.slice(0,8)+'-'+raw.slice(8).match(/.{5}/g).join('-')};}
 function generate(){const bytes=crypto.getRandomValues(new Uint8Array(28));return parse(Array.from(bytes,x=>alphabet[x&31]).join(''));}
 return {parse,generate};
})();
