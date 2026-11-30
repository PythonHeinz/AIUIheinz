var U={openrouter:'https://openrouter.ai/api/v1/models',
groq:'https://api.groq.com/openai/v1/models',
mistral:'https://api.mistral.ai/v1/models',
google:'https://generativelanguage.googleapis.com/v1beta/models',
ollamaCloud:'https://ollama.com/api/tags'};
document.getElementById('go').onclick=function(){
  var o=document.getElementById('o');o.textContent='';
  Object.keys(U).forEach(function(k){
    var c=new AbortController();setTimeout(function(){c.abort()},8000);
    fetch(U[k],{signal:c.signal}).then(function(x){o.append(k+': erreichbar, HTTP '+x.status+'\n')})
    .catch(function(e){o.append(k+': '+e.name+' (blockiert, Zeitüberschreitung oder offline)\n')});
  });
};
