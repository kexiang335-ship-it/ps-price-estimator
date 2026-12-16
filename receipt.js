// 在浏览器内生成 PNG，完全使用本地字体和图形，避免将订单传给截图服务。
const Receipt=(()=>{
  const el=id=>document.getElementById(id);
  const compact=(s,limit)=>{
    const a=Array.from(String(s||'').trim().replace(/\s+/g,' '));
    return a.length<=limit?a.join(''):a.slice(0,limit-1).join('')+'…';
  };
  function titleFor(r,q){
    const text=r.description.trim();
    const named=text.match(/(?:设计题目|作品名称|项目名称|课题名称)\s*[：:]\s*([^\n。；]{2,34})/);
    if(named)return named[1].trim();
    if(text.length<=28)return text;
    const topic=text.match(/[\u4e00-\u9fa5A-Za-z0-9]{2,12}(?:宣传网页首页|推广网页|网页首页|宣传海报|主题海报|活动海报|详情页)/);
    if(topic)return compact(topic[0].replace(/^.*(?:的|一个|一幅|完成|设计|一张|绘制|制作|具有)/,''),26);
    const quote=text.match(/[《「“]([^》」”\n]{2,22})[》」”]/);
    if(quote)return quote[1]+' · '+q.category;
    if(q.breakdown.D===3)return '网页视觉设计';
    return q.category+' · '+r.usage;
  }
  const money=n=>'¥'+n;
  function render({input:r,result:q,time},title){
    const canvas=document.createElement('canvas');
    const c=canvas.getContext('2d');
    const green='#0e493e',ink='#162f2b',gray='#58716b',mint='#c7f49b';
    const font=(size,bold=false)=>{c.font=(bold?'bold ':'')+size+'px "Microsoft YaHei","PingFang SC",sans-serif'};
    function wrap(s,w,size,bold=false){
      font(size,bold);
      let line='',lines=[];
      for(const ch of Array.from(s)){
        if(line&&c.measureText(line+ch).width>w){
          if(/[，、。；！：）]/.test(ch)){
            const parts=Array.from(line),tail=parts.pop();
            lines.push(parts.join(''));line=tail;
          }else{lines.push(line);line=''}
        }
        line+=ch;
      }
      if(lines.length && Array.from(line).length<5){
        const prev=lines.at(-1);
        const split=Math.max(prev.lastIndexOf('、'),prev.lastIndexOf('，'));
        if(split>=Math.floor(prev.length/2)&&c.measureText(prev.slice(split+1)+line).width<=w){
          lines[lines.length-1]=prev.slice(0,split+1);
          line=prev.slice(split+1)+line;
        }
      }
      return [...lines,line];
    }
    const deliverables=[r.format==='按需导出'?'成品图':r.format,...q.deliverables.slice(1)];
    const scope=[q.category,r.aiCount?'AI 生成 '+r.aiCount+' 张':'',r.needResearch?'查找资料':''].filter(Boolean);
    const rows=[
      ['项目内容',scope.join(' · ')],
      ['服务范围',q.ordinary?.summary&&q.ordinary.summary!==q.category?q.ordinary.summary:''],
      ['尺寸 / 素材',compact(r.size||'尺寸待确认',42).replace(/(\d)\s*[*xX]\s*(?=\d)/g,'$1 × ')+'  ·  '+q.count+' 张素材'],
      ['交付文件',deliverables.join('、')],
      ['交付时间',r.urgent===10?'当天交付，需确认档期':r.urgent===5?'次日内交付，需确认档期':'常规交付，时间另约'],
      ['细节要求',compact(r.detailRequirements||'待补充，重做费用见下方',82)],
      ['风格',compact(r.styleText,40)],
      ['保留内容',compact(r.protect,48)],
      ['参考说明',compact(r.reference,40)]
    ].filter(([,s])=>s).map(([label,s])=>[label,wrap(s,364,16)]);
    const terms=[
      '含 1 轮小改，之后每轮 +5 元。漏做已约定内容免费修正。',
      q.rework_rule,
      '新增需求另行报价。'+(r.usage==='商用推广'?'商用授权另议。':''),
      ...(q.conflict?['请先核对原创素材的制作方式。']:[])
    ].flatMap(t=>wrap(t,436,15));
    const titleLines=wrap(title,472,24,true);
    const rowHeight=rows.reduce((h,[,lines])=>h+lines.length*25+15,0);
    const head=200+titleLines.length*33, boxH=66+terms.length*24;
    const height=head+rowHeight+boxH+94;
    canvas.width=1080;canvas.height=height*2;c.scale(2,2);
    function rect(x,y,w,h,color,r=0){
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    }
    function put(t,x,y,size,color=ink,bold=false,align='left'){
      font(size,bold);c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y);
    }
    rect(0,0,540,height,'#fcfdfb');
    rect(0,0,540,head,green);
    c.save();c.beginPath();c.rect(0,0,540,head);c.clip();
    c.strokeStyle='#276354';c.lineWidth=1.5;
    for(let i=0;i<6;i++){c.beginPath();c.arc(529,206,55+i*15,0,Math.PI*2);c.stroke()}
    c.restore();
    put('RuiVision',32,39,20,'#ffffff',true);
    put('PS 报价单',141,38,15,'#c3ded1');
    const date=new Date(time);
    const dateStr=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(x=>String(x).padStart(2,'0')).join('.');
    put(dateStr,507,38,14,'#c3ded1',false,'right');
    titleLines.forEach((line,i)=>put(line,32,87+i*33,24,'#ffffff',true));
    const y=head-58;
    put(q.large?'单独议价':money(q.final_price),30,y,q.large?32:50,mint,true);
    const badge=r.usage||'普通报价';
    font(15,true);const bw=c.measureText(badge).width+26;
    rect(508-bw,y-28,bw,34,'#dff5e7',17);
    put(badge,508-bw/2,y-5,15,green,true,'center');
    put(q.large?'请确认工作量和交付范围后再定价':'预估总价   /   基础价 '+money(q.base_price)+'   +   加急费 '+money(r.urgent),32,head-23,15,'#d3eee1');
    let top=head+18;
    for(const [label,lines] of rows){
      put(label,32,top+20,15,gray);
      lines.forEach((s,i)=>put(s,140,top+20+i*25,16,ink));
      top+=lines.length*25+15;
      rect(32,top-7,476,1,'#e4ece6');
    }
    top+=11;
    rect(32,top,476,boxH,'#eaf4ed',12);
    put('修改与重做',50,top+30,16,green,true);
    terms.forEach((s,i)=>put(s,50,top+58+i*24,15,ink));
    put('本单为需求摘要，完整要求与费用请在闲鱼确认后再开工。',32,height-25,14,gray);
    return canvas.toDataURL('image/png');
  }
  function preview(item,onTitle){
    const title=el('imageTitle'),img=el('quoteImage'),download=el('download');
    const fallback=titleFor(item.input,item.result)||item.result.category;
    title.value=item.imageTitle||fallback;
    const update=()=>{
      const name=compact(title.value,36)||fallback;
      const url=render(item,name);
      img.src=url;
      download.href=url;
      download.download='PS报价单-'+name.replace(/[\\/:*?"<>|]/g,'-')+'.png';
    };
    update();
    title.oninput=update;
    title.onchange=()=>onTitle(title.value.trim());
    el('copyImage').onclick=async()=>{
      try{
        const data=atob(img.src.split(',')[1]);
        const blob=new Blob([Uint8Array.from(data,c=>c.charCodeAt(0))],{type:'image/png'});
        await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
        el('copyStatus').textContent='报价图片已复制。';
      }catch{el('copyStatus').textContent='请点“保存 PNG 图片”或长按预览图保存。'}
    };
  }
  return {preview};
})();
