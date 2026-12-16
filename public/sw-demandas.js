/* Service worker do VITRAL (escopo "/"): notificações de demandas e página
   "sem conexão" do app instalado. Guarda em cache SÓ a página offline (com o ícone embutido)
   — nunca telas, dados de clientes ou respostas do servidor. Mantém o mesmo
   nome de arquivo: as inscrições de notificação já existentes dependem dele. */
const CACHE = "vitral-offline-v1";
const ARQUIVOS_OFFLINE = ["/offline.html"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARQUIVOS_OFFLINE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const nome of await caches.keys()) if (nome.startsWith("vitral-offline-") && nome !== CACHE) await caches.delete(nome);
    await self.clients.claim();
  })());
});
// Só abertura de tela (GET). Com internet, vai direto ao servidor, sem cache;
// sem internet, mostra a página "sem conexão". Envios de formulário não passam aqui.
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.mode !== "navigate" || req.method !== "GET") return;
  event.respondWith(fetch(req).catch(async () => (await caches.match("/offline.html")) || Response.error()));
});

self.addEventListener("push",event=>{
  let data={};
  try{data=event.data?.json()||{}}catch{}
  const url=typeof data.url==="string"&&/^\/demandas\/[0-9a-f-]{36}$/i.test(data.url)
    ?data.url:"/demandas";
  const title=typeof data.title==="string"?data.title:"VITRAL · Nova demanda";
  event.waitUntil(self.registration.showNotification(title,{
    body:"Há uma atualização na sua Central de Demandas.",
    icon:"/icons/icon-192.png",
    tag:"demandas-"+url,renotify:true,
    data:{url},
  }));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const url=event.notification.data?.url||"/demandas";
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const dest=new URL(url,self.location.origin).href;
    for(const tab of tabs){
      if(tab.url.startsWith(self.location.origin)){
        await tab.focus();
        if("navigate" in tab)await tab.navigate(dest);
        return;
      }
    }
    await self.clients.openWindow(dest);
  })());
});
