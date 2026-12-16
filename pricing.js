// 价格只由规则计算。模型可以补充有原文依据的工序，不能提交金额。
const Pricing = (() => {
  const tags = {
    basic:'基础修图',template:'套版或拼图',portrait:'人像精修',blend:'多图合成',poster:'海报排版',
    page:'网页或长图',generate:'生成一张素材',series:'生成多张素材',brand:'原创标志或品牌',
    psd:'PSD源文件',versions:'多版本',doc:'说明文档',slides:'PPT',process:'制作过程或提示词',
    research:'查找资料',replace:'更换主题或品类',resize:'重排尺寸',batch:'大批量或多套全案'
  };
  const patterns = {
    basic:/抠|扣图|白底|透明底|裁剪|尺寸|格式|调色|磨皮|换底色|去掉|删除|去除|去痘|改色|换色|美白|修图|去水印|去背景/,
    template:/换背景|拼图|拼接|模板|改字|加文字|加边框|名片|简历|替换图片/,
    portrait:/人像精修|精修.{0,4}(?:照|脸)|瘦脸|祛皱|修脸/,
    blend:/合成|蒙版|融合|光影|置入|换脸|修复老照片|老照片修复|场景搭建|精修/,
    poster:/海报|封面|图文排版|宣传单|易拉宝/,
    page:/网页|多页|整页|长图|画册|落地页|详情页/,
    generate:/画一张|生成.{0,5}(?:图|张|素材)|生图|ai\s*生成|原创插画|手绘|绘制/,
    series:/系列插画|(?:生成|画|绘制|生图)\s*(?:[2-9]|\d{2,}|[两二三四五六七八九十多])\s*张|(?:[2-9]|[两二三四五六七八九十多])张(?:原创|ai)插画/,
    brand:/(?:设计|原创|做|绘制)(?:一[个张])?(?:logo|标志|品牌)|(?:logo|品牌|标志)设计|品牌全案|\bvi\b/,
    psd:/psd|源文件|分层文件/,versions:/多版本|多个版本|[2-9两二三四五六七八九十]个?版本/,
    doc:/设计说明|说明文档|word文档|说明书|docx/,slides:/ppt|演示文稿|幻灯片/,process:/制作过程|操作过程|提示词|过程截图/,
    research:/查资料|找资料|调研|资料来源|搜集|搜图|找图/,
    replace:/换(?:个|成|为)?(?:主题|主体|品类|产品|商品|品牌)|换成|改成.{1,16}(?:同步|全套|重新生图)|更换(?:主题|品类|主体)|换品/,
    resize:/重新排版|重新布局|重排|改成长版|加长画布/,
    batch:/多套品牌|多套全案|多套vi|(?:^|\D)(?:[5-9]\d|\d{3,}|[五六七八九]十|一百)\s*张/
  };
  const kinds=['','basic','portrait','blend','poster','page'];
  const extra={psd:'PSD源文件',versions:'多版本',doc:'说明文档',slides:'PPT',process:'制作过程或提示词'};
  function positive(text){
    return text.toLowerCase().split(/[，,。；;、\n]|但是|但要|只要|只需|改为/).map(x=>
      x.replace(/(?:不用|无需|不要|不需要)(?:ai|ai生成|生成)(?:[0-9一二两三四五六七八九十]*张)?(?:插画|素材|图片)?/g,'')
       .replace(/(?:psd|ppt|logo|说明文档|插画|源文件)(?:已做好|我提供|不用动|不需要|不改|不动|保持不变)/g,'')
       .replace(/(?:不需要|不做|不用|不要|无需|不含|不加|不改|不提供|保留原|已有|我提供|自带|已提供|不重新|免做)(?:再|做|额外|任何|出|给|生成的)?\s*(?:原来的|现成的)?(?:ai生成|ai生图|生成素材|ai|插画|生图|设计说明|说明文档|品牌|logo|psd|ppt|源文件|海报|精修|网页|调色|蒙版|排版|合成|查资料|调研|图片|照片|图|换主题|换品类|多版本|提示词|制作过程|尺寸|光影|生成|重排|换背景|分层|改尺寸|瘦脸|磨皮|裁剪|重做)?/g,'')
    ).join('，');
  }
  // Ordinary jobs only. Prices below are shop decisions, not marketplace averages.
  // name, minimum tier, affirmative scope, follow-up
  const services={
    simple:['单图基础处理',1,/尺寸调整|改尺寸|去痘|裁剪|基础调色|去杂物|去路人/,'标出修改位置、需保留的区域及输出尺寸。'],
    id:['证件照换底 / 排版',1,/证件照|一寸照|二寸照|报名照/,'请注明像素、底色、文件大小限制和是否需要冲印排版。'],
    cutout:['发丝 / 透明物抠图',3,/发丝[级抠]|抠发丝|抠毛发|透明物|玻璃抠图|复杂抠图|毛发抠图/,'请提供清晰原图，确认边缘、透明度和阴影是否保留。'],
    portrait:['人像精修',3,/人像精修|婚纱精修|精修婚纱|精修合照|精修人像|全身塑形|(?:双|单|[一二两三四五六七八九十\d])人精修|精修(?:双|单|[一二两三四五六七八九十\d])人/,'请列出要修的人数、脸部与身形调整程度。'],
    restore:['老照片轻修 / 上色',2,/老照片|老相片|修复划痕|照片修复|黑白上色/,'请确认是否上色，并提供能看清五官的原图。'],
    repair:['破损补全 / 五官重建',5,/严重破损|大面积缺失|五官重建|面部缺失|补全五官|撕裂修复/,'缺失细节需要推测，请先确认能否接受近似还原。'],
    color:['同款商品换色',1,/换色|产品改色|商品改色|衣服改色|改成.{0,4}颜色|sku改色/,'请给出色号或色卡，注明要换色的区域和成品颜色数。'],
    white:['商品白底主图',2,/白底主图|电商白底|商品白底|产品白底|白底商品图/,'请注明平台尺寸、商品占比、是否保留投影。'],
    scene:['商品场景 / 广告合成',4,/场景图|场景合成|广告合成|商品合成|产品合成|电商精修|商品精修|产品精修/,'请确认场景、透视、光照方向，包装和标识哪些不能改。'],
    social:['海报 / 封面 / 直播贴片',3,/朋友圈海报|直播贴片|直播间贴片|公众号封面|卖点图|电商主图|宣传海报/,'请提供定稿文案、尺寸、参考风格和主要卖点。'],
    page:['详情页 / 网页长图',4,/详情页|长图设计|网页设计|网页首页/,'请注明分屏数、模块顺序、画布宽度和文案是否齐全。'],
    composite:['创意合成 / 光影重构',4,/光影重构|创意合成|复杂合成|换装合成/,'请注明每份素材的用途及需要重建的光影和遮挡。']
  };
  function regular(r,text,current){
    const chosen=Object.hasOwn(services,r.service)?r.service:null;
    const matches=Object.keys(services).filter(k=>services[k][2].test(text));
    if(chosen)matches.unshift(chosen);
    const key=matches.sort((a,b)=>services[b][1]-services[a][1])[0];
    const [label,min,,hint]=services[key]||['',1,null,''];
    const numbers={'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
    const num=word=>numbers[word]||Number(word)||1;
    const peopleMatch=text.match(/(?:只修|需要修|只精修|精修其中)([1-9]\d?|[一二两三四五六七八九十双])个?人/)||text.match(/([1-9]\d?|[一二两三四五六七八九十双])(?:个)?人/);
    const people=key==='portrait'?(+r.people||num(peopleMatch?.[1]==='双'?2:peopleMatch?.[1])):1;
    const variants=text.match(/(?:换成|改成|出|做|共|给|换|需要)?\s*([1-9]\d?|[一二两三四五六七八九十])(?:个|种|款)?(?:颜色|色款|配色|色图|色版本|色(?!调)|尺寸版本)/);
    const outputs=+r.outputs||num(variants?.[1]);
    const separate=r.outputMode==='independent'&&+r.outputs>1;
    const review=separate||outputs>6||people>4||/整店装修|全店装修|主图套装|整套详情页|多款商品|多套海报|批量精修|无限修改|改到满意|(?:[6-9]|[1-9]\d+|[六七八九十])屏/.test(text);
    const base=Math.max(current,min);
    const extras=outputs-1+people-1;
    const manual=review||base+extras>6;
    const lines=[];
    if(label)lines.push(label);
    if(key==='portrait')lines.push(people+' 人精修');
    if(outputs>1)lines.push((separate?'独立设计 ':'同版衍生 ')+outputs+' 张成品');
    const why=[];
    if(min>current)why.push(label+'按 '+(10+min*5)+' 元起评估');
    if(people>1)why.push('多修 '+(people-1)+' 人加 '+(people-1)*5+' 元');
    if(outputs>1)why.push('同版多出 '+(outputs-1)+' 张加 '+(outputs-1)*5+' 元');
    return {key,label,summary:lines.join(' · '),hint,manual,tier:Math.min(6,base+extras),
      reason:manual?'多款独立设计、批量或超出单笔六档范围，需确认工作量后议价。':why.length?why.join('，')+'。':''};
  }
  function inspect(r, facts=[]){
    const raw=r.description+'，'+r.detailRequirements;
    const student=r.usage==='课程作业'||r.usage==='高要求竞赛';
    const competition=r.usage==='高要求竞赛';
    const text=positive(raw.replace(/(?:避免|禁止|杜绝)(?:简单)?(?:拼贴|拼图|模板化|套模板|和)+(?:设计)?/g,'')).replace(/(?:不|无需|不用|不要)(?:做|重新|额外)?(?:ai)?(?:生成|生图|排版|合成|精修|调研|加字|换背景)/g,'');
    const found=new Set(Object.keys(patterns).filter(k=>patterns[k].test(text)));
    for(const {tag,evidence} of facts){
      if(Object.hasOwn(tags,tag) && typeof evidence==='string' && evidence.trim().length>=2 &&
         text.includes(evidence.trim().toLowerCase())) found.add(tag);
    }
    if(r.kind) found.add(kinds[r.kind]);
    const has=k=>found.has(k);
    const deliverables=[...r.deliverables];
    for(const [k,label] of Object.entries(extra)){
      if(has(k)&&!deliverables.includes(label)) deliverables.push(label);
      if(deliverables.includes(label)) found.add(k);
    }
    if(r.needResearch) found.add('research');
    if(/(?:现有|已有|原有|已做好的?|原来[的那张]*)(?:海报|网页|长图|封面)/.test(text)&&/改字|改[个下]?(?:日期|文字|标题)|替换图片/.test(text)&&!has('resize')&&!has('replace')&&!r.kind){
      found.delete('poster');found.delete('page');found.add('template');
    }
    const conflict=['0','1'].includes(r.creation)&&(has('generate')||has('series')||has('brand'));
    if(r.creation!=='auto'||r.needAIGenerate) {
      for(const k of ['generate','series','brand']) found.delete(k);
      if(r.needAIGenerate)found.add(r.aiCount>=2?'series':'generate');
      if(r.creation==='3')found.add('brand');
    }
    if(has('series')) found.delete('generate');
    if(has('portrait')&&!/合成|蒙版|融合/.test(text)&&r.kind!==3) found.delete('blend');
    const match=raw.match(/(?:提供|已有|用|素材|共)?\s*(\d{1,4})\s*张(?:素材|照片|原图|图片)/);
    if(has('replace') && /换成(?:白底|透明底|蓝底|红底|纯色|白色|黑色)/.test(text))found.delete('replace');
    const count=Math.max(r.imageCount,Number(match?.[1]||0));
    const A=count>=7?3:count>=4?2:count>=2?1:0;
    const B=has('portrait')||has('blend')?3:has('page')||has('poster')||has('template')||has('resize')||/排版/.test(text)?2:has('basic')?1:0;
    const C=has('series')||has('brand')?3:has('generate')?2:r.creation==='1'?1:0;
    const D=r.layout!=='auto'?+r.layout:has('page')||/参考线|网格/.test(text)?3:
       has('poster')||has('resize')||/多区块|文字层级|两栏|三栏/.test(text)?2:/居中/.test(text)?1:0;
    const E=has('versions')||has('doc')||has('slides')||has('process')?3:has('psd')?2:deliverables.includes('额外格式')?1:0;
    const F=Math.max(r.revisions,has('research')?2:0);
    const supporting=['doc','slides','process','versions'].filter(has).length;
    const rebuild=has('replace')&&((C>=2||has('resize'))&&supporting>=1||supporting>=2);
    const suite=(has('page')||has('poster')||has('brand'))&&
      (supporting>=2 || (E===3 && (C>=2||has('psd')||has('research'))));
    // 两类全案历史负担较高。其余起步档按服务范围设置，后续用实际订单校准。
    const [floor,why]=rebuild?[6,'更换主体并重做素材及配套文件，按新增全案估价']:
      suite?[6,'主视觉与多项配套文件需同步交付']:
      C===3&&(B>=2||D>=2)?[5,'原创视觉与设计合成']:
      has('page')||has('resize')?[4,'整页设计或重新布局']:
      has('poster')||has('portrait')||has('blend')||C>=2?[3,'精修、合成、图文排版或原创制作']:
      has('template')||has('psd')?[2,'套版、拼图或分层交付']:[1,''];
    const category=rebuild?'跨文件换主题':suite?'整套设计':
      tags[['page','poster','portrait','blend','resize','brand','series','generate','template','basic'].find(has)]||'其他修图';
    const score=A+B+C+D+E+F;
    const raised=[2,5,8,11,14].includes(score)&&(C>=2||E>=2);
    const fromScore=Math.min(6,1+Math.floor(score/3)+Number(raised));
    let tier=Math.max(floor,fromScore);
    let reason=(floor>fromScore||floor===6)?why+'，最低第 '+floor+' 档。':
      raised?'分数位于档位上限，因原创、源文件或整套交付上调一档。':'按六项总分匹配档次。';
    // 学生单按实际交付组合分档。课程说明长度、教学目标和关键词数量不单独加价。
    if(student){
      const extended=rebuild||supporting>=2||
        ((has('page')||has('poster')||has('brand'))&&supporting>0&&(C>=2||has('psd')||has('research')))||
        (C===3&&(D>=2||B===3))||(A===3&&B===3&&D>=2);
      const standard=B>=2||C>=2||D>=2||E>=2||A>=2||F>=2||has('resize')||has('replace');
      tier=competition?4:extended?3:standard?2:1;
      reason=competition?'已选高要求竞赛，按参赛作品定价。':
        extended?'课程作品包含多项配套交付或复杂制作，按综合作业计价。':
        standard?'排版、合成或分层交付按常规作业计价。':'基础修图按简单作业计价。';
    }
    const ordinary=student?null:regular(r,text,tier);
    if(ordinary){
      tier=ordinary.tier;
      reason=ordinary.reason||reason;
    }
    return {ordinary,student,competition,breakdown:{A,B,C,D,E,F},score,tier,raised:!student&&raised&&floor<=fromScore,category:!suite&&!rebuild&&ordinary?.label?ordinary.label:category,reason,
      large:count+r.aiCount>=50||has('batch')||!!ordinary?.manual,deliverables,conflict,rebuild,suite,
      tasks:[...found].map(k=>tags[k]),count};
  }
  return {inspect,tags,services};
})();
if(typeof module!=='undefined') module.exports=Pricing;
