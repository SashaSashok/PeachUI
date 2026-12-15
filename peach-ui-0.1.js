// Peach UI 0.1.5 — Lampa TV. No external dependencies.
(function(w,d){
'use strict';
if(w.PeachUI)return;
var api=w.PeachUI={version:'0.1.5'}, L,$,C,root,screen,style,paused=false;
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
var logoCache={},nativeImages={};
function candidates(values,size){
 var result=[];
 function add(url){
 if(typeof url==='string'&&/^(https?:\/\/|\/\/|blob:|data:image\/)/i.test(url)&&result.indexOf(url)<0)result.push(url);
 }
 values.forEach(function(value){
 var path=value&&value.file_path||value;
 if(!path||typeof path!=='string')return;
 if(/^(https?:|\/\/|blob:|data:)/i.test(path)){add(path);return}
 path=path.replace(/^\/+/, '');
 if(!path)return;
 add(safe(function(){return L.Api.img(path,size)}));
 add(safe(function(){return L.TMDB.image('t/p/'+size+'/'+path)}));
 });
 return result;
}
function artwork(m,portrait,size){
 var posters=[m.poster,m.img,m.poster_path,nativeImages[id(m)]];
 var backs=[m.background_image,m.backdrop,m.backdrop_path];
 return candidates(portrait?posters.concat(backs):backs.concat(posters),size);
}
function loadImage(x,urls,done,fail){
 var img=d.createElement('img'),owner=root;
 x.puImage=img;
 function next(){
 if(x.puImage!==img||root!==owner)return;
 if(urls.length)img.src=urls.shift();
 else if(fail)fail();
 }
 img.onerror=next;
 img.onload=function(){if(x.puImage===img&&root===owner)done(img)};
 next();
}
function image(x,m,size,portrait){
 loadImage(x,artwork(m,portrait,size),function(img){
 x.style.backgroundImage='url("'+img.src.replace(/["\\\r\n]/g,'')+'")';
 });
}
function logos(data){
 var a=list(data&&data.logos).slice();
 function rank(x){return x.iso_639_1==='ru'?0:x.iso_639_1==='en'?1:2}
 return a.filter(Boolean).sort(function(a,b){return rank(a)-rank(b)}).slice(0,3);
}
function titleArt(x,m){
 var k=id(m),owner=root;
 function render(items,fail){
 loadImage(x,candidates(items,'w500'),function(img){
 logoCache[k]=img.src;
 img.alt=name(m);img.style.cssText='display:block;max-width:36vw;max-height:17vh;width:auto;height:auto';
 x.textContent='';x.style.display='block';x.appendChild(img);
 },fail)
 }
 render([logoCache[k],m.logo_path,m.logo].concat(logos(m.images||m)),function(){
 var source=L.Api&&L.Api.sources&&L.Api.sources.tmdb;
 var mid=m.tmdb_id||((!m.source||m.source==='tmdb')&&m.id);
 if(!source||!source.get||!mid||!/^\d+$/.test(mid))return;
 safe(function(){source.get((tv(m)?'tv':'movie')+'/'+mid+'/images?include_image_language=ru,en,null',{},function(data){
 if(root===owner&&owner.contains(x))render(logos(data))
 },function(){},true)});
 });
}
function bar(x,n){if(n>0){var b=el(x,'bar');var i=d.createElement('i');i.style.width=Math.min(n,100)+'%';b.appendChild(i)}}
function list(x){return Array.isArray(x)?x:[]}
function recordFor(m,records){
 var k=id(m);
 return records[k]||(!m.source?records['tmdb'+k]:m.source==='tmdb'?records[k.slice(4)]:null);
}
function readData(a){
 var host=safe(function(){return a.activity.render()},null);
 host=host&&(host[0]||host);
 var resume=[],all=[],hot=[],shows=[],by={},records={},prog={};
 var hist=list(safe(function(){return L.Favorite.get('history')},[]));
 if(!hist.length)hist=list(safe(function(){return L.Storage.get('favorite',{}).history},[]));
 list(safe(function(){return JSON.parse(w.localStorage.getItem('lg_resume_v2'))},[])).forEach(function(r){if(r&&r.k&&r.time>0)records[r.k]=r});
 nativeImages={};
 function item(n){var m=n.card_data||n.cardData||safe(function(){return $(n).data('card')||$(n).data('item')||$(n).data('data')},null);
 var img=m&&n.querySelector&&n.querySelector('.card__img');
 if(img&&img.complete&&img.naturalWidth>32&&!/img_(load|broken)/.test(img.src))nativeImages[id(m)]=img.currentSrc||img.src;
 return m}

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
 pool.forEach(function(m){by[id(m)]=m;if(m.source==='tmdb')by[id(m).slice(4)]=m;else if(!m.source)by['tmdb'+id(m)]=m});
 function progress(m){
 var k=id(m),r=recordFor(m,records),t=r||(!tv(m)&&m.original_title?safe(function(){return L.Timeline.view(L.Utils.hash(m.original_title))},{}):{});
 var n=t.duration>0?t.time*100/t.duration:Number(t.percent)||0;
 return prog[k]={n:n,left:t.duration>t.time?Math.ceil((t.duration-t.time)/60):0,pc:!!r};
 }
 function pending(m){var p=prog[id(m)]||progress(m);return p.n<95&&(p.pc||p.n>0)}
 var pc=Object.keys(records).map(function(k){return by[k]}).filter(function(m){return m&&pending(m)});
 var watch=unique(pc.concat(resume,hist.filter(function(m){return m&&m.id&&pending(m)}))).filter(function(m){return (prog[id(m)]||progress(m)).n<95});
 hot=unique(hot.concat(all));shows=unique(shows);
 return {watch:watch,hot:hot,shows:shows,prog:prog};
}
function summarize(m){
 var year=(m.release_date||m.first_air_date||'').slice(0,4);
 var genres=list(m.genres).map(function(g){return g.name||''}).filter(Boolean).slice(0,2);
 return [tv(m)?'Сериал':'Фильм'].concat(genres,[year,m.vote_average>0?'★ '+Number(m.vote_average).toFixed(1):'']).filter(Boolean).join(' · ');
}
function close(){
 revealHome();
 if(root&&root.parentNode)root.parentNode.removeChild(root);
 root=null;screen=null;
}
var request=null;
var resumeMovie,screenSource;
function openCard(m,play,continuing){
 if(play&&resumeMovie){
 try{if(resumeMovie(m))return}
 catch(err){continuing=true;if(w.console)w.console.warn('Peach UI: resume failed')}
 }
 if(continuing){note('Выберите источник или серию для продолжения');play=false}
 request=play?{key:id(m),until:Date.now()+15000}:null;
 close();
 L.Activity.push({url:m.url||'',component:'full',id:m.id,method:tv(m)?'tv':'movie',card:m,source:m.source||screenSource||'tmdb'});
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
 screen=a;screenSource=a.source;root=d.createElement('div');root.id='peach-ui';
 var scene=el(root,'scene'),cover=el(scene,'hero'),copy=el(cover,'copy'),dots=el(cover,'dots'),shelf=el(scene,'shelf'),home=el(root,'home');
 icon(home,'home');label(home,'Главная');home.onclick=showMenu;
 function button(parent,k,txt,j){
 var x=el(parent,'btn');buttons.push(x);icon(x,k);if(txt)label(x,txt);
 x.onclick=function(){r=-1;c=j;paint();enter()};return x;
 }
 function draw(){
 var m=hero[h],p=model.prog[id(m)],resume=h===0&&watch.length;
 cover.style.backgroundImage='';image(cover,m,'w1280',false);
 copy.textContent='';buttons=[];dots.textContent='';
 var title=el(copy,'logo pu-limit',name(m));titleArt(title,m);if(name(m).length>19){title.style.fontSize='2.65em';title.style.letterSpacing='.03em'}
 el(copy,'meta',summarize(m));el(copy,'desc pu-limit',m.overview||'');
 var line=el(copy,'note');
 if(resume){if(p)bar(line,p.n);if(p&&p.left)label(line,'Осталось '+p.left+' мин');else if(!p||!p.n)line.style.display='none'}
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
 var t=row.tiles[j];if(!t.ready){image(t,row.items[j],row.top?'w342':'w780',row.top);t.ready=true}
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
 if(r>=0)return openCard(rows[r].items[c],r===0&&watch.length>1,r===0&&watch.length>1);
 var m=hero[h];
 if(c===3)return slide();
 if(c===1){try{L.Favorite.toggle('book',m);draw();paint()}catch(e){note('Избранное доступно в карточке')}return}
 openCard(m,c===0,c===0&&h===0&&watch.length);
 }
 function move(x,y){
 if(index>=0){if(x)hideMenu();else{index=(index+y+entries.length)%entries.length;paint()}return}
 if((x<0&&!c)||(y<0&&r<0))return showMenu();
 if(y&&r+y<rows.length){r+=y;c=0}
 if(x>0&&r<0&&c===3)return slide();
 c=Math.max(0,Math.min(c+x,(r<0?buttons.length:rows[r].items.length)-1));paint()
 }
 function back(){if(index>=0)hideMenu();else if(r>=0){r=-1;c=0;paint()}else{paused=true;close();C.toggle('content')}}
 draw();paint();d.body.appendChild(root);revealHome();
 var proxy=el(root,'remote selector');proxy.style.cssText='position:absolute;width:1px;height:1px;left:0;top:0;opacity:0;pointer-events:none';
 var entered=0;
 function ok(){if(root&&Date.now()-entered>180){entered=Date.now();enter()}}
 $(proxy).on('hover:enter',ok);
 C.add('peach_ui',{toggle:function(){if(!root)return;paint();if(C.collectionSet&&C.collectionFocus){C.collectionSet($(root));C.collectionFocus($(proxy),$(root))}},left:function(){move(-1,0)},right:function(){move(1,0)},up:function(){move(0,-1)},down:function(){move(0,1)},enter:ok,back:back,gone:function(){close()}});
 C.toggle('peach_ui');
}
var timer=0,tries=0,reported=false;
function failure(message,error){
 revealHome();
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
 if(!model.hot.length&&tries++<(model.watch.length?2:6)){timer=w.setTimeout(refresh,400);return}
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
// Hide only the native home slide. Never block menus, dialogs or other pages.
var waitingSlide,waitTimer;
function revealHome(){
 w.clearTimeout(waitTimer);
 if(waitingSlide)waitingSlide.classList.remove('pu-wait');
 waitingSlide=null;
}
function prepareHome(a){
 if(!a||a.component!=='main'||paused||!api.enabled||root)return;
 var slide=safe(function(){return a.activity.render(true)});
 slide=slide&&(slide[0]||slide);
 if(!slide||!slide.classList||slide===waitingSlide)return;
 revealHome();waitingSlide=slide;slide.classList.add('pu-wait');
 waitTimer=w.setTimeout(revealHome,7000);
}
function schedule(){
 w.clearTimeout(timer);tries=0;
 if(active().component!=='main'){paused=false;close()}
 timer=w.setTimeout(refresh,32)
}
// Adapted from SashaSashok/lampa-continue-widget pc-0.15.js (4952c08).
// Share saved positions with Pop Corn. Home playback does not require a full activity.
function installResume(){
        if(!L.Player||!$.event||!$.event.special||!d.addEventListener)return;
        var external=!!w.lgTorrentResume,version='0.15';
        var storage = 'lg_resume_v2', card, session, pending, bypass, manualUntil = 0;
        function key(m){return m&&m.id?id(m):''}
        function records() {
            try { return list(JSON.parse(w.localStorage.getItem(storage))).filter(function(r){return r&&r.k}); }
            catch (e) { return []; }
        }
        function find(k) {
            var a = records();
            for (var i = 0; i < a.length; i++) if (a[i].k === k) return a[i];
        }
        function save(r) {
            try {
                var a = records().filter(function (x) { return x.k !== r.k; });
                if (r.time > 0) a.unshift(r);
                w.localStorage.setItem(storage, JSON.stringify(a.slice(0, 100)));
            } catch (e) {}
        }
        function stream(url) {
            var m = /^https?:\/\/[^?#]+?\/stream\/([^?#]*)\?([^#]+)/i.exec(url || '');
            if (!m) return;
            var h = /(?:^|&)link=([a-f0-9]{40})(?:&|$)/i.exec(m[2]);
            var i = /(?:^|&)index=(\d+)(?:&|$)/.exec(m[2]);
            if (h && i) return {hash:h[1].toLowerCase(),index:+i[1],file:basename(m[1])};
        }
        // Keep only public tracker endpoints, never account URLs or query strings.
        var magnets = {};
        var sources = {}, lastSource, chosen, busy;
        function note(msg) {
            if (L.Noty && L.Noty.show) L.Noty.show('Peach UI ' + api.version + ' · ' + msg);
        }
        function clean(str) {
            return String(str || '').replace(/\s+/g,' ').trim().toLowerCase();
        }
        function basename(path) {
            try { path = decodeURIComponent(path); } catch (ignore) {}
            return clean(path.split('/').pop());
        }
        function remember(o) {
            var obj = o && (o.object || o);
            var uri = obj && (obj.MagnetUri || obj.Link || obj.link);
            if (typeof uri !== 'string' || !/^(magnet:\?|https?:\/\/)/i.test(uri)) return;
            var match = /[?&]xt=urn:btih:([a-f0-9]{40})(?:&|$)/i.exec(uri);
            lastSource = {uri:uri,at:Date.now(),server:serverSettings()};
            if (match) {
                var hash = match[1].toLowerCase();
                sources[hash] = lastSource;
                magnets[hash] = publicTrackers(uri);
            }
            return lastSource;
        }
        // Keep original torrent links only in memory. Associate links with confirmed hashes.
        function hook(api,name,wrap) {
            if (!api || typeof api[name] !== 'function') return;
            var old = api[name];
            try { api[name] = wrap(old); } catch (ignore) {}
        }
        if(!external)hook(L.Torrent,'start',function (old) {
            return function (o) {
                if (!busy) { release(flow); chosen = null; pending = null; remember(o); }
                return old.apply(this,arguments);
            };
        });
        if(!external)hook(L.Torserver,'hash',function (old) {
            return function (o,done) {
                var source = remember(o);
                if (source && typeof done === 'function') {
                    arguments[1] = function (data) {
                        var hash = String(data && data.hash || data || '').toLowerCase();
                        if (/^[a-f0-9]{40}$/.test(hash)) {
                            sources[hash] = source;
                            magnets[hash] = publicTrackers(source.uri);
                        }
                        return done.apply(this,arguments);
                    };
                }
                return old.apply(this,arguments);
            };
        });
        hook(L.Torserver,'files',function (old) {
            return function (hash,done) {
                var job = busy;
                if (job && job.hash === String(hash).toLowerCase() && typeof done === 'function') {
                    arguments[1] = function (data) {
                        if (job===busy && flow) stats(flow,data);
                        var files = data && (data.file_stats || data);
                        if (busy === job && Array.isArray(files)) files.forEach(function (f) {
                            if (f && +f.id === job.index && typeof f.path === 'string') job.file = basename(f.path);
                        });
                        return done.apply(this,arguments);
                    };
                }
                return old.apply(this,arguments);
            };
        });
        function rowName(el) {
            var title = el.querySelector('[class*="__title"],[class*="__name"]');
            return clean((title || el).textContent);
        }
        var rows = '.modal .selector, .selectbox .selector, .torrent-serial.selector, .torrent-file.selector, .pc-episode';
        // Bind template data to its actual row without changing playlist order.
        if(!external)hook(L.Template,'get',function (old) {
            return function (name,data) {
                var result = old.apply(this,arguments);
                if (/^torrent_file(_serial)?$/.test(name) && result && typeof result !== 'string') {
                    var node = result.nodeType ? result : result[0];
                    if (node && node.nodeType === 1) {
                        var obj = data || {}, f = obj.file || obj;
                        node.pcStream = stream(obj.url || f.url || '');
                        if (typeof f.path === 'string') node.pcPath = basename(f.path);
                        if (f.path && /^\d+$/.test(f.id)) node.pcIndex = +f.id;
                        $(node).addClass('pc-episode');
                    }
                }
                return result;
            };
        });
        function stem(str) {
            return clean(str).replace(/\.(mkv|avi|mp4|mov|ts|m4v|webm)$/i,'').replace(/[._\s]+/g,' ');
        }
        function episode(str) {
            var m = /(?:^|[^a-z0-9])s0*(\d+)[ ._-]*e0*(\d+)(?!\d)/i.exec(str);
            return m ? +m[1] + ':' + +m[2] : '';
        }
        function snapshot() {
            var list = [], names = [], sig = 0;
            $(rows).each(function () {
                if (!$(this).is(':visible')) return;
                var name = rowName(this);
                if (!name) return;
                list.push(this);
                names.push(name);
            });
            var joined = names.join('|');
            for (var i=0;i<joined.length;i++) sig = (sig*31+joined.charCodeAt(i))|0;
            return {list:list,names:names,sig:list.length+':'+sig};
        }
        function capture(el) {
            if ((!busy && (!lastSource || Date.now()-lastSource.at > 180000)) || !$(el).is(rows)) return;
            var view = snapshot(), pos = view.list.indexOf(el), name = view.names[pos];
            if (!name || name.length >= 300 || /https?:|magnet:|[?&]/i.test(name)) return;
            if (!el.pcStream && !$(el).is('.torrent-serial,.torrent-file,.pc-episode') && view.list.length < 2) return;
            chosen = {name:name,at:Date.now(),pos:pos,sig:view.sig};
            if (busy) { busy = null; release(flow); }
        }
        function publicTrackers(uri) {
            var out = [];
            String(uri || '').split('&').forEach(function (part) {
                if (part.slice(0,3) !== 'tr=' || out.length >= 12) return;
                try {
                    var tr = decodeURIComponent(part.slice(3));
                    if (/^(udp|https?):\/\/[a-z0-9.-]+(:\d+)?(\/announce)?\/?$/i.test(tr))
                        out.push('&tr=' + encodeURIComponent(tr));
                } catch (ignore) {}
            });
            return out.join('');
        }
        function identity(r) {
            return r.hash + ':' + r.index;
        }
        function serverSettings() {
            if (!L.Storage) return '';
            var str = ['torrserver_url','torrserver_url_two','torrserver_use_link'].map(function (k) {
                return L.Storage.get(k,'');
            }).join('|'), h = 0;
            for (var i = 0; i < str.length; i++) h = ((h * 31) + str.charCodeAt(i)) | 0;
            return h;
        }
        function current() {
            var home=L.Activity.active();
            if(home && home.component==='main' && flow && flow.home===home.activity)return flow.target.k;
            var a = L.Activity.active();
            if (!a || !/^(full|torrents)$/.test(a.component)) return '';
            if (a.component === 'full' && card) return card.k;
            var m = a.movie || a.card;
            if (card && (!m || !m.id || m.id === card.movie.id)) return card.k;
            return key(m);
        }
        // Only a one-click resume owns a transition and a return destination.
        var flow;
        function reveal(f) {
            if (!f || !f.layer) return;
            var layer = f.layer;
            f.layer = null;
            if (layer.parentNode) layer.parentNode.removeChild(layer);
        }
        function release(f) {
            if (!f || flow !== f) return;
            reveal(f,false);
            flow = null;
        }
        function backdrop(layer,movie) {
            var images=artwork(movie,false,'w1280');
            if (!images.length) return;
            var pic = d.createElement('img');
            pic.style.cssText='position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .28s';
            pic.onload=function(){pic.style.opacity='0.68';};
            pic.onerror=function(){if(images.length) pic.src=images.shift();};
            layer.appendChild(pic);
            pic.src=images.shift();
        }
        function meter(f) {
            var track=d.createElement('div'), fill=d.createElement('div');
            track.style.cssText='position:absolute;left:3%;right:3%;bottom:5%;height:5px;padding:0;border:0;overflow:hidden;background:rgba(0,0,0,.15);z-index:2';
            fill.style.cssText='height:5px;width:0;padding:0;border:0;background:#fff;transition:width .25s linear';
            var style=d.createElement('style'), waiting=d.createElement('div');
            style.textContent='@keyframes pcWait15{from{transform:translate3d(-100%,0,0)}to{transform:translate3d(400%,0,0)}}@-webkit-keyframes pcWait15{from{-webkit-transform:translate3d(-100%,0,0)}to{-webkit-transform:translate3d(400%,0,0)}}';
            waiting.style.cssText='position:absolute;top:0;left:0;width:25%;height:5px;background:#fff;will-change:transform;-webkit-animation:pcWait15 3.6s cubic-bezier(.2,0,.8,1) infinite;animation:pcWait15 3.6s cubic-bezier(.2,0,.8,1) infinite';
            f.waitingBar=waiting;
            track.appendChild(fill);
            track.appendChild(style);
            track.appendChild(waiting);
            f.layer.appendChild(track);
            f.fill=fill;
        }
        function progress(f,value) {
            if (!f || !f.layer || flow!==f || !isFinite(value)) return;
            if (value<=0 || value>100.01) return;
            f.waitingBar.style.display='none';
            f.percent=Math.min(100,value);
            f.fill.style.width=f.percent+'%';
        }
        function stats(f,data) {
            if (!f || !f.layer || flow!==f || !data) return;
            if (typeof data==='string') { try { data=JSON.parse(data); } catch(ignore){return;} }
            var list=[data,data.torrent_stats,data.stats,data.data,data.torrent,data.TorrentStats];
            for (var i=0;i<list.length;i++) {
                var x=list[i];
                if (!x || (x.hash && String(x.hash).toLowerCase()!==f.target.id.split(':')[0])) continue;
                var total=+(x.preload_size || x.PreloadSize || x.preloadSize);
                var got=x.preloaded_bytes;
                if (got==null) got=x.PreloadedBytes;
                if (got==null) got=x.preloadedBytes;
                if (total>0 && got!=null && isFinite(+got) && +got>=0) {
                    if (+got>0) f.lastStats=Date.now();
                    progress(f,Math.min(100,100*got/total));
                    return;
                }
            }
        }
        var cache=L.Torserver && L.Torserver.cache;
        hook(L.Torserver,'cache',function(old){
            return function(hash,done){
                var f=flow;
                if (f && f.layer && String(hash).toLowerCase()===f.target.id.split(':')[0] && typeof done==='function') {
                    arguments[1]=function(data){
                        stats(f,data);
                        return done.apply(this,arguments);
                    };
                }
                return old.apply(this,arguments);
            };
        });
        function pollCache(f) {
            if (!f.layer || flow!==f || typeof cache!=='function' || f.percent===100) return;
            function later(){if(f.layer && flow===f) w.setTimeout(function(){pollCache(f);},900);}
            if (f.lastStats && Date.now()-f.lastStats<800) return later();
            try {
                cache.call(L.Torserver,f.target.id.split(':')[0],function(data){stats(f,data);later();},later);
            } catch(ignore) {}
        }
        function logo(f,movie){
            var urls=candidates([logoCache[id(movie)],movie.logo_path,movie.logo].concat(logos(movie.images||movie)),'w500');
            var caption=el(f.layer,'loading-title',name(movie));
            caption.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:3vw;color:white;text-align:center;text-shadow:0 2px 6px #000';
            if(!urls.length)return;
            var img=d.createElement('img');
            img.style.cssText='max-width:46vw;max-height:26vh;display:block';
            img.onload=function(){if(f.layer){caption.textContent='';caption.appendChild(img)}};
            img.onerror=function(){if(f.layer&&urls.length)img.src=urls.shift()};
            img.src=urls.shift();
        }
        function begin(target) {
            release(flow);
            var f = flow = {target:target};
            if (d.body && d.createElement) {
                var layer = f.layer = d.createElement('div');
                layer.style.cssText='position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;background:#0c0e12;pointer-events:none;transition:opacity .28s ease-out';
                backdrop(layer,card.movie);
                meter(f);
                d.body.appendChild(layer);
                logo(f,card.movie);
                w.setTimeout(function () { if(flow===f&&!f.started){
                    busy=pending=null;release(f);note('Не удалось начать просмотр. Выберите файл вручную');
                } },30000);
            }
            return f;
        }
        function guard(f,v) {
            if (!f.layer || f.video) return;
            f.video=v;
            w.setTimeout(function () { reveal(f); },15000);
        }
        // Never gate the picture on completion of a seek or a timer.
        function playback(e) {
            var f=flow, v=e.target;
            if (!f || !f.layer || !v || v.tagName!=='VIDEO') return;
            var source=stream(v.currentSrc || v.src);
            if (v!==f.video && (!source || identity(source)!==f.target.id)) return;
            if (e.type==='timeupdate' && (v.paused || v.seeking || !(v.currentTime>0))) return;
            reveal(f);
        }

        d.addEventListener('play',function(e) {
            if (e.target.readyState>=2) playback(e);
        },true);
        d.addEventListener('loadstart',function (e) {
            var v=e.target, f=flow;
            if (!v || v.tagName!=='VIDEO' || !pending || !f || f.target!==pending) return;
            var src=stream(v.currentSrc || v.src);
            if (!src || identity(src)!==pending.id) return;
            guard(f,v);
            if (v.readyState===0) {
                try { v.currentTime=pending.time; } catch (ignore) {}
            }
        },true);
        d.addEventListener('error',function (e) {
            if (flow && flow.video===e.target) { pending=null; release(flow); }
        },true);
        function returning(f) {
            if (!f || !f.started || !f.row || f.closing || flow !== f) return;
            f.closing = true;
            var panel = f.row.closest && f.row.closest('.modal,.selectbox');
            var opacity = panel && panel.style.opacity;
            if (panel) panel.style.opacity = '0';
            function restore() {
                if (panel && panel.style.opacity === '0') panel.style.opacity = opacity;
            }
            w.setTimeout(restore,350);
            // Wait for Lampa to restore its controller before closing the original dialog.
            w.setTimeout(function () {
                if (flow !== f) return restore();
                var c = L.Controller, active = c && c.enabled && c.enabled();
                var same = current() === f.target.k && d.contains(f.row) &&
                    $(f.row).is(':visible') && $(f.row).is('.modal .selector, .selectbox .selector');
                if (!same || !active || !/^(modal|selectbox|select)$/.test(active.name)) {
                    restore();
                    f.closing = false;
                    return;
                }
                release(f);
                if (typeof active.back === 'function') active.back();
                else if (typeof c.back === 'function') c.back();
            },0);
        }
        hook(L.Controller,'toggle',function (old) {
            return function (name) {
                var result = old.apply(this,arguments), f = flow;
                if (f && f.started && /^(modal|selectbox|select)$/.test(name)) returning(f);
                return result;
            };
        });
        if (L.Player.listener && L.Player.listener.follow) {
            L.Player.listener.follow('destroy',function () {
                var f = flow;
                if(external)session=null;
                if (!f) return;
                if (pending===f.target) pending=null;
                if (!f.started) return release(f);
                reveal(f,false);
                returning(f);
                w.setTimeout(function () { if (flow === f && f.exiting) release(f); },1800);
                f.exiting = true;
            });
        }
        if (d.addEventListener) d.addEventListener('keydown',function (e) {
            if (!flow || !flow.layer || [8,27,461,10009].indexOf(e.keyCode)<0) return;
            reveal(flow,false);
            pending=null;
            if (!flow.started) { busy = pending = null; release(flow); }
        },true);
        function track(e) {
            if(external&&!flow&&!pending&&!session)return;
            if (e.type==='playing' || e.type==='timeupdate' || (e.type==='canplay' && e.target.paused===false)) playback(e);
            var v = e.target;
            if (!v || v.tagName !== 'VIDEO') return;
            var r = stream(v.currentSrc || v.src);
            if (!r) return;
            var id = identity(r), k;
            if (!session || session.v !== v || session.id !== id || e.type === 'loadedmetadata') {
                k = pending && pending.id === id ? pending.k : current();
                if (!k && session && session.r.hash === r.hash) k = session.r.k;
                if (!k) return;
                r.k = k;
                var prev = find(k);
                if (busy) busy = null;
                if (pending && pending.id !== id) pending = null;
                if (chosen && Date.now()-chosen.at < 90000) {
                    r.label = chosen.name; r.pos = chosen.pos; r.sig = chosen.sig;
                }
                else if (prev && identity(prev) === id) {
                    r.label = prev.label; r.pos = prev.pos; r.sig = prev.sig;
                }
                chosen = null;
                r.trackers = magnets[r.hash] || (prev && prev.hash === r.hash && prev.trackers) || '';
                r.server = serverSettings();
                session = {v:v,id:id,r:r,last:0};
            }
            r = session.r;
            var f = flow;
            if (f && f.target.id === id && r.k === f.target.k && (f.started || e.type !== 'pause')) {
                f.started = true;
                guard(f,v);
                f.exiting = false;
            } else if (f && e.type === 'loadedmetadata' && !f.started) release(f);
            if (pending && pending.id === id) {
                if (v.readyState < 1 || v.seeking) return;
                if (v.currentTime < pending.time-1 || (!pending.arrived && v.currentTime > pending.time+2)) {
                    if (pending.attempts++ < 4) {
                        try { v.currentTime = pending.time; } catch (err) {}
                        return;
                    }
                    reveal(f,false);
                } else {
                    pending.arrived = true;
                    if (f && f.layer && e.type!=='playing' && e.type!=='pause') return;
                }
                pending = null;
            }

            if (e.type === 'ended') { r.time = 0; save(r); session = null; return; }
            if (v.seeking || !(v.currentTime > 0) || e.type === 'loadedmetadata') return;
            if (e.type === 'timeupdate' && Date.now() - session.last < 4000) return;
            session.last = Date.now();
            if(isFinite(v.duration)&&v.duration>0)r.duration=Math.floor(v.duration);
            r.time = Math.floor(v.currentTime);
            if (r.time) save(r);
        }
        ['loadedmetadata','loadeddata','canplay','playing','timeupdate','seeked','pause','ended'].forEach(function (name) {
            d.addEventListener(name, track, true);
        });
        function normal(el, event) {
            bypass = true;
            try { $(el).trigger(event); } finally { bypass = false; }
        }
        function resume(el,event,r) {
            if (busy) return;
            if (!L.Torrent || typeof L.Torrent.start !== 'function') {
                note('N1 · Нет штатного запуска Torrent.start');
                return normal(el,event);
            }
            var movie = card.movie, title = movie.title || movie.name || '';
            var src = sources[r.hash];
            var original = src && src.server === serverSettings() && src.uri;
            var uri = original || 'magnet:?xt=urn:btih:' + r.hash + publicTrackers(r.trackers);
            var obj = {Title:title,title:title,Link:uri,MagnetUri:/^magnet:/i.test(uri) ? uri : '',InfoHash:r.hash};
            var ticket = busy = {hash:r.hash,index:r.index,file:r.file}, start = Date.now(), previous = $(rows).toArray();
            var target = pending = {id:identity(r),k:r.k,time:r.time,attempts:0};
            var transition = begin(target);
            if(!el)transition.home=L.Activity.active().activity;
            function stop(msg) {
                if (busy !== ticket) return;
                busy = null;
                if (pending === target) pending = null;
                release(transition);
                if (msg) note(msg);
            }
            function inspect() {
                if (busy !== ticket) return;
                if ((el&&!d.contains(el)) || current() !== r.k || serverSettings() !== r.server) return stop();
                var view = snapshot(), count = 0, byId = [], found = [], labels = [], episodes = [], saved = [];
                view.list.forEach(function (node,i) {
                    if (previous.indexOf(node) >= 0) return;
                    count++;
                    var name = view.names[i], file = ticket.file || '';
                    if (node.pcStream) {
                        if (identity(node.pcStream) === identity(r)) byId.push(node);
                        return;
                    }
                    if (typeof node.pcIndex === 'number') {
                        if (node.pcIndex === r.index) byId.push(node);
                        return;
                    }
                    if (file && (node.pcPath === file || stem(basename(name)) === stem(file))) found.push(node);
                    if (r.label && name === r.label) {
                        if (r.sig === view.sig && r.pos === i && view.list.length > 1) saved.push(node);
                        if (node.pcPath || $(node).is('.torrent-serial,.torrent-file,.pc-episode') || episode(name)) labels.push(node);
                    }
                    if (episode(file) && episode(file) === episode(name)) episodes.push(node);
                });
                var match = byId.length ? byId : found.length ? found : saved.length ? saved : labels.length ? labels : episodes;
                if (match.length === 1 && ticket.last === match[0]) {
                    busy = null;
                    transition.row = match[0];
                    w.setTimeout(function(){pollCache(transition);},600);
                    $(match[0]).trigger('hover:enter');
                    return;
                }
                ticket.last = match.length === 1 ? match[0] : null;
                var elapsed = Date.now()-start;
                if (count && !ticket.first) ticket.first = Date.now();
                if (count && Date.now()-ticket.first > 2500)
                    return stop('N3 · Выберите серию вручную для запоминания');
                if (elapsed > 18000) return stop('N2 · Нет списка файлов. Проверьте окно TorrServer');
                w.setTimeout(inspect,200);
            }

            try { L.Torrent.start(obj,movie); }
            catch (err) { return stop('N4 · Ошибка запуска раздачи'); }
            w.setTimeout(inspect,200);
            w.setTimeout(function () { if (pending === target) pending = null; },120000);
        }

        resumeMovie=function(movie){
            if(busy)return true;
            var saved={};
            records().forEach(function(r){if(r&&r.k)saved[r.k]=r});
            var r=recordFor(movie,saved);
            if(!valid(r)||!L.Torrent||typeof L.Torrent.start!=='function')return false;
            card={movie:movie,k:r.k};
            resume(null,null,r);
            return true;
        };
        function valid(r){
            return r&&r.server===serverSettings()&&L.Torserver&&/^[a-f0-9]{40}$/.test(r.hash)&&
                typeof r.index==='number'&&r.index>=0&&r.index%1===0&&isFinite(r.time)&&r.time>0;
        }
        if(external)return;
        L.Listener.follow('full', function (e) {
            if (e.type !== 'complite' && e.type !== 'complete') return;
            var m = e.data && e.data.movie;
            if (!key(m)) return;
            card = {movie:m,k:key(m),logos:e.data.images && e.data.images.logos};
            var root = $(e.object.activity.render());
            var buttons = root.find('.full-start__button, .full-start-new__button, .view--torrent, .view--play');
            var exact = buttons.filter(function () { return $.trim($(this).text()).toLowerCase() === 'смотреть'; });
            (exact.length ? exact : buttons.filter('.view--torrent')).each(function () {
                if (!this.lgResumeKey) $(this).on('hover:long.lgResume hover:enter.lgResume', function () {});
                this.lgResumeKey = key(m);
            });
        });
        ['hover:enter','hover:long','click'].forEach(function (name) {
            var hook = $.event.special[name] || ($.event.special[name] = {});
            var old = hook.preDispatch;
            hook.preDispatch = function (ev) {
                if (old && old.apply(this, arguments) === false) return false;
                if (!bypass && !this.lgResumeKey && (name === 'hover:enter' || name === 'click') && this.nodeType === 1) capture(this);
                if (bypass || !this.lgResumeKey || !card || this.lgResumeKey !== card.k) return;
                var r = find(card.k);
                if(!valid(r)||current()!==r.k)return;
                ev.preventDefault();
                ev.stopImmediatePropagation();
                if (name === 'hover:long') {
                    release(flow);
                    busy = pending = null;
                    manualUntil = Date.now() + 700;
                    normal(this,'hover:enter');
                } else if (Date.now() >= manualUntil) resume(this,name,r);
                return false;
            };
        });
        w.lgTorrentResume=true;
        w.lgTorrentResumeVersion = version;

}

function init(){
 if(style)return;
 C=L.Controller;if(!C||!C.add||!C.toggle||!L.Activity)return;
 style=d.createElement('style');style.textContent=".pu-wait{opacity:0!important;transition:none!important}#peach-ui{position:fixed;inset:0;top:0;left:0;width:100vw;height:100vh;overflow:hidden;background:#41413f;color:white;z-index:90;font:500 1vw/1.26 -apple-system,BlinkMacSystemFont,Arial,sans-serif}\n#peach-ui *{box-sizing:border-box}\n#peach-ui .pu-scene{position:absolute;width:100%;top:0;transition:transform .32s ease-out}\n#peach-ui .pu-hero{position:relative;height:100vh;background:#20313b center/cover no-repeat}\n#peach-ui .pu-hero:before{content:\"\";position:absolute;inset:0;top:0;left:0;width:100%;height:100%;background:linear-gradient(0deg,#101117a8,transparent 58%),linear-gradient(60deg,rgba(6,9,13,.83),transparent 72%)}\n#peach-ui .pu-copy{position:absolute;left:3.85vw;bottom:25.5vh;width:51vw;text-shadow:0 2px 6px #0007}\n#peach-ui .pu-logo{font-size:3.5em;text-transform:uppercase;letter-spacing:.13em;font-weight:650;line-height:1.13;margin-bottom:.38em}\n#peach-ui .pu-meta,#peach-ui .pu-note,#peach-ui .pu-desc{font-size:1.24em;line-height:1.34;font-weight:600}\n#peach-ui .pu-desc{width:34vw;color:#eee;font-weight:400;margin:.72em 0;max-height:2.68em}\n#peach-ui .pu-limit{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n#peach-ui .pu-actions,#peach-ui .pu-track,#peach-ui .pu-btn,#peach-ui .pu-home,#peach-ui .pu-link,#peach-ui .pu-head{display:flex;align-items:center}\n#peach-ui .pu-actions{margin-top:1.8em}\n#peach-ui .pu-btn,#peach-ui .pu-home,#peach-ui .pu-link{cursor:pointer;background:rgba(9,10,13,.68);color:white;border-radius:4em;font-size:1.38em;font-weight:650;justify-content:center;min-width:2.58em;height:2.58em;margin-right:.78em;text-shadow:none}\n#peach-ui .pu-btn:first-child{padding:0 1.15em}\n#peach-ui svg{width:1.15em;height:1.15em;flex:none}\n#peach-ui .pu-btn:first-child svg,#peach-ui .pu-home svg{margin-right:.48em}\n#peach-ui .pu-home{position:absolute;top:5.2vh;left:3.6vw;background:rgba(30,31,34,.59);font-size:1.32em;height:2.25em;padding:0 1em 0 .76em}\n#peach-ui .pu-dots{position:absolute;top:79.4vh;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.4);border-radius:1em;padding:.35em .52em;display:flex}\n#peach-ui .pu-dots i{width:.5em;height:.5em;margin:0 .31em;border-radius:1em;background:#ffffff69}\n#peach-ui .pu-dots .pu-here{width:1.46em;background:white}\n#peach-ui .pu-shelf{position:absolute;top:81.45vh;left:0;width:100%;padding:0 3.85vw 100vh;transition:transform .32s ease-out}\n#peach-ui.pu-down .pu-shelf{background:#41413f;transform:translateY(6.1vh);padding-top:4.7vh}\n#peach-ui .pu-row{height:19.1vw}\n#peach-ui .pu-top{height:26.4vw}\n#peach-ui .pu-heading{font-size:1.65em;font-weight:bold;margin-bottom:.8em}\n#peach-ui .pu-track{transition:transform .2s ease-out}\n#peach-ui .pu-tile{background:#292c30 center/cover no-repeat;position:relative;flex:none;cursor:pointer;width:16.55vw;height:11.86vw;margin-right:1.98vw;overflow:hidden;border-radius:1.04em}\n#peach-ui .pu-top .pu-tile{width:13.6vw;height:19.2vw}\n#peach-ui .pu-caption{position:absolute;bottom:0;width:100%;padding:4em .8em .9em;background:linear-gradient(transparent,rgba(0,0,0,.91));font-weight:bold;font-size:1.13em}\n#peach-ui .pu-sub{font-size:.87em;margin-top:.32em;font-weight:500}\n#peach-ui .pu-rank{position:absolute;left:.2em;top:.03em;font-size:3.98em;font-weight:800;text-shadow:0 2px 8px #0009}\n#peach-ui .pu-bar{display:inline-block;width:6em;vertical-align:middle;background:rgba(255,255,255,.32);height:.22em;border-radius:.24em;overflow:hidden;margin-right:.65em}\n#peach-ui .pu-bar i{display:block;height:100%;background:white}\n#peach-ui .pu-tile .pu-bar{position:absolute;bottom:.36em;left:5%;width:90%}\n#peach-ui .pu-mask{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,.19)}\n#peach-ui .pu-menu{position:absolute;left:1.66em;top:3vh;width:19.5em;background:rgba(50,49,47,.97);border-radius:2.35em;padding:.72em;box-shadow:0 .45em 1.75em #0005}\n#peach-ui .pu-head{margin:.65em .55em 1.62em;font-size:1.15em}\n#peach-ui .pu-avatar,#peach-ui .pu-link span{width:1.9em;height:1.9em;margin-right:.58em;border-radius:50%;background:#ffffff26;display:flex;align-items:center;justify-content:center;flex:none}\n#peach-ui .pu-avatar{background:#78a3cc}\n#peach-ui .pu-head time{margin-left:auto;color:#ddd}\n#peach-ui .pu-link{background:none;font-size:1.22em;height:2.94em;justify-content:flex-start;padding:0 .55em;margin:0}\n#peach-ui .pu-link b,#peach-ui .pu-user{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:11em}\n#peach-ui .pu-user{max-width:8em}\n#peach-ui .pu-on{color:#14151a;background:white}\n#peach-ui .pu-on span{background:#0001}\n#peach-ui .pu-tile.pu-on{color:white;background-color:#292c30;transform:scale(1.075);box-shadow:0 0 0 .15em white;z-index:2}\n@media(prefers-reduced-motion:reduce){#peach-ui .pu-scene,#peach-ui .pu-shelf,#peach-ui .pu-track{transition:none}}";d.head.appendChild(style);
 api.enabled=true;
 api.disable=function(){api.enabled=false;close();if(enabled()==='peach_ui')C.toggle('content')};
 api.enable=function(){paused=false;api.enabled=true;schedule()};
 L.Listener.follow('activity',function(e){
 if(!e)return;
 if(e.type==='start'&&e.component==='main')paused=false;
 if(e.type==='init'||e.type==='start')prepareHome(e.object||active());
 if(e.type==='start'||e.type==='active'||e.type==='complite'||e.type==='complete'||e.type==='end'||e.type==='destroy')schedule()
 });
 // On TV, Lampa switches from content to items_line inside the content toggle.
 if(C.listener&&C.listener.follow)C.listener.follow('toggle',function(e){
 if(e&&!homeController(e.name)&&e.name!=='peach_ui')revealHome();
 if(e&&homeController(e.name)&&api.enabled&&!paused&&!root&&active().component==='main'){prepareHome(active());schedule()}
 });
 L.Listener.follow('full',onFull);
 if(L.Listener.on)L.Listener.on('state:changed',function(e){
 if(e&&e.reason==='profile'){api.disable();paused=false;api.enable()}
 });
 try{installResume()}catch(err){if(w.console)w.console.warn('Peach UI: resume unavailable',err)}
 prepareHome(active());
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
