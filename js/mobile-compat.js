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
})();
