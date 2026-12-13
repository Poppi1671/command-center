/* Adds a gold Open the Design Editor button to the Art Studio tab. Safe: does nothing if the tab is not showing. */
(function(){try{
function add(){var h=[].slice.call(document.querySelectorAll('#main h2')).find(function(e){return /Art Studio/.test(e.textContent)});
 if(!h||document.getElementById('gdEditorBtn'))return;
 var a=document.createElement('a');a.id='gdEditorBtn';a.href='/desk/art-editor.html';a.target='_blank';a.textContent='\uD83C\uDFA8 Open the Design Editor (layers, text, art library, 300 DPI)';
 a.style.cssText='display:inline-block;margin:8px 0 12px;padding:12px 18px;border-radius:10px;background:#C9A24E;color:#1a1408;font-weight:700;text-decoration:none';
 h.insertAdjacentElement('afterend',a)}
new MutationObserver(add).observe(document.documentElement,{childList:true,subtree:true});add();
}catch(e){}})();
