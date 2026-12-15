// Peach UI 0.1.8 — Lampa TV. Lampa artwork with optional catalog fallbacks.
(function(w,d){
'use strict';
if(w.PeachUI)return;
var api=w.PeachUI={version:'0.1.8'}, L,$,C,root,screen,style,paused=false;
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
 var out=[],used={};a.forEach(function(m){
 if(!m||!m.id||!name(m))return;
 var k=(m.source?'':'tmdb')+id(m);
 if(!used[k]){used[k]=1;out.push(m)}
 });return out;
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
 if(size)add(safe(function(){return L.TMDB.image('t/p/'+size+'/'+path)}));
 });
 return result;
}
function artwork(m,portrait,size){
 var posters=candidates([m.poster_path,m.profile_path],undefined).concat(candidates([m.poster,m.img,nativeImages[id(m)]],size));
 var backs=candidates([m.backdrop_path,m.background_image,m.background,m.backdrop],size);
 return portrait?posters.concat(backs):backs.concat(posters);
}
function loadImage(x,urls,done,fail,accept){
 var img=d.createElement('img'),owner=root;
 x.puImage=img;
 function next(){
 if(x.puImage!==img||root!==owner)return;
 if(urls.length)img.src=urls.shift();
 else if(fail)fail();
 }
 img.onerror=next;
 img.onload=function(){if(x.puImage!==img||root!==owner)return;if(accept&&!accept(img))next();else done(img)};
 next();
}
function image(x,m,size,portrait){
 loadImage(x,artwork(m,portrait,size),function(img){
 x.style.backgroundImage='url("'+img.src.replace(/["\\\r\n]/g,'')+'")';
 });
}
function artLanguage(){
 var lang=String(safe(function(){return L.Storage.field('tmdb_lang')},'ru')).toLowerCase().split(/[-_]/)[0];
 return /^[a-z]{2}$/.test(lang)?lang:'ru';
}
function logos(data){
 var a=list(data&&data.logos).slice();
 var lang=artLanguage();
 function rank(x){return x.iso_639_1===lang?0:x.iso_639_1==='en'?1:!x.iso_639_1?2:3}
 return a.filter(Boolean).sort(function(a,b){return rank(a)-rank(b)}).slice(0,3);
}
// Only landscape artwork belongs in the hero and resume tiles. Poster URLs
// are intentionally absent, even when every artwork service is unavailable.
var artCache={},artKeys=[],inflight={},artQueue=[],runningArt=0;
function heroKey(m){
 var source=m.source||'tmdb';
 return artLanguage()+'|'+(source==='cub'?'tmdb':source)+'|'+(tv(m)?'tv':'movie')+'|'+m.id;
}
function imdb(m){
 var keys=[m.imdb_id,m.imdbId,m.imdb,m.external_ids&&m.external_ids.imdb_id,m.id];
 for(var i=0;i<keys.length;i++)if(/^tt[0-9]{5,12}$/.test(keys[i]))return String(keys[i]);
 return '';
}
function tmdbId(m){
 var mid=m.tmdb_id||(/^(tmdb|cub)$/i.test(m.source||screenSource||'tmdb')&&m.id);
 return /^\d+$/.test(mid)?String(mid):'';
}
function landscape(img,minWidth){
 return img.naturalWidth>=minWidth&&img.naturalHeight>0&&img.naturalWidth>=img.naturalHeight*1.35;
}
function metaImage(path,code){return 'https://images.metahub.space/'+path+'/'+code+'/img'}
function readArt(data){
 var movie=data.movie||data,images=movie.images||data.images||data;
 var wide=list(images.backdrops).filter(function(x){return x&&x.file_path&&(!x.width||x.width>x.height)});
 wide.sort(function(a,b){return Number(!!a.iso_639_1)-Number(!!b.iso_639_1)||b.width-a.width});
 return {
  wide:[movie.backdrop_path,movie.background_image,movie.background,movie.backdrop].concat(wide.slice(0,3)).filter(Boolean),
  marks:logos(images).concat(logos(movie),[movie.logo_path,movie.logo]).filter(Boolean),
  imdb:imdb(movie)||imdb(data)
 };
}
function rememberArt(m,art){
 var k=heroKey(m),old=artCache[k]||{};
 if(!artCache[k])artKeys.push(k);
 artCache[k]={wide:art.wide.length?art.wide:old.wide||[],marks:art.marks.length?art.marks:old.marks||[],imdb:art.imdb||old.imdb||''};
 if(artKeys.length>32)delete artCache[artKeys.shift()];
}
// Preserve the artwork used by Lampa's own full view and media loader.
function captureArt(m,scope){
 if(!m||!scope||!scope.querySelector)return;
 function src(sel){
 var node=scope.querySelector(sel);
 if(!node)return '';
 var url=node.currentSrc||node.src;
 if(!url&&w.getComputedStyle){
 var match=/^url\(["']?(.*?)["']?\)$/.exec(w.getComputedStyle(node).backgroundImage);
 url=match&&match[1];
 }
 return /^https?:\/\//i.test(url||'')?url:'';
 }
 var wide=src('.media-loading__backdrop,.full-start-new__background img,.full-start__background img')||src('.full-start-new__background,.full-start__background');
 var mark=src('.media-loading__logo,.full-start-new__title img,.full-start__title img,.full-start-new [class*="logo"] img,.full-start [class*="logo"] img');
 if(wide||mark)rememberArt(m,{wide:wide?[wide]:[],marks:mark?[mark]:[]});
}
function pumpArt(){
 while(runningArt<2&&artQueue.length)artQueue.shift()();
}
function requestArt(m,hero,callback){
 var key=heroKey(m),owner=root;
 if(inflight[key]){inflight[key].push(callback);return}
 var listeners=inflight[key]=[callback];
 function start(){
 runningArt++;
 var timer,done=false,api=L.Api||{},tmdb=api.sources&&api.sources.tmdb;
 var method=tv(m)?'tv':'movie',source=m.source||screenSource||'tmdb';
 var mid=tmdbId(m);
 function finish(data){
 if(done)return;
 done=true;w.clearTimeout(timer);runningArt--;delete inflight[key];
 if(data)rememberArt(m,readArt(data));
 listeners.forEach(function(fn){fn(artCache[key]||readArt(m))});
 pumpArt();
 }
 function full(){
 if(done)return;
 if(!hero||!api.full)return finish();
 try{api.full({id:m.id,method:method,source:source,url:m.url||'',card:m},finish,function(){finish()})}
 catch(e){finish()}
 }
 if(root!==owner)return finish();
 timer=w.setTimeout(function(){finish()},5000);
 if(!mid||!tmdb||!tmdb.get)return full();
 var lang=artLanguage(),langs=lang==='en'?'en,null':lang+',en,null';
 try{
 tmdb.get(method+'/'+mid+'?append_to_response=images,external_ids&include_image_language='+langs,{},function(data){
 if(done)return;
 var art=readArt(data||{});
 if(art.wide.length||art.marks.length||art.imdb)finish(data);
 else full();
 },full,{life:86400000});
 }catch(e){full()}
 }
 if(hero)artQueue.unshift(start);else artQueue.push(start);
 pumpArt();
}
// Only search for catalog entries. An alternate title must match the TMDB ID.
function lookupArtId(m,cb){
 var title=m.original_name||m.original_title,year=String(m.first_air_date||m.release_date||m.year||'').slice(0,4);
 var mid=tmdbId(m),kind=tv(m)?'series':'movie',base='https://v3-cinemeta.strem.io/';
 if(!mid||!w.XMLHttpRequest||typeof title!=='string'||!title||title.length>120||/[\\/\r\n]|\.(mkv|avi|mp4|mov|m4v|webm|m3u8)$/i.test(title)||!/^\d{4}$/.test(year))return;
 function get(path,done){
 try{
 var xhr=new w.XMLHttpRequest();
 xhr.open('GET',base+path+'.json',true);
 xhr.timeout=4500;
 xhr.onload=function(){
 if(xhr.status===200)done(safe(function(){return JSON.parse(xhr.responseText)},{}));
 };
 xhr.send();
 }catch(e){}
 }
 get('catalog/'+kind+'/top/search='+encodeURIComponent(title),function(data){
 var matches=list(data.metas).filter(function(item){
 return item&&item.type===kind&&String(item.releaseInfo).slice(0,4)===year&&imdb(item);
 });
 var exact=matches.filter(function(item){return String(item.name).toLowerCase()===title.toLowerCase()});
 if(exact.length===1)return cb(imdb(exact[0]));
 if(matches.length!==1)return;
 var code=imdb(matches[0]);
 get('meta/'+kind+'/'+code,function(info){
 var meta=info.meta;
 if(meta&&meta.type===kind&&imdb(meta)===code&&String(meta.moviedb_id)===mid)cb(code);
 });
 });
}
function heroArt(cover,title,m){
 var owner=root,token=cover.puSlide={},key=heroKey(m),local=readArt(m),cached=artCache[key]||{};
 var isHero=!!title,haveWide=false,haveMark=!isHero,requested=false,looking=false,alternative=false;
 var known=local.imdb||cached.imdb,tried=[];
 function fresh(url){
 if(tried.indexOf(url)>=0)return false;
 tried.push(url);return true;
 }
 function current(){return owner===root&&cover.puSlide===token}
 function paint(img){
 if(!current()||haveWide)return;
 haveWide=true;
 if(isHero)rememberArt(m,{wide:[img.src],marks:[],imdb:known});
 cover.style.backgroundImage='url("'+img.src.replace(/["\\\r\n]/g,'')+'")';
 }
 function mark(img){
 if(!current()||haveMark)return;
 haveMark=true;logoCache[id(m)]=img.src;
 img.alt=name(m);title.textContent='';title.appendChild(img);
 }
 function validWide(img){return landscape(img,isHero?1200:450)}
 function validMark(img){return img.naturalWidth>=64&&img.naturalHeight>=12}
 function backup(){
 if(!current()||alternative||haveWide&&haveMark)return;
 function use(code){
 if(!current()||alternative||!code||haveWide&&haveMark)return;
 alternative=true;known=code;
 rememberArt(m,{wide:[],marks:[],imdb:code});
 if(!haveWide)loadImage({},[metaImage(isHero?'background/large':'background/medium',code)],paint,null,validWide);
 if(!haveMark)loadImage({},[metaImage('logo/medium',code)],mark,null,validMark);
 }
 if(known)use(known);
 else if(!looking){looking=true;lookupArtId(m,use)}
 }
 function show(art,failed){
 if(!current())return;
 var left=(haveWide?0:1)+(haveMark?0:1);
 function settled(){if(!--left&&(!haveWide||!haveMark))failed()}
 if(!haveWide){
 var wide=candidates(art.wide,isHero?'original':'w780');
 if(isHero)wide=wide.concat(candidates(art.wide,'w1280'));
 loadImage({},wide.filter(fresh),function(img){paint(img);settled()},settled,validWide);
 }
 if(!haveMark)loadImage({},candidates(art.marks,'w500').filter(fresh),function(img){mark(img);settled()},settled,validMark);
 }
 function request(){
 if(!current()||requested||haveWide&&haveMark)return;
 requested=true;
 requestArt(m,isHero,function(art){
 if(!current())return;
 known=art.imdb||known;
 show(art,backup);
 });
 }
 var initial={wide:(cached.wide||[]).concat(local.wide),marks:[logoCache[id(m)]].concat(cached.marks||[],local.marks)};
 show(initial,request);
 if(!haveWide||!haveMark){
 w.setTimeout(request,1100);
 w.setTimeout(backup,known?1700:3200);
 }
}
function bar(x,n){if(n>0){var b=el(x,'bar');var i=d.createElement('i');i.style.width=Math.min(n,100)+'%';b.appendChild(i)}}
function list(x){return Array.isArray(x)?x:[]}
function recordFor(m,records){
 var k=id(m);
 return records[k]||(!m.source?records['tmdb'+k]:m.source==='tmdb'?records[k.slice(4)]:null);
}
function episodeInfo(data){
 if(!data)return null;
 var season=data.season_number!=null?data.season_number:data.season;
 var episode=data.episode_number||data.episode;
 if(season!=null&&+season>=0&&+episode>0)return {season:+season,episode:+episode};
 var match=/(?:^|[^a-z0-9])(?:s|сезон\s*)0*(\d+)[ ._,-]*(?:e|серия\s*)0*(\d+)|\b(\d{1,2})x(\d{1,3})\b/i.exec([data.file,data.label].join(' '));
 return match?{season:+(match[1]||match[3]),episode:+(match[2]||match[4])}:null;
}
function readData(a){
 var host=safe(function(){return a.activity.render()},null);
 host=host&&(host[0]||host);
 var resume=[],all=[],hot=[],shows=[],by={},records={},prog={};
 var hist=list(safe(function(){return L.Favorite.get({type:'history'})},[]));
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
 // Index the active profile once, including series with no Pop Corn entry.
 var viewed=safe(function(){return L.Storage.get(L.Timeline.filename(),{})},{}),latest={};
 var online=safe(function(){return L.Storage.get('online_watched_last',{})},{});
 Object.keys(viewed).forEach(function(hash){
 var v=viewed[hash];
 if(!v||!v.card||!(v.time>0||v.percent>0))return;
 if(!latest[v.card]||(+v.updated||0)>(+latest[v.card].updated||0))latest[v.card]=v;
 });
 function progress(m){
 var k=id(m),r=recordFor(m,records),series=tv(m),T=L.Timeline||{};
 var link=safe(function(){return T.link(m,1,1)},{}),t=latest[link.card]||{};
 var saved=series&&safe(function(){return online[L.Utils.hash(m.original_name||m.original_title)]});
 var ep=series&&(episodeInfo(r)||episodeInfo(t)||episodeInfo(saved)||episodeInfo(m));
 if(ep){
 var exact=safe(function(){return T.watchedEpisode(m,ep.season,ep.episode,true)});
 if(exact&&(exact.time||exact.percent))t=exact;
 else if(+t.season!==ep.season||+t.episode!==ep.episode)t={};
 }else if(!series&&!t.time&&m.original_title)t=safe(function(){return T.watched?T.watched(m,true):T.view(L.Utils.hash(m.original_title))},{});
 var time=+(r&&r.time||t.time)||0,duration=+(r&&r.duration||t.duration)||0;
 var n=duration&&time?time*100/duration:Number(t.percent)||0;
 return prog[k]={n:n,left:duration>time?Math.ceil((duration-time)/60):0,pc:!!r,ep:ep};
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
 if(e&&e.data&&e.data.movie&&(e.type==='complite'||e.type==='complete')){
 var movie=e.data.movie;
 rememberArt(movie,readArt(e.data));
 var scope=safe(function(){return e.object.activity.render(true)});
 if(scope)w.setTimeout(function(){captureArt(movie,scope[0]||scope)},450);
 }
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
 var watch=model.watch,hot=model.hot,hero=(watch.length?watch:hot).slice(0,5);
 if(!hero.length){failure('нет карточек для главной');return}
 var rows=[],h=0,r=-1,c=0,index=-1,mask,menu,entries=[],buttons=[],last;
 function add(title,items,top,resume){
 if(items.length)rows.push({title:title,items:items,top:top,resume:resume,tiles:[]});
 }
 add('Продолжить просмотр',watch.slice(1,21),false,true);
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
 var m=hero[h],p=model.prog[id(m)],resume=watch.length>0;
 cover.style.backgroundImage='';
 copy.textContent='';buttons=[];dots.textContent='';
 var title=el(copy,'logo'),fallback=el(title,'limit',name(m));
 if(name(m).length>12){fallback.style.fontSize='2.25vw';fallback.style.letterSpacing='.025em'}
 heroArt(cover,title,m);
 el(copy,'meta',summarize(m));el(copy,'desc pu-limit',m.overview||'');
 var line=el(copy,'note');
 if(resume){if(p)bar(line,p.n);if(p&&p.left)label(line,'Осталось '+p.left+' мин');}
 else label(line,'Популярное сегодня');
 var acts=el(copy,'actions');
 button(acts,'play',resume?'Продолжить просмотр':'Смотреть',0);
 var fav=safe(function(){return L.Favorite.check(m).book},false);
 button(acts,fav?'check':'plus','',1);button(acts,'info','',2);
 if(hero.length>1)button(acts,'next','',3);
 dots.style.display=hero.length>1?'flex':'none';
 if(hero.length>1)hero.forEach(function(item,j){var dot=d.createElement('i');if(j===h)dot.className='pu-here';dot.onclick=function(){h=j;r=-1;c=0;draw();paint()};dots.appendChild(dot)});
 }
 function loadRow(row,start){
 if(!row)return;
 for(var j=Math.max(0,start-1);j<Math.min(row.items.length,start+8);j++){
 var t=row.tiles[j];if(!t.ready){
 if(row.resume)heroArt(t,null,row.items[j]);
 else image(t,row.items[j],row.top?'w342':'w780',row.top);
 t.ready=true
 }
 }
 }
 rows.forEach(function(row,i){
 var section=el(shelf,'row'+(row.top?' pu-top':''));el(section,'heading',row.title);
 row.track=el(section,'track');
 row.items.forEach(function(m,j){
 var t=el(row.track,'tile');row.tiles.push(t);
 if(row.top)el(t,'rank',j+1);
 var caption=el(t,'caption'),captionTitle=el(caption,'limit',name(m));
 if(name(m).length>20)captionTitle.style.fontSize='.9375vw';
 if(i===0&&watch.length>1){
 var p=model.prog[id(m)],parts=[];
 if(p&&p.ep)parts.push('С'+p.ep.season+', с'+p.ep.episode);
 if(p&&p.left)parts.push(p.left+' мин');
 if(parts.length){var sub=el(caption,'sub');icon(sub,'play');label(sub,parts.join(' · '))}
 if(p&&p.n>0)bar(t,p.n);
 }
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
 offset=525/10.8;
 if(r>0){offset=76;for(var i=0;i<r;i++)offset+=(rows[i].top?26.4:19.1)*16/9}
 var row=rows[r],start=Math.max(0,c-(row.top?5:4));
 row.track.style.transform='translateX(-'+start*(row.top?15.58:356/19.2)+'vw)';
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
 function slide(){if(hero.length<2)return;h=(h+1)%hero.length;draw();paint()}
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
 openCard(m,c===0,c===0&&watch.length>0);
 }
 function move(x,y){
 if(index>=0){if(x)hideMenu();else{index=(index+y+entries.length)%entries.length;paint()}return}
 if((x<0&&!c)||(y<0&&r<0))return showMenu();
 if(y&&r+y<rows.length){r+=y;c=0}
 if(x>0&&r<0&&c===3&&hero.length>1)return slide();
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
        var external=!!w.lgTorrentResume,version='0.15',fileEpisodes={};
        L.Listener.follow('torrent_file',function(e){
            if(!e)return;
            if(e.type==='list_open')fileEpisodes={};
            if(e.type!=='render'||!e.element)return;
            var src=stream(e.element.url),ep=episodeInfo(e.element);
            if(src&&ep)fileEpisodes[identity(src)]=ep;
        });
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
            var art=artCache[heroKey(movie)]||{},code=art.imdb||imdb(movie);
            var images=candidates((art.wide||[]).concat(readArt(movie).wide),'original');
            if(code)images.push(metaImage('background/large',code));
            if (!images.length) return;
            var pic = d.createElement('img');
            pic.style.cssText='position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .28s';
            pic.onload=function(){if(landscape(pic,1200))pic.style.opacity='0.68';else pic.onerror();};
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
            var media=d.querySelector&&d.querySelector('.media-loading:not(.hide)');
            if(media&&card&&card.k===f.target.k)captureArt(card.movie,media);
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
                var ep=fileEpisodes[id]||episodeInfo(r)||(prev&&identity(prev)===id&&episodeInfo(prev));
                if(ep){r.season=ep.season;r.episode=ep.episode}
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

/* Bundled Inter variable font, Latin and Cyrillic subsets.
Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
*/
function interFonts(){return "@font-face{font-family:PeachInter;font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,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) format(\"woff2\");unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122}@font-face{font-family:PeachInter;font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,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) format(\"woff2\");unicode-range:U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}"}
function init(){
 if(style)return;
 C=L.Controller;if(!C||!C.add||!C.toggle||!L.Activity)return;
 style=d.createElement('style');style.textContent=".pu-wait{opacity:0!important;transition:none!important}#peach-ui{position:fixed;inset:0;top:0;left:0;width:100vw;height:100vh;overflow:hidden;background:#41413f;color:white;z-index:90;font:500 1vw/1.26 PeachInter,Inter,-apple-system,BlinkMacSystemFont,Arial,sans-serif}\n#peach-ui *{box-sizing:border-box}\n#peach-ui .pu-scene{position:absolute;width:100%;top:0;transition:transform .32s ease-out}\n#peach-ui .pu-hero{position:relative;width:100%;height:100vh;overflow:hidden;background:#16212a center/cover no-repeat;transition:transform .32s ease-out}\n#peach-ui .pu-hero:before{content:\"\";position:absolute;inset:0;width:100%;height:100%;background:linear-gradient(transparent,rgba(0,0,0,.59)),linear-gradient(65deg,rgba(0,0,0,.38),transparent 62%)}\n#peach-ui .pu-copy{position:absolute;left:3.854167vw;top:38.611111vh;width:53.125vw;color:white;text-shadow:0 2px 6px #0007}\n#peach-ui .pu-logo{height:7.592593vh;width:100%;display:flex;align-items:center;font-size:3.541667vw;text-transform:uppercase;letter-spacing:1.041667vw;font-weight:600;line-height:1.19}\n#peach-ui .pu-meta,#peach-ui .pu-note,#peach-ui .pu-desc{position:absolute;left:0;font-size:1.25vw;line-height:1.21;font-weight:600}\n#peach-ui .pu-desc{width:34vw;color:#e8eaed;font-weight:400;margin:0;height:5.925926vh;line-height:2.962963vh}\n#peach-ui .pu-limit{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n#peach-ui .pu-actions,#peach-ui .pu-track,#peach-ui .pu-btn,#peach-ui .pu-home,#peach-ui .pu-link,#peach-ui .pu-head{display:flex;align-items:center}\n#peach-ui .pu-actions{position:absolute;top:29.074074vh;left:0}\n#peach-ui .pu-btn,#peach-ui .pu-home,#peach-ui .pu-link{cursor:pointer;background:rgba(9,10,13,.72);color:white;border-radius:4em;font-size:1.354167vw;font-weight:700;justify-content:center;min-width:3.645833vw;height:3.645833vw;margin-right:1.041667vw;text-shadow:none}\n#peach-ui .pu-btn:first-child{padding:0 1.4vw}\n#peach-ui svg{width:1.15em;height:1.15em;flex:none}\n#peach-ui .pu-btn:first-child svg,#peach-ui .pu-home svg{margin-right:.48em}\n#peach-ui .pu-home{position:absolute;top:5.2vh;left:3.6vw;background:rgba(30,31,34,.59);font-size:1.354167vw;height:2.91667vw;padding:0 1em 0 .76em}\n#peach-ui .pu-dots{position:absolute;top:79.166667vh;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.5);border-radius:1em;padding:.495vw .39vw;display:flex}\n#peach-ui .pu-dots i{width:.5em;height:.5em;margin:0 .31em;border-radius:1em;background:#ffffff69}\n#peach-ui .pu-dots .pu-here{width:1.46em;background:white}\n#peach-ui .pu-shelf{position:absolute;top:81.481481vh;left:0;width:100%;padding:0 3.854167vw}\n#peach-ui.pu-down .pu-hero{transform:translateY(-10.833333vh)}\n#peach-ui .pu-hero:after{content:\"\";position:absolute;left:0;bottom:0;width:100%;height:12.5vh;background:#41413f;transform:translateY(101%);transition:transform .32s ease-out}\n#peach-ui.pu-down .pu-hero:after{transform:translateY(0)}\n#peach-ui .pu-row{height:19.1vw}\n#peach-ui .pu-top{height:26.4vw}\n#peach-ui .pu-heading{font-size:1.666667vw;line-height:2.03125vw;font-weight:700;margin-bottom:1.354167vw}\n#peach-ui .pu-track{transition:transform .2s ease-out}\n#peach-ui .pu-tile{background:#292c30 center/cover no-repeat;position:relative;flex:none;cursor:pointer;width:16.5625vw;height:11.875vw;margin-right:1.979167vw;overflow:hidden;border-radius:1.04em}\n#peach-ui .pu-top .pu-tile{width:13.6vw;height:19.2vw}\n#peach-ui .pu-caption{position:absolute;bottom:0;left:0;width:100%;padding:3vw .833333vw 1.25vw;background:linear-gradient(transparent,rgba(0,0,0,.8));font-weight:700;font-size:1.145833vw;line-height:1.21}\n#peach-ui .pu-sub{display:flex;align-items:center;font-size:.989583vw;margin-top:.3125vw;font-weight:500}\n#peach-ui .pu-rank{position:absolute;left:.2em;top:.03em;font-size:3.98em;font-weight:800;text-shadow:0 2px 8px #0009}\n#peach-ui .pu-bar{display:inline-block;width:6.04167vw;vertical-align:middle;background:rgba(255,255,255,.32);height:.260417vw;border-radius:.16vw;overflow:hidden;margin-right:.9375vw}\n#peach-ui .pu-bar i{display:block;height:100%;background:white}\n#peach-ui .pu-tile .pu-bar{position:absolute;bottom:.416667vw;left:.833333vw;width:calc(100% - 1.666667vw)}\n#peach-ui .pu-mask{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(0,0,0,.19)}\n#peach-ui .pu-menu{position:absolute;left:1.66em;top:3vh;width:19.5em;background:rgba(50,49,47,.97);border-radius:2.35em;padding:.72em;box-shadow:0 .45em 1.75em #0005}\n#peach-ui .pu-head{margin:.65em .55em 1.62em;font-size:1.15em}\n#peach-ui .pu-avatar,#peach-ui .pu-link span{width:1.9em;height:1.9em;margin-right:.58em;border-radius:50%;background:#ffffff26;display:flex;align-items:center;justify-content:center;flex:none}\n#peach-ui .pu-avatar{background:#78a3cc}\n#peach-ui .pu-head time{margin-left:auto;color:#ddd}\n#peach-ui .pu-link{background:none;font-size:1.22em;height:2.94em;justify-content:flex-start;padding:0 .55em;margin:0}\n#peach-ui .pu-link b,#peach-ui .pu-user{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:11em}\n#peach-ui .pu-user{max-width:8em}\n#peach-ui .pu-on{color:#14151a;background-color:white}\n#peach-ui .pu-on span{background:#0001}\n#peach-ui .pu-tile.pu-on{color:white;background-color:#292c30;transform:scale(1.075);box-shadow:0 0 0 .15em white;z-index:2}\n@media(prefers-reduced-motion:reduce){#peach-ui .pu-scene,#peach-ui .pu-hero,#peach-ui .pu-hero:after,#peach-ui .pu-track{transition:none}}\n#peach-ui .pu-logo img{display:block;position:static;transform:none;width:100%;height:100%;max-width:32vw;max-height:7.592593vh;object-fit:contain;object-position:left center;margin:0}\n#peach-ui .pu-meta{top:9.537037vh;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}\n#peach-ui .pu-desc{top:14.259259vh}\n#peach-ui .pu-note{top:22.777778vh}\n#peach-ui .pu-sub svg{width:.78125vw;height:.78125vw;margin-right:.520833vw}\n#peach-ui .pu-btn:first-child svg{width:1.302083vw;height:1.302083vw;margin-right:.677083vw}\n#peach-ui .pu-btn:nth-child(4):not(.pu-on){background:transparent}\n#peach-ui .pu-caption .pu-limit{white-space:nowrap;display:block;text-overflow:ellipsis}\n"+interFonts();d.head.appendChild(style);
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
