// Files and unconfirmed AI responses live only in this page's memory.
(()=>{
  const get=id=>document.getElementById(id);
  get('attachments').innerHTML=`<div id="dropZone">
<div id="pickActions">
<button type="button" id="pick"><svg viewBox="0 0 24 24"><path d="M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/></svg>添加图片或文件</button>
<button type="button" id="snap"><svg viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg>拍照</button></div>
<input hidden type="file" multiple id="files" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.ppt,.pptx,.txt">
<input hidden type="file" id="camera" accept="image/*" capture="environment">
<p class="mini">可先选照片、截图或任务书，支持拖放和粘贴图片。</p>
<small>JPG / PNG / WebP / PDF / Word / PPT / TXT · 最多 4 份</small></div>
<div id="fileList"></div><p id="fileError" class="warn" role="alert"></p>
<div id="attachTools" hidden>
<p id="visionInfo" role="status"></p>
<div class="actionLine"><button type="button" id="runVision" hidden>用 DeepSeek 分析附件</button><button type="button" id="manualImport" hidden>导入 TXT 文字</button><button type="button" id="clearFiles" class="link">清空附件</button></div>
<p id="visionPrivacy" class="mini" hidden>点击分析即同意将选中的图片、文件、需求描述和细节发给 DeepSeek。请先遮盖隐私。文档分析结束后请求删除，并设置 1 小时过期。</p>
<p id="visionMsg" class="warn" role="status"></p>
<div id="visionResponse" hidden>
<b>识别结果</b><p id="observed"></p>
<div id="questionsBlock"><p><b>请确认</b></p><ul id="questions"></ul></div>
<label>需求草稿<textarea rows="3" id="draftRequest" maxlength="2400" placeholder="例如，把照片中的杯子抠出来，换成纯白背景"></textarea></label>
<label>细节草稿<textarea rows="2" id="draftDetails" maxlength="1600" placeholder="如保留阴影，不改包装文字"></textarea></label>
<p class="mini">核对后追加到下方表单。未说明的要求请自行补充，已填写的文字会保留。</p>
<div class="actionLine"><button type="button" id="applyDraft">确认并填入需求</button><button type="button" id="discardDraft" class="link">放弃草稿</button></div>
</div>
<details id="manualHelp"><summary>直接选想要的效果</summary><div id="shortcuts"></div><p class="mini">点选后可在下方修改。参考图和任务书不自动计入素材数量。</p></details>
</div>`;
  const api='/api/analyze';
  const roles={unknown:'用途不确定',source:'要处理的原图',reference:'参考效果',brief:'要求 / 任务书'};
  const items=[];
  let available=false, reading=false, request=null, version=0;
  const message=(id,text)=>get(id).textContent=text;
  const msg=text=>message('visionMsg',text);
  const button=(name,fn)=>{
    const el=document.createElement('button');el.type='button';el.textContent=name;el.onclick=fn;
    return el;
  };
  const pretty=n=>n<1e6?Math.ceil(n/1000)+' KB':(n/1e6).toFixed(1)+' MB';
  function discard(){
    request?.abort();request=null;
    get('visionResponse').hidden=true;
    get('draftRequest').value=get('draftDetails').value='';
    message('observed','');get('questions').replaceChildren();msg('');
    get('runVision').disabled=reading;
    message('runVision','用 DeepSeek 分析附件');
  }
  function status(){
    get('attachTools').hidden=!items.length;
    get('runVision').hidden=get('visionPrivacy').hidden=!available;
    get('manualImport').hidden=!items.some(f=>f.type==='txt');
    get('runVision').disabled=reading||!!request;
    message('visionInfo',available?'可只传附件，确认识别草稿后再报价。原件需另发给卖家。':'附件仅在本机预览，AI 识别尚未连接。可选下方效果或直接填写需求。');
    get('manualHelp').open=!available;
  }
  async function capability(){
    if(!/^https?:$/.test(location.protocol))return;
    try{
      const res=await fetch(api,{cache:'no-store',signal:AbortSignal.timeout(7000)});
      available=res.ok && (await res.json()).available===true;
    }catch{available=false}
    status();
  }
  function draw(){
    const list=get('fileList');list.replaceChildren();
    items.forEach((f,i)=>{
      const row=document.createElement('div');row.className='file';
      const icon=document.createElement(f.type==='jpg'?'img':'span');
      if(f.type==='jpg'){icon.src=f.preview;icon.alt='图片预览 '+(i+1)}
      else{icon.className='symbol';icon.textContent=f.type.toUpperCase()}
      const text=document.createElement('div'),name=document.createElement('b'),meta=document.createElement('small');
      name.title=name.textContent=f.name;
      meta.textContent=(f.sizeText||'')+pretty(f.size);
      text.append(name,meta);
      const select=document.createElement('select');select.setAttribute('aria-label','附件 '+(i+1)+' 的用途');
      for(const [k,v] of Object.entries(roles))select.add(new Option(v,k));
      select.value=f.role;
      select.onchange=()=>{discard();f.role=select.value};
      const remove=button('×',()=>{discard();items.splice(items.indexOf(f),1);message('fileError','');draw()});
      remove.setAttribute('aria-label','移除 '+f.name);remove.className='remove';
      row.append(icon,text,select,remove);list.append(row);
    });
    status();
  }
  function clear(){
    version++;items.length=0;reading=false;discard();draw();message('fileError','');
    get('files').value=get('camera').value='';
  }
  async function photo(file){
    const pic=new Image(),url=URL.createObjectURL(file);
    try{
      pic.src=url;
      try{await pic.decode()}catch{throw Error('照片无法读取，请转为 JPG 或 PNG')}
      const w=pic.naturalWidth,h=pic.naturalHeight;
      if(!w||!h||w*h>60000000)throw Error('图片尺寸过大，请先缩小');
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d',{alpha:false});
      let ratio=Math.min(1,2304/Math.max(w,h)),preview;
      for(let i=0;i<6;i++){
        canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
        ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height);
        preview=canvas.toDataURL('image/jpeg',i===0?.9:.82);
        if(preview.length<865000&&preview.startsWith('data:image/jpeg;base64,'))return {type:'jpg',preview,
          data:preview.split(',')[1],role:'unknown',sizeText:w+' × '+h+' · '};
        ratio*=.8;
      }
      throw Error('图片过大，请缩小后重试');
    }finally{URL.revokeObjectURL(url)}
  }
  async function read(file){
    const ext=file.name.split('.').pop().toLowerCase();
    if(!file.size)throw Error('文件为空');
    if(file.size>20000000)throw Error('请选 20 MB 以内的图片或 2 MB 以内的文档');
    if(['jpg','jpeg','png','webp'].includes(ext)||/^image\/(png|jpeg|webp)$/.test(file.type)){
      const sig=new Uint8Array(await file.slice(0,12).arrayBuffer());
      const code=String.fromCharCode(...sig);
      if(!((sig[0]===255&&sig[1]===216&&sig[2]===255)||code.startsWith('\x89PNG\r\n\x1a\n')||
        (code.startsWith('RIFF')&&code.slice(8)==='WEBP')))throw Error('图片格式不符，请另存为 JPG、PNG 或 WebP');
      return photo(file);
    }
    if(!['pdf','doc','docx','ppt','pptx','txt'].includes(ext))throw Error('暂不支持该格式，请转成 JPG、PNG 或 PDF');
    if(file.size>2000000)throw Error('单份文档最多 2 MB，可改传关键页照片');
    if(ext==='txt'){
      const data=await file.text();
      if(!data.trim()||data.includes('\uFFFD')||data.includes('\0')||data.length>12000)throw Error('请使用 1–12000 字的 UTF-8 文本');
      return {type:'txt',data,role:'brief'};
    }
    if(items.filter(f=>f.bufferDoc).length>=2)throw Error('最多 2 份 Word、PPT 或 PDF');
    const data=await new Promise((ok,bad)=>{
      const reader=new FileReader();
      reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=()=>bad(Error('文档无法读取'));
      reader.readAsDataURL(file);
    });
    const sig=atob(data.slice(0,16));
    if(!(ext==='pdf'?sig.startsWith('%PDF-'):ext.endsWith('x')?sig.startsWith('PK\x03\x04'):sig.startsWith('\xd0\xcf\x11\xe0')))throw Error('文档格式不符，请重新导出文件');
    return {type:ext,data,role:'brief',bufferDoc:true};
  }
  async function add(files){
    if(!files.length)return;
    if(reading){message('fileError','正在读取，请稍后再添加。');return}
    const token=++version;
    reading=true;discard();message('fileError','正在读取附件…');
    const errors=[];
    for(const file of files){
      if(items.length>=4){errors.push('一次最多 4 份附件，请移除后再添加。');break}
      try{
        const f=await read(file);
        if(token!==version)return;
        const size=[...items,f].reduce((n,x)=>n+(x.type==='txt'?0:x.data.length),0);
        if(size>3780000)throw Error('附件合计过大，请减少文件或改传关键页');
        items.push({...f,name:file.name,size:file.size});
      }catch(e){errors.push(file.name+'：'+e.message)}
      if(token!==version)return;
    }
    reading=false;message('fileError',errors.join('\n'));draw();
  }
  get('pick').onclick=()=>get('files').click();
  get('snap').onclick=()=>get('camera').click();
  for(const input of [get('files'),get('camera')]){
    input.onchange=()=>{const list=Array.from(input.files);input.value='';add(list)};
  }
  const zone=get('dropZone');
  zone.ondragover=e=>{e.preventDefault();zone.classList.add('hover')};
  zone.ondragleave=()=>zone.classList.remove('hover');
  zone.ondrop=e=>{e.preventDefault();zone.classList.remove('hover');add(Array.from(e.dataTransfer.files))};
  document.addEventListener('paste',e=>{
    if(get('modal').open)return;
    const files=Array.from(e.clipboardData?.files||[]);
    if(files.length){e.preventDefault();add(files)}
  });
  get('brief').addEventListener('reset',clear);
  get('clearFiles').onclick=clear;
  get('discardDraft').onclick=discard;
  for(const id of ['description','detailRequirements'])get(id).addEventListener('input',()=>{
    if(request||!get('visionResponse').hidden){discard();msg('文字已更新，请重新分析。')}
  });
  function apply(description,details=''){
    const merge=(id,v)=>[get(id).value.trim(),v.trim()].filter((s,i,a)=>s&&a.indexOf(s)===i).join('\n');
    const d=merge('description',description),t=merge('detailRequirements',details);
    if(!d){msg('请先说明要改什么，可点下方常用效果。');get('draftRequest').focus();return}
    if(d.length>12000||t.length>1600){msg('追加后超出字数上限，请先精简表单或草稿。');return}
    get('description').value=d;get('detailRequirements').value=t;
    const n=items.filter(f=>f.role==='source'&&f.type==='jpg').length;
    if(n>+get('imageCount').value)get('imageCount').value=n;
    discard();
    get('description').dispatchEvent(new Event('input',{bubbles:true}));
    msg('已填入下方表单，请核对需求、素材数量和交付要求。');
    get('description').scrollIntoView({block:'center'});
  }
  for(const effect of ['抠图换白底','去背景，导出透明底 PNG','调整照片亮度和色彩','人像精修','参考图片做海报排版','多图合成']){
    get('shortcuts').append(button(effect,()=>apply(effect)));
  }
  get('manualImport').onclick=()=>apply(items.filter(x=>x.type==='txt').map(x=>x.data).join('\n'));
  get('applyDraft').onclick=()=>apply(get('draftRequest').value,get('draftDetails').value);
  get('runVision').onclick=async()=>{
    if(request||reading||!available||!items.length)return;
    discard();
    const ctrl=request=new AbortController(),timer=setTimeout(()=>ctrl.abort(),58000);
    const files=items.map(({type,role,data})=>({type,role,data}));
    get('runVision').disabled=true;message('runVision','正在分析…');
    try{
      const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},signal:ctrl.signal,
        body:JSON.stringify({files,description:get('description').value.trim(),detailRequirements:get('detailRequirements').value.trim()})});
      if(request!==ctrl)return;
      if(response.status===429)throw Error('请求过于频繁，请稍后重试。');
      if(response.status===413)throw Error('附件过大，请减少附件数量。');
      const result=await response.json();
      if(request!==ctrl)return;
      if(!response.ok){
        if(result.error==='document')throw Error('文档解析失败，请检查是否加密，或改传关键页照片。');
        if(result.error==='invalid')throw Error('附件未通过格式检查，请重新选择。');
        throw Error('暂时无法分析，请重试或手动填写。');
      }
      if(typeof result.observed!=='string'||typeof result.request!=='string'||typeof result.details!=='string'||!Array.isArray(result.questions))throw Error('没有获得可用结果，请重试。');
      message('observed',result.observed);
      get('questionsBlock').hidden=!result.questions.length;
      get('questions').replaceChildren(...result.questions.map(s=>{
        const li=document.createElement('li');li.textContent=s;return li;
      }));
      get('draftRequest').value=result.request;get('draftDetails').value=result.details;
      get('visionResponse').hidden=false;
      get('visionResponse').scrollIntoView({block:'nearest'});
    }catch(e){
      if(request===ctrl)msg(ctrl.signal.aborted?'分析超时，请改传关键页或稍后重试。':e.name==='Error'?e.message:'网络异常，可手动填写或重试。');
    }finally{
      clearTimeout(timer);
      if(request===ctrl){request=null;get('runVision').disabled=false;message('runVision','重新分析附件')}
    }
  };
  capability();
})();
