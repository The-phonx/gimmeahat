// No free-form proxy. Only fetch an avatar path on that site's image domain from this browser.
function avatarImageURL(key,value){
 let url;
 try{url=new URL(value)}catch{return ''}
 if(url.protocol!=='https:'||url.port||url.username||url.password)return '';
 const {hostname:host,pathname:path}=url;
 if(key==='discord'&&['cdn.discordapp.com','media.discordapp.net'].includes(host)){
  const avatar=/^\/(?:guilds\/\d{15,21}\/users\/\d{15,21}\/avatars|avatars\/\d{15,21})\/(?:a_)?[a-f0-9]{32}\.(?:png|jpg|jpeg|gif|webp|avif)$/i;
  if(!avatar.test(path)&&!/^\/embed\/avatars\/[0-5]\.png$/.test(path))return '';
  return 'https://cdn.discordapp.com'+path+'?size=4096'
 }

 return ''
}
async function remoteAvatar(key,id,signal,imageLink){
 const options={signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error'};
 const encoded=encodeURIComponent(id);
 async function image(url,overrides={}){
  const response=await fetch(url,{...options,...overrides});
  if(response.status===429)throw Error('limit');
  if(!response.ok||Number(response.headers.get('Content-Length'))>12000000)throw Error();
  const data=await response.blob();
  if(!/^image\/(png|jpeg|webp|avif|gif|bmp)$/.test(data.type)||data.size<64||data.size>12000000)throw Error();
  return data
 }
 if(imageLink)return {blob:await image(imageLink),source:key==='discord'?'Discord 头像':'平台图片'};
 if(key==='qq'){
  const blob=await image('/santa/qq.php',{method:'POST',referrerPolicy:'strict-origin',body:new URLSearchParams({qq:id})});
  return {blob,source:'QQ 头像'}
 }
 if(!['telegram','tiktok'].includes(key))throw Error();
 const address='https://unavatar.io/'+key+'/'+encoded+'?fallback=false';
 return {blob:await image(address),source:'公开头像'}
}
