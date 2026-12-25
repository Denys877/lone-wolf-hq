/* Compatibility for older Android Telegram WebViews; no authorization changes. */
(function(){
 if(typeof AbortSignal!=="undefined"&&typeof AbortController!=="undefined"&&typeof AbortSignal.timeout!=="function"){
  Object.defineProperty(AbortSignal,"timeout",{configurable:true,writable:true,value:function(ms){var c=new AbortController();setTimeout(function(){c.abort();},ms);return c.signal;}});
 }
 if(typeof Element!=="undefined"&&!Element.prototype.replaceChildren){
  Object.defineProperty(Element.prototype,"replaceChildren",{configurable:true,writable:true,value:function(){while(this.firstChild)this.removeChild(this.firstChild);for(var i=0;i<arguments.length;i++){var n=arguments[i];this.appendChild(n&&typeof n.nodeType==="number"?n:document.createTextNode(String(n)));}}});
 }
 if(!String.prototype.replaceAll){
  Object.defineProperty(String.prototype,"replaceAll",{configurable:true,writable:true,value:function(search,replacement){if(search instanceof RegExp){if(!search.global)throw new TypeError("Global RegExp required");return String(this).replace(search,replacement);}var escaped=String(search).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return String(this).replace(new RegExp(escaped,"g"),replacement);}});
 }
 window.lwReadPreference=function(key){try{return localStorage.getItem(key);}catch(e){return null;}};
 // Android resizes the page for its keyboard. Free that space from the fixed
 // navigation; measuring the height also restores it after a Back dismissal.
 var fullHeight=0,fullWidth=0;
 function syncKeyboard(){
  if(!document.body)return;
  if(window.innerWidth!==fullWidth){fullWidth=window.innerWidth;fullHeight=0;}
  fullHeight=Math.max(fullHeight,window.innerHeight);
  var e=document.activeElement;
  var typing=!!e&&(e.tagName==="TEXTAREA"||e.tagName==="INPUT"&&!/^(checkbox|radio|range|file|button|submit)$/.test(e.type));
  document.body.classList.toggle("lw-keyboard",typing&&fullHeight-window.innerHeight>150);
 }
 if(typeof document!=="undefined"&&window.addEventListener){
  window.addEventListener("resize",syncKeyboard);
  document.addEventListener("focusin",syncKeyboard);
  document.addEventListener("focusout",function(){setTimeout(syncKeyboard,0);});
 }
})();
