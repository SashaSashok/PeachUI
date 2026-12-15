// Peach UI 0.1.4 — Lampa TV. No external dependencies.
(function(w,d){
'use strict';
if(w.PeachUI)return;
var api=w.PeachUI={version:'0.1.4'}, L,$,C,root,screen,style,paused=false;
var paths={"home":"M3 10 12 2l9 8v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z","next":"M8 4l8 8-8 8","play":"M5 4Q5 2 7 3L21 11Q23 12 21 13L7 21Q5 22 5 20Z","plus":"M12 3v18M3 12h18","info":"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.3","search":"M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6","movie":"M2 4h20v16H2ZM6 4v16M18 4v16M2 9h4M2 15h4M18 9h4M18 15h4","tv":"M2 5h20v13H2ZM8 22h8","heart":"M12 21 3 12C-2 4 7 0 12 6 17 0 26 4 21 12Z","history":"M2 11a10 10 0 1 1 2 7M2 5v6h6M12 7v6l4 2","settings":"M3 6h5m5 0h8M3 17h10m5 0h3M8 3h5v6H8zM13 14h5v6h-5z","list":"M3 5h18M3 12h18M3 19h18","star":"M12 2l3 7 7 .5-5.3 5 1.8 7L12 18l-6.5 3.5 1.8-7-5.3-5L9 9Z","check":"M3 12l6 6L21 5"};
function svg(k){
 return '<svg viewBox="0 0 24 24" fill="'+(k==='home'||k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[k]||paths.list)+'"/></svg>';
}
function safe(fn,def){try{return fn()||def}catch(e){return def}}
function el(parent,cls,value){
 var x=d.createElement('div');x.className='pu-'+cls;
 if(value!=null)x.textContent=String(value);
 parent.appendChild(x);return x;
}
function icon(x,k){x.insertAdjacentHTML('beforeend',svg(k))}
function label(x,t){x.appendChild(d.createTextNode(t))}
function note(s){if(L.Noty)L.Noty.show(s)}
function active(){return safe(function(){return L.Activity.active()},{});}
function enabled(){return safe(function(){return C.enabled().name},'')}
function name(m){return m.title||m.name||m.original_title||m.original_name||''}
function tv(m){return m.media_type==='tv'||!!(m.first_air_date||m.original_name||m.number_of_seasons)}
function id(m){return [m.source||'',tv(m)?'tv':'movie',m.id].join('|')}
function unique(a){
 var out=[],used={};a.forEach(function(m){if(m&&m.id&&name(m)&&!used[id(m)]){used[id(m)]=1;out.push(m)}});return out;
}
function image(x,m,size,portrait){
 var src=portrait?m.poster_path||m.backdrop_path:m.backdrop_path||m.poster_path;
 if(!src)return;
 if(!/^https?:\/\//i.test(src))src=safe(function(){return L.Api.img(src,size)},'');
 if(/^https?:\/\//i.test(src))x.style.backgroundImage='url("'+src.replace(/["\\\r\n]/g,'')+'")';
}
function bar(x,n){if(n>0){var b=el(x,'bar');var i=d.createElement('i');i.style.width=Math.min(n,100)+'%';b.appendChild(i)}}
function list(x){return Array.isArray(x)?x:[]}
function readData(a){
 var host=safe(function(){return a.activity.render()},null);
 host=host&&(host[0]||host);
 var resume=[],all=[],hot=[],shows=[],by={},records={},prog={};
 var hist=list(safe(function(){return L.Favorite.get('history')},[]));
 if(!hist.length)hist=list(safe(function(){return L.Storage.get('favorite',{}).history},[]));
 list(safe(function(){return JSON.parse(w.localStorage.getItem('lg_resume_v2'))},[])).forEach(function(r){if(r&&r.k&&r.time>0)records[r.k]=r});
 function item(n){return n.card_data||n.cardData||safe(function(){return $(n).data('card')||$(n).data('item')||$(n).data('data')},null)}
 if(host&&host.querySelectorAll){
 Array.prototype.forEach.call(host.querySelectorAll('.items-line,.line'),function(line){
 var head=line.querySelector('.items-line__title,.line__title'),title=head?head.textContent:'';
 var dest=/продолжить просмотр|продовжити перегляд|continue watching/i.test(title)?resume:/популяр|тренд|popular|trending/i.test(title)?hot:null;
 Array.prototype.forEach.call(line.querySelectorAll('.card'),function(n){
 var m=item(n);
 if(m&&m.id&&name(m)){all.push(m);if(dest)dest.push(m);if(tv(m))shows.push(m)}
 });
 });
 }
 if(!all.length&&host&&host.querySelectorAll)Array.prototype.forEach.call(host.querySelectorAll('.card'),function(n){
 var m=item(n);if(m&&m.id&&name(m)){all.push(m);if(tv(m))shows.push(m)}
 });
 var pool=unique(hist.concat(all));
 pool.forEach(function(m){by[id(m)]=m});
 function progress(m){
 var k=id(m),r=records[k],t=r||(!tv(m)&&m.original_title?safe(function(){return L.Timeline.view(L.Utils.hash(m.original_title))},{}):{});
 var n=t.duration>0?t.time*100/t.duration:Number(t.percent)||0;
 return prog[k]={n:n,left:t.duration>t.time?Math.ceil((t.duration-t.time)/60):0,pc:!!r};
 }
 function pending(m){var p=prog[id(m)]||progress(m);return p.n<95&&(p.pc||p.n>0)}
 var pc=Object.keys(records).map(function(k){return by[k]}).filter(function(m){return m&&pending(m)});
 var watch=unique(resume.concat(pc,hist.filter(function(m){return m&&m.id&&pending(m)}))).filter(function(m){return (prog[id(m)]||progress(m)).n<95});
 hot=unique(hot.concat(all));shows=unique(shows);
 return {watch:watch,hot:hot,shows:shows,prog:prog};
}
function summarize(m){
 var year=(m.release_date||m.first_air_date||'').slice(0,4);
 var genres=list(m.genres).map(function(g){return g.name||''}).filter(Boolean).slice(0,2);
 return [tv(m)?'Сериал':'Фильм'].concat(genres,[year,m.vote_average>0?'★ '+Number(m.vote_average).toFixed(1):'']).filter(Boolean).join(' · ');
}
function close(){
 if(root&&root.parentNode)root.parentNode.removeChild(root);
 root=null;screen=null;
}
var request=null;
function openCard(m,play){
 request=play?{key:id(m),until:Date.now()+15000}:null;
 close();
 L.Activity.push({url:'',component:'full',id:m.id,method:tv(m)?'tv':'movie',card:m,source:m.source||L.Storage.get('source','tmdb')});
}
function onFull(e){
 if(!request||!e||!e.data||!e.data.movie||(e.type!=='complite'&&e.type!=='complete'))return;
 var req=request;request=null;
 if(id(e.data.movie)!==req.key)return;
 w.setTimeout(function(){
 if(Date.now()>req.until||active().component!=='full'||String(active().id)!==String(e.data.movie.id))return;
 var scope=$(e.object.activity.render());
 var b=scope.find('.full-start__button,.full-start-new__button,.view--play').filter(function(){return /^(смотреть|продолжить просмотр|watch|play|дивитися)$/i.test($.trim($(this).text()))&&this.offsetWidth>0}).first();
 if(b.length)b.trigger('hover:enter');
 },350);
}
function getMenu(){
 var out=[],seen={};
 Array.prototype.forEach.call(d.querySelectorAll('.menu .menu__item'),function(n){
 var t=n.querySelector('.menu__text'),s=(t||n).textContent.trim();
 if(!s||seen[s]||n.classList.contains('hide')||w.getComputedStyle(n).display==='none')return;
 seen[s]=1;out.push({name:s,node:n});
 });
 return out;
}
function build(a,model){
 var watch=model.watch,hot=model.hot,hero=unique(watch.slice(0,1).concat(hot)).slice(0,5);
 if(!hero.length){failure('нет карточек для главной');return}
 var rows=[],h=0,r=-1,c=0,index=-1,mask,menu,entries=[],buttons=[],last;
 function add(title,items,top){
 if(items.length)rows.push({title:title,items:items,top:top,tiles:[]});
 }
 add('Продолжить просмотр',watch.slice(1,21),false);
 add(model.shows.length>=10?'Топ-10 сериалов':'Сериалы',model.shows.slice(0,10),true);
 add('Популярное сегодня',hot.filter(function(m){return id(m)!==id(hero[0])}).slice(0,20),false);
 screen=a;root=d.createElement('div');root.id='peach-ui';
 var scene=el(root,'scene'),cover=el(scene,'hero'),copy=el(cover,'copy'),dots=el(cover,'dots'),shelf=el(scene,'shelf'),home=el(root,'home');
 icon(home,'home');label(home,'Главная');home.onclick=showMenu;
 function button(parent,k,txt,j){
 var x=el(parent,'btn');buttons.push(x);icon(x,k);if(txt)label(x,txt);
 x.onclick=function(){r=-1;c=j;paint();enter()};return x;
 }
 function draw(){
 var m=hero[h],p=model.prog[id(m)],resume=h===0&&watch.length;
 cover.style.backgroundImage='';image(cover,m,'original',false);
 copy.textContent='';buttons=[];dots.textContent='';
 var title=el(copy,'logo pu-limit',name(m));if(name(m).length>19){title.style.fontSize='2.65em';title.style.letterSpacing='.03em'}
 el(copy,'meta',summarize(m));el(copy,'desc pu-limit',m.overview||'');
 var line=el(copy,'note');
 if(resume){if(p)bar(line,p.n);label(line,p&&p.left?'Осталось '+p.left+' мин':'Из истории просмотра')}
 else label(line,'Популярное сегодня');
 var acts=el(copy,'actions');
 button(acts,'play',resume?'Продолжить просмотр':'Смотреть',0);
 var fav=safe(function(){return L.Favorite.check(m).book},false);
 button(acts,fav?'check':'plus','',1);button(acts,'info','',2);
 if(hero.length>1)button(acts,'next','',3);
 dots.style.display=hero.length>1?'flex':'none';
 hero.forEach(function(item,j){var dot=d.createElement('i');if(j===h)dot.className='pu-here';dot.onclick=function(){h=j;r=-1;c=0;draw();paint()};dots.appendChild(dot)});
 }
 function loadRow(row,start){
 if(!row)return;
 for(var j=Math.max(0,start-1);j<Math.min(row.items.length,start+8);j++){
 var t=row.tiles[j];if(!t.ready){image(t,row.items[j],'w500',row.top);t.ready=true}
 }
 }
 rows.forEach(function(row,i){
 var section=el(shelf,'row'+(row.top?' pu-top':''));el(section,'heading',row.title);
 row.track=el(section,'track');
 row.items.forEach(function(m,j){
 var t=el(row.track,'tile');row.tiles.push(t);
 if(row.top)el(t,'rank',j+1);
 var caption=el(t,'caption');el(caption,'limit',name(m));
 if(i===0&&watch.length>1){var p=model.prog[id(m)];if(p){if(p.left)el(caption,'sub','▶  '+p.left+' мин до конца');bar(t,p.n)}}
 t.onclick=function(){r=i;c=j;paint();enter()};
 });
 });

 function paint(){
 if(!root)return;
 var target;
 if(index>=0){
 menu.textContent='';
 var user=String(safe(function(){return L.Account.active().name},'Профиль')),now=new Date();
 var head=el(menu,'head');el(head,'avatar',user.charAt(0).toUpperCase());el(head,'user',user);
 var time=d.createElement('time');time.textContent=now.getHours()+':'+('0'+now.getMinutes()).slice(-2);head.appendChild(time);
 var first=Math.max(0,Math.min(index-4,entries.length-9));
 entries.slice(first,first+9).forEach(function(item,j){
 var x=el(menu,'link'),s=d.createElement('span'),b=d.createElement('b');
 var k=item.name.toLowerCase(),key=/главн|home/.test(k)?'home':/поиск|search/.test(k)?'search':/сериал/.test(k)?'tv':/фильм/.test(k)?'movie':/избран|заклад/.test(k)?'heart':/истори/.test(k)?'history':/настрой/.test(k)?'settings':'list';
 icon(s,key);x.appendChild(s);b.textContent=item.name;x.appendChild(b);
 if(index===first+j)target=x;
 x.onclick=function(){index=first+j;enter()};
 });
 }else{
 var offset=0;
 if(r>=0){
 offset=59.5;
 if(r>0){offset=84;for(var i=0;i<r;i++)offset+=(rows[i].top?26.4:19.1)*16/9}
 var row=rows[r],start=Math.max(0,c-(row.top?5:4));
 row.track.style.transform='translateX(-'+start*(row.top?15.58:18.53)+'vw)';
 loadRow(row,start);loadRow(rows[r+1],0);target=row.tiles[c];
 }else{loadRow(rows[0],0);target=buttons[c]}
 root.classList.toggle('pu-down',r>=0);home.style.display=r<0?'flex':'none';
 scene.style.transform='translateY(-'+offset+'vh)';
 }
 if(last)last.classList.remove('pu-on');
 if(target)target.classList.add('pu-on');last=target;
 }
 function hideMenu(){if(mask)mask.parentNode.removeChild(mask);mask=null;index=-1;paint()}
 function nativeMenu(){close();C.toggle('menu')}
 function showMenu(){
 if(index>=0)return;
 entries=getMenu();if(!entries.length)return nativeMenu();
 index=0;entries.forEach(function(e,i){if(/^(главная|home|головна)$/i.test(e.name))index=i});
 mask=el(root,'mask');mask.onclick=function(e){if(e.target===mask)hideMenu()};
 menu=el(mask,'menu');paint()
 }
 function slide(){h=(h+1)%hero.length;draw();paint()}
 function enter(){
 if(index>=0){
 var item=entries[index];hideMenu();
 if(/^(главная|home|головна)$/i.test(item.name)){r=-1;c=h=0;draw();paint();return}
 var node=item.node;nativeMenu();$(node).trigger('hover:enter');return;
 }
 if(r>=0)return openCard(rows[r].items[c],r===0&&watch.length>1);
 var m=hero[h];
 if(c===3)return slide();
 if(c===1){try{L.Favorite.toggle('book',m);draw();paint()}catch(e){note('Избранное доступно в карточке')}return}
 openCard(m,c===0);
 }
 function move(x,y){
 if(index>=0){if(x)hideMenu();else{index=(index+y+entries.length)%entries.length;paint()}return}
 if((x<0&&!c)||(y<0&&r<0))return showMenu();
 if(y&&r+y<rows.length){r+=y;c=0}
 if(x>0&&r<0&&c===3)return slide();
 c=Math.max(0,Math.min(c+x,(r<0?buttons.length:rows[r].items.length)-1));paint()
 }
 function back(){if(index>=0)hideMenu();else if(r>=0){r=-1;c=0;paint()}else{paused=true;close();C.toggle('content')}}
 draw();paint();d.body.appendChild(root);
 var proxy=el(root,'remote selector');proxy.style.cssText='position:absolute;width:1px;height:1px;left:0;top:0;opacity:0;pointer-events:none';
 var entered=0;
 function ok(){if(root&&Date.now()-entered>180){entered=Date.now();enter()}}
 $(proxy).on('hover:enter',ok);
 C.add('peach_ui',{toggle:function(){if(!root)return;paint();if(C.collectionSet&&C.collectionFocus){C.collectionSet($(root));C.collectionFocus($(proxy),$(root))}},left:function(){move(-1,0)},right:function(){move(1,0)},up:function(){move(0,-1)},down:function(){move(0,1)},enter:ok,back:back,gone:function(){close()}});
 C.toggle('peach_ui');
}
var timer=0,tries=0,reported=false;
function failure(message,error){
 if(w.console)w.console.warn('Peach UI',message,error||'');
 if(!reported){reported=true;note('Peach UI '+api.version+' — '+message)}
}
function failed(e){
 close();if(enabled()==='peach_ui')C.toggle('content');
 failure('не удалось открыть главную',e)
}
function homeController(mode){
 return mode==='content'||mode==='main'||mode==='items_line';
}
function refresh(){
 var a=active();
 if(a.component!=='main'){paused=false;close();return}
 if(root||paused||!api.enabled)return;
 var mode=enabled();
 if(mode&&!homeController(mode)&&mode!=='peach_ui'){
 if(tries++<10)timer=w.setTimeout(refresh,400);
 else if(w.console)w.console.warn('Peach UI '+api.version+' — ожидание главной',mode);
 return
 }
 try{
 var model=readData(a);
 if(!model.hot.length&&tries++<6){timer=w.setTimeout(refresh,400);return}
 if(!model.hot.length&&!model.watch.length&&L.Api&&typeof L.Api.list==='function'){
 var done=false;
 function fallback(data){
 if(done||root||paused||!api.enabled||active().component!=='main'||active().activity!==a.activity)return;
 var current=enabled();if(current&&!homeController(current))return;
 done=true;model.hot=unique(list(data&&data.results));
 model.shows=model.hot.filter(tv);
 try{build(a,model)}catch(e){failed(e)}
 }
 w.setTimeout(function(){fallback(null)},3500);
 L.Api.list({url:'trending/all/week',page:1,source:'tmdb'},fallback,function(){fallback(null)});return;
 }
 build(a,model);
 }catch(e){failed(e)}
}
function schedule(){
 w.clearTimeout(timer);tries=0;
 if(active().component!=='main'){paused=false;close()}
 timer=w.setTimeout(refresh,260)
}
function init(){
 if(style)return;
 C=L.Controller;if(!C||!C.add||!C.toggle||!L.Activity)return;
 style=d.createElement('style');style.textContent="#peach-ui{position:fixed;inset:0;top:0;left:0;width:100vw;height:100vh;overflow:hidden;background:#41413f;color:white;z-index:90;font:500 1vw/1.26 -apple-system,BlinkMacSystemFont,Arial,sans-serif}\n#peach-ui *{box-sizing:border-box}\n#peach-ui .pu-scene{position:absolute;width:100%;top:0;transition:transform .32s ease-out}\n#peach-ui .pu-hero{position:relative;height:100vh;background:#20313b center/cover no-repeat}\n#peach-ui .pu-hero:before{content:\"\";position:absolute;inset:0;top:0;left:0;width:100%;height:100%;background:linear-gradient(0deg,#101117a8,transparent 58%),linear-gradient(60deg,rgba(6,9,13,.83),transparent 72%)}\n#peach-ui .pu-copy{position:absolute;left:3.85vw;bottom:25.5vh;width:51vw;text-shadow:0 2px 6px #0007}\n#peach-ui .pu-logo{font-size:3.5em;text-transform:uppercase;letter-spacing:.13em;font-weight:650;line-height:1.13;margin-bottom:.38em}\n#peach-ui .pu-meta,#peach-ui .pu-note,#peach-ui .pu-desc{font-size:1.24em;line-height:1.34;font-weight:600}\n#peach-ui .pu-desc{width:34vw;color:#eee;font-weight:400;margin:.72em 0;max-height:2.68em}\n#peach-ui .pu-limit{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n#peach-ui .pu-actions,#peach-ui .pu-track,#peach-ui .pu-btn,#peach-ui .pu-home,#peach-ui .pu-link,#peach-ui .pu-head{display:flex;align-items:center}\n#peach-ui .pu-actions{margin-top:1.8em}\n#peach-ui .pu-btn,#peach-ui .pu-home,#peach-ui .pu-link{cursor:pointer;background:rgba(9,10,13,.68);color:white;border-radius:4em;font-size:1.38em;font-weight:650;justify-content:center;min-width:2.58em;height:2.58em;margin-right:.78em;text-shadow:none}\n#peach-ui .pu-btn:first-child{padding:0 1.15em}\n#peach-ui svg{width:1.15em;height:1.15em;flex:none}\n#peach-ui .pu-btn:first-child svg,#peach-ui .pu-home svg{margin-right:.48em}\n#peach-ui .pu-home{position:absolute;top:5.2vh;left:3.6vw;background:rgba(30,31,34,.59);font-size:1.32em;height:2.25em;padding:0 1em 0 .76em}\n#peach-ui .pu-dots{position:absolute;top:79.4vh;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.4);border-radius:1em;padding:.35em .52em;display:flex}\n#peach-ui .pu-dots i{width:.5em;height:.5em;margin:0 .31em;border-radius:1em;background:#ffffff69}\n#peach-ui .pu-dots .pu-here{width:1.46em;background:white}\n#peach-ui .pu-shelf{position:absolute;top:81.45vh;left:0;width:100%;padding:0 3.85vw 100vh;transition:transform .32s ease-out}\n#peach-ui.pu-down .pu-shelf{background:#41413f;transform:translateY(6.1vh);padding-top:4.7vh}\n#peach-ui .pu-row{height:19.1vw}\n#peach-ui .pu-top{height:26.4vw}\n#peach-ui .pu-heading{font-size:1.65em;font-weight:bold;margin-bottom:.8em}\n#peach-ui .pu-track{transition:transform .2s ease-out}\n#peach-ui .pu-tile{background:#292c30 center/cover no-repeat;position:relative;flex:none;cursor:pointer;width:16.55vw;height:11.86vw;margin-right:1.98vw;overflow:hidden;border-radius:1.04em}\n#peach-ui .pu-top .pu-tile{width:13.6vw;height:19.2vw}\n#peach-ui .pu-caption{position:absolute;bottom:0;width:100%;padding:4em .8em .9em;background:linear-gradient(transparent,rgba(0,0,0,.91));font-weight:bold;font-size:1.13em}\n#peach-ui .pu-sub{font-size:.87em;margin-top:.32em;font-weight:500}\n#peach-ui .pu-rank{position:absolute;left:.2em;top:.03em;font-size:3.98em;font-weight:800;text-shadow:0 2px 8px #0009}\n#peach-ui .pu-bar{display:inline-block;width:6em;vertical-align:middle;background:rgba(255,255,255,.32);height:.22em;border-radius:.24em;overflow:hidden;margin-right:.65em}\n#peach-ui .pu-bar i{display:block;height:100%;background:white}\n#peach-ui .pu-tile .pu-bar{position:absolute;bottom:.36em;left:5%;width:90%}\n#peach-ui .pu-mask{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,.19)}\n#peach-ui .pu-menu{position:absolute;left:1.66em;top:3vh;width:19.5em;background:rgba(50,49,47,.97);border-radius:2.35em;padding:.72em;box-shadow:0 .45em 1.75em #0005}\n#peach-ui .pu-head{margin:.65em .55em 1.62em;font-size:1.15em}\n#peach-ui .pu-avatar,#peach-ui .pu-link span{width:1.9em;height:1.9em;margin-right:.58em;border-radius:50%;background:#ffffff26;display:flex;align-items:center;justify-content:center;flex:none}\n#peach-ui .pu-avatar{background:#78a3cc}\n#peach-ui .pu-head time{margin-left:auto;color:#ddd}\n#peach-ui .pu-link{background:none;font-size:1.22em;height:2.94em;justify-content:flex-start;padding:0 .55em;margin:0}\n#peach-ui .pu-link b,#peach-ui .pu-user{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:11em}\n#peach-ui .pu-user{max-width:8em}\n#peach-ui .pu-on{color:#14151a;background:white}\n#peach-ui .pu-on span{background:#0001}\n#peach-ui .pu-tile.pu-on{color:white;background-color:#292c30;transform:scale(1.075);box-shadow:0 0 0 .15em white;z-index:2}\n@media(prefers-reduced-motion:reduce){#peach-ui .pu-scene,#peach-ui .pu-shelf,#peach-ui .pu-track{transition:none}}";d.head.appendChild(style);
 api.enabled=true;
 api.disable=function(){api.enabled=false;close();if(enabled()==='peach_ui')C.toggle('content')};
 api.enable=function(){paused=false;api.enabled=true;schedule()};
 L.Listener.follow('activity',function(e){
 if(!e)return;
 if(e.type==='start'&&e.component==='main')paused=false;
 if(e.type==='start'||e.type==='active'||e.type==='complite'||e.type==='complete'||e.type==='end'||e.type==='destroy')schedule()
 });
 // On TV, Lampa switches from content to items_line inside the content toggle.
 if(C.listener&&C.listener.follow)C.listener.follow('toggle',function(e){
 if(e&&homeController(e.name)&&api.enabled&&!paused&&!root&&active().component==='main')schedule()
 });
 L.Listener.follow('full',onFull);
 if(L.Listener.on)L.Listener.on('state:changed',function(e){
 if(e&&e.reason==='profile'){api.disable();paused=false;api.enable()}
 });
 schedule();
 safe(function(){L.Noty.show('Peach UI '+api.version+' запущен',{time:5000})});
}
function boot(){
 L=w.Lampa;$=w.jQuery||w.$;
 if(!L||!L.Listener||!$){if(attempts++<60)w.setTimeout(boot,250);return}
 if(w.appready||safe(function(){return L.Activity.active().component},''))init();
 if(!style){
 w.Lampa.Listener.follow('app',function(e){if(e.type==='ready')init()});
 var checks=0;
 function check(){
 if(style)return;
 if(w.appready||safe(function(){return L.Activity.active().component},''))init();
 if(!style&&++checks<30)w.setTimeout(check,500)
 }
 w.setTimeout(check,500)
 }
}
var attempts=0;boot();
})(window,document);
