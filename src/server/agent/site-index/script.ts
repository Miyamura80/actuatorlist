// Filter and "Expand all" for /index. Plain DOM, no globals. Every word typed
// must appear in a row's path, title or description. Groups with a match open
// while filtering, and folders return to how the reader left them on clear.
export const SITE_INDEX_SCRIPT = `(function(){
var root=document.querySelector(".site-index");if(!root)return;
var input=root.querySelector("input"),total=root.querySelector(".si-total"),empty=root.querySelector(".si-empty"),actions=root.querySelector(".si-actions"),button=actions.querySelector("button");
var groups=[].map.call(root.querySelectorAll("[data-group]"),function(el){return{el:el,fold:el.tagName==="DETAILS",count:el.querySelector("[data-count]"),rows:[].map.call(el.querySelectorAll("li"),function(li){return{li:li,text:[].map.call(li.querySelectorAll(".si-path,.si-title,.si-desc"),function(s){return s.textContent}).join("\\n").toLowerCase()}})}});
var folds=groups.filter(function(g){return g.fold}),before=null;
function shown(){return folds.filter(function(g){return !g.el.hidden})}
function label(){var f=shown();actions.hidden=!f.length;button.textContent=f.length&&f.every(function(g){return g.el.open})?"Collapse all":"Expand all"}
function filter(){
var q=input.value.trim(),words=q.toLowerCase().split(/\\s+/).filter(Boolean),sum=0;
if(words.length&&!before)before=folds.map(function(g){return g.el.open});
groups.forEach(function(g){var n=0;g.rows.forEach(function(r){var hit=words.every(function(w){return r.text.indexOf(w)>=0});r.li.hidden=!hit;if(hit)n++});g.el.hidden=!n;g.count.textContent=n;sum+=n;if(g.fold&&words.length)g.el.open=n>0});
if(!words.length&&before){folds.forEach(function(g,i){g.el.open=before[i]});before=null}
total.textContent=sum+(sum===1?" page":" pages");
empty.hidden=sum>0;empty.textContent=sum?"":'No pages match "'+q+'".';
label()}
input.addEventListener("input",filter);
button.addEventListener("click",function(){var open=button.textContent==="Expand all";shown().forEach(function(g){g.el.open=open});label()});
folds.forEach(function(g){g.el.addEventListener("toggle",label)});
input.hidden=false;label();
addEventListener("pageshow",function(){if(input.value||before)filter()});
})();`;
