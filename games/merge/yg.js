/* Yandex Games SDK wrapper: works on Yandex (/sdk.js) and locally (stub). */
(function(){
const YG={ysdk:null,player:null,lang:'ru',ready_:false,muted:false,adOpen:false,_lastAd:0,_listeners:{pause:[],resume:[]},_data:{}};
const KEY='yg_save_'+(document.title||'game');
YG.on=function(ev,fn){YG._listeners[ev].push(fn)};
YG._emit=function(ev){YG._listeners[ev].forEach(f=>{try{f()}catch(e){}})};
YG.vk=/[?&]vk_app_id=/.test(location.search);
YG.init=function(){
  if(YG.vk)return new Promise(res=>{
    const m=location.search.match(/vk_language=([a-z]+)/);YG.lang=m?m[1]:'ru';YG._data=YG._loadLocal();
    const go=()=>{try{YG.vkb=window.vkBridge;YG.vkb.send('VKWebAppInit').catch(()=>{});
      YG.vkb.subscribe(e=>{const t=e.detail&&e.detail.type;if(t==='VKWebAppViewHide')YG._emit('pause');if(t==='VKWebAppViewRestore')YG._emit('resume')})}catch(e){}res(YG)};
    if(window.vkBridge)go();else{const s=document.createElement('script');s.src='vkbridge.js';s.onload=go;s.onerror=()=>res(YG);document.head.appendChild(s)}
  });
  return new Promise(res=>{
    let done=false; const finish=()=>{if(!done){done=true;res(YG)}};
    const s=document.createElement('script'); s.src='/sdk.js'; s.async=true;
    s.onload=async()=>{
      try{
        YG.ysdk=await YaGames.init();
        try{YG.lang=(YG.ysdk.environment.i18n.lang||'ru')}catch(e){}
        try{YG.player=await YG.ysdk.getPlayer({scopes:false}); YG._data=await YG.player.getData()||{}}catch(e){YG._data=YG._loadLocal()}
        try{YG.ysdk.on('game_api_pause',()=>YG._emit('pause'));YG.ysdk.on('game_api_resume',()=>YG._emit('resume'))}catch(e){}
      }catch(e){YG._data=YG._loadLocal()}
      finish();
    };
    s.onerror=()=>{YG.lang=(navigator.language||'ru').slice(0,2);YG._data=YG._loadLocal();finish()};
    document.head.appendChild(s);
    setTimeout(()=>{if(!YG.ysdk){YG._data=YG._loadLocal()}finish()},6000);
  });
};
YG._loadLocal=function(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
YG.get=function(k,d){return (k in YG._data)?YG._data[k]:d};
YG.set=function(k,v){YG._data[k]=v;try{localStorage.setItem(KEY,JSON.stringify(YG._data))}catch(e){}
  if(YG.player){clearTimeout(YG._st);YG._st=setTimeout(()=>{try{YG.player.setData(YG._data,false)}catch(e){}},800)}};
YG.ready=function(){if(YG.ready_)return;YG.ready_=true;try{YG.ysdk&&YG.ysdk.features.LoadingAPI.ready()}catch(e){}};
YG.gameplay=function(on){try{const g=YG.ysdk&&YG.ysdk.features.GameplayAPI;if(g){on?g.start():g.stop()}}catch(e){}};
YG.setLeaderboard=function(name,score){try{YG.ysdk&&YG.ysdk.leaderboards&&YG.ysdk.leaderboards.setScore(name,score)}catch(e){}};
/* fullscreen ad in a logical pause; cb always called */
YG._vkAd=function(fmt,ok,done){
  YG.adOpen=true;YG._emit('pause');
  YG.vkb.send('VKWebAppShowNativeAds',{ad_format:fmt}).then(d=>{YG.adOpen=false;YG._emit('resume');if(d&&d.result&&ok)ok();done()})
   .catch(()=>{YG.adOpen=false;YG._emit('resume');done()})};
YG.fullscreen=function(cb){
  cb=cb||function(){};
  if(YG.vkb){if(Date.now()-YG._lastAd<65000){cb();return}YG._lastAd=Date.now();YG._vkAd('interstitial',null,cb);return}
  if(!YG.ysdk||Date.now()-YG._lastAd<65000){cb();return}
  YG._lastAd=Date.now();
  try{YG.ysdk.adv.showFullscreenAdv({callbacks:{
    onOpen:()=>{YG.adOpen=true;YG._emit('pause')},
    onClose:()=>{YG.adOpen=false;YG._emit('resume');cb()},
    onError:()=>{YG.adOpen=false;YG._emit('resume');cb()},
    onOffline:()=>{cb()}}})}catch(e){cb()}
};
/* rewarded video: onReward only if fully watched */
YG.rewarded=function(onReward,onDone){
  onDone=onDone||function(){};
  if(YG.vkb){YG._vkAd('reward',onReward,onDone);return}
  if(!YG.ysdk){ // local test: give reward directly
    onReward();onDone();return}
  let got=false;
  try{YG.ysdk.adv.showRewardedVideo({callbacks:{
    onOpen:()=>{YG.adOpen=true;YG._emit('pause')},
    onRewarded:()=>{got=true},
    onClose:()=>{YG.adOpen=false;YG._emit('resume');if(got)onReward();onDone()},
    onError:()=>{YG.adOpen=false;YG._emit('resume');onDone()}}})}catch(e){onDone()}
};
document.addEventListener('visibilitychange',()=>YG._emit(document.hidden?'pause':'resume'));
/* tiny synth */
let AC=null;
YG.sfx=function(freq,dur,type,vol,slide){
  if(YG.muted||YG.adOpen||document.hidden)return;
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();
  const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
  o.type=type||'sine';o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(vol||0.15,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur)}catch(e){}
};
YG.on('pause',()=>{try{AC&&AC.suspend()}catch(e){}});
YG.on('resume',()=>{try{if(!YG.adOpen&&!document.hidden)AC&&AC.resume()}catch(e){}});
/* block context menu / selection / pinch zoom (moderation requirement) */
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('selectstart',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
window.YG=YG;
})();
