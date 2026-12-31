let promptEvent=null;const install=document.querySelector('#installHome');
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;install.hidden=false;});
install?.addEventListener('click',async()=>{if(!promptEvent)return;const e=promptEvent;promptEvent=null;try{await e.prompt();}finally{install.hidden=true;}});
window.addEventListener('appinstalled',()=>{if(install)install.hidden=true;});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
