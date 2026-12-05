// Сборщик MILKEYS: index.html + app.js + data.js + data2.js + styles.css -> один HTML-файл.
(function(){
var SITE='https://ximik5785-spec.github.io/giftverse/';
var st=document.getElementById('st'),dl=document.getElementById('dl');
function status(t){st.textContent=t}
function get(f){return fetch(SITE+f+'?nocache='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error(f+': HTTP '+r.status);return r.text()})}
function absol(s){['"',"'",'(','`'].forEach(function(q){s=s.split(q+'./assets/').join(q+SITE+'assets/').split(q+'assets/').join(q+SITE+'assets/')});return s}
function js(s){return absol(s).split('</script').join('<\\/script').split('<!--').join('<\\!--')}
async function build(){
 try{
  status('Скачиваю 5 файлов проекта...');
  var f=await Promise.all(['index.html','styles.css','data.js','data2.js','app.js'].map(get));
  var h=f[0],css=f[1],d1=f[2],d2=f[3],app=f[4];var checks=[];
  function rep(re,val,label){var b=h;h=h.replace(re,function(){return val});checks.push([label,b!==h])}
  h=h.split('href="assets/fonts.css').join('href="'+SITE+'assets/fonts.css');
  h=h.split('src="assets/vendor/lottie.min.js"').join('src="'+SITE+'assets/vendor/lottie.min.js"');
  rep(/<link rel="stylesheet" href="styles\.css[^"]*">/,'<style>\n'+absol(css)+'\n</style>','styles.css');
  rep(/<script src="data\.js[^"]*"><\/script>/,'<script>\n'+js(d1)+'\n</script>','data.js');
  rep(/<script src="data2\.js[^"]*"><\/script>/,'<script>\n'+js(d2)+'\n</script>','data2.js');
  var marker='<script>/* models are packed';checks.push(['app.js',h.indexOf(marker)>=0]);
  h=h.replace(marker,function(){return '<script type="text/x-app" id="appjs">\n'+js(app)+'\n</script>\n'+marker});
  var lo="s.src='app.js?v=37'";checks.push(['загрузчик app.js',h.indexOf(lo)>=0]);
  h=h.replace(lo,function(){return "s.text=document.getElementById('appjs').textContent"});
  var bad=checks.filter(function(c){return !c[1]}).map(function(c){return c[0]});
  if(bad.length){status('Ошибка: не удалось встроить '+bad.join(', '));return}
  var blob=new Blob([h],{type:'text/html;charset=utf-8'});
  dl.href=URL.createObjectURL(blob);dl.download='MILKEYS-single.html';dl.style.display='inline-block';
  dl.textContent='Скачать MILKEYS-single.html ('+Math.round(blob.size/1024)+' КБ)';
  status('Готово: все 5 файлов встроены ('+checks.map(function(c){return c[0]}).join(', ')+').');
 }catch(e){status('Ошибка: '+e.message)}
}
document.getElementById('go').onclick=build;build();
})();
