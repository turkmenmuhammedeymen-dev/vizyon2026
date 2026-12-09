(function(){
  var store={};var user=null;
  function mkUser(a){var d=Object.assign({email:'e@x.com',username:'eymen',role:'founder',points:500,isFounder:true,plan:'pro'},a||{});return {id:'u1',get:function(k){return d[k]},set:function(k,v){d[k]=v},save:function(){return Promise.resolve(this)},fetch:function(){return Promise.resolve(this)},getSessionToken:function(){return 'r:x'},toJSON:function(){return d},attributes:d,className:'_User',isCurrent:function(){return true},getEmail:function(){return d.email},getUsername:function(){return d.username}}}
  function Q(n){this.n=n}
  ['equalTo','notEqualTo','limit','skip','descending','ascending','include','select','greaterThan','lessThan','containedIn','exists','doesNotExist','matches','contains','startsWith','notContainedIn','addDescending','addAscending','greaterThanOrEqualTo','lessThanOrEqualTo','or','fromPinWithName','withCount','includeAll','equalToAny'].forEach(function(m){Q.prototype[m]=function(){return this}});
  Q.prototype.find=function(){return Promise.resolve([])};Q.prototype.first=function(){return Promise.resolve(null)};Q.prototype.count=function(){return Promise.resolve(0)};Q.prototype.get=function(){return Promise.resolve(null)};Q.prototype.each=function(){return Promise.resolve()};
  Q.or=function(){return new Q()};
  function O(n){this.className=n;this.d={};this.id=null}
  O.prototype.set=function(k,v){this.d[k]=v;return this};O.prototype.get=function(k){return this.d[k]};O.prototype.save=function(){this.id=this.id||'o'+Math.random();return Promise.resolve(this)};O.prototype.setACL=function(){};O.prototype.destroy=function(){return Promise.resolve()};O.prototype.relation=function(){return {add:function(){},query:function(){return new Q()}}};O.prototype.toJSON=function(){return this.d};O.prototype.increment=function(){};O.prototype.add=function(){};O.prototype.unset=function(){};
  O.extend=function(n){return function(){return new O(n)}};O.registerSubclass=function(){};
  function ACL(){}ACL.prototype.setPublicReadAccess=ACL.prototype.setPublicWriteAccess=ACL.prototype.setReadAccess=ACL.prototype.setWriteAccess=ACL.prototype.setRoleReadAccess=ACL.prototype.setRoleWriteAccess=function(){};
  var cloud=window.__cloud=function(n,p){window.__cloudCalls=(window.__cloudCalls||[]);window.__cloudCalls.push(n);
    if(n==='getMarketProjects')return [{id:'m1',title:'Örnek Proje',description:'Açıklama',price_points:50,type:'web',owner_name:'x'}];
    if(n==='getAnnouncements')return [{id:'a1',title:'Bakım duyurusu',content:'Yarın 02:00 bakım.',createdAt:new Date().toISOString()}];
    if(n==='getPolls')return {active:[{id:'p1',question:'Yeni özellik?',options:['Evet','Hayır'],votes:[3,1],total:4,voted:!!window.__voted},{id:'p2',question:'Tema?',options:['Açık','Koyu'],votes:[0,0],total:0,voted:false}],ended:[{id:'p0',question:'Eski anket',options:['A','B'],votes:[5,5],total:10,voted:true}]};
    if(n==='aethrionTotpStatus')return window.__totpOn?{enabled:true,verified:!!window.__tv,backupLeft:8}:{enabled:false,verified:true,backupLeft:0};
    if(n==='aethrionTotpVerify'){window.__tv=true;return {success:true}}
    if(n==='aethrionSessionList')return {sessions:[{id:'s1abcdefgh',createdAt:new Date().toISOString(),via:'login',current:true},{id:'s2abcdefgh',createdAt:new Date().toISOString(),via:'login',current:false}]};
    if(n==='getActivePoll')return {id:'p1',question:'Yeni özellik?',options:['Evet','Hayır'],votes:[3,1],voted:!!window.__voted};
    if(n==='votePoll'){window.__voted=true;return {success:true}}
    if(n==='aethrionOpsCatalog')return {success:true,workers:[],departments:[],workerCount:0,maxWorkersPerTask:6};
    return {success:true}};
  window.Parse={initialize:function(){},serverURL:'',User:{current:function(){return user},logOut:function(){user=null;return Promise.resolve()},logIn:function(){user=mkUser();return Promise.resolve(user)},become:function(){user=mkUser();return Promise.resolve(user)},signUp:function(){user=mkUser();return Promise.resolve(user)},requestPasswordReset:function(){return Promise.resolve()},currentAsync:function(){return Promise.resolve(user)},_registerAuthenticationProvider:function(){}},Query:Q,Object:O,ACL:ACL,Role:O,File:function(){},GeoPoint:function(){},Cloud:{run:function(n,p){return Promise.resolve(cloud(n,p))}},LiveQueryClient:function(){},CoreManager:{set:function(){},get:function(){return null}},Config:{get:function(){return Promise.resolve({get:function(){return null}})}},Session:{current:function(){return Promise.resolve(null)}},enableLocalDatastore:function(){},enableEncryptedUser:function(){},Analytics:{track:function(){}}};
  window.__login=function(a){user=mkUser(a)};
  try{if(localStorage.getItem('__fake_login'))user=mkUser(JSON.parse(localStorage.getItem('__fake_login')))}catch(e){}
})();
