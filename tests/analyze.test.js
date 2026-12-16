const test=require('node:test');
const assert=require('node:assert/strict');
const handler=require('../api/analyze.js');
const jpeg={type:'jpg',role:'unknown',data:Buffer.from('ffd8ffe000104a46494600010100ffd9','hex').toString('base64')};
const pdf={type:'pdf',role:'brief',data:Buffer.from('%PDF-1.7\n123\n%%EOF').toString('base64')};
async function send(files,options={}){
 const response={setHeader(){},status(code){this.code=code;return this},json(data){this.data=data}};
 const req={method:'POST',body:{description:'',detailRequirements:'',files},headers:{'content-type':'application/json'},...options};
 await handler(req,response);
 return response;
}
test('附件识别仅接收明确格式，纯图片不需要文字输入',async t=>{
 const old=global.fetch,key=process.env.DEEPSEEK_API_KEY;
 t.after(()=>{global.fetch=old;if(key===undefined)delete process.env.DEEPSEEK_API_KEY;else process.env.DEEPSEEK_API_KEY=key});
 delete process.env.DEEPSEEK_API_KEY;
 assert.equal((await send([jpeg])).code,503);
 process.env.DEEPSEEK_API_KEY='mock-not-a-key';
 const calls=[];
 let reply={observed:'杯子特写',request:'',details:'',questions:[]};
 global.fetch=async(url,init)=>{
   calls.push({url,init});
   if(init.method==='DELETE')return {ok:true};
   if(url.endsWith('/files'))return {ok:true,json:async()=>({id:'file-api-123'})};
   return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(reply)}}]})};
 };
 assert.equal((await send([],{method:'GET'})).data.available,true);
 assert.equal((await send([],{method:'PUT'})).code,405);
 assert.equal((await send([jpeg],{headers:{'sec-fetch-site':'cross-site'}})).code,403);
 for(const [i,files] of [[],[...Array(5).fill(jpeg)],[{...jpeg,data:'https://example.org/a.jpeg'}],[{...jpeg,type:'pdf'}],
   [{...jpeg,role:'admin'}],[{type:'txt',role:'brief',data:'x'.repeat(12001)}],[pdf,pdf,pdf],[{...pdf,data:pdf.data.repeat(150000)}]].entries()){
   assert.equal((await send(files,{socket:{remoteAddress:'test'+i}})).code,400);
 }
 assert.equal(calls.length,0);
 const response=await send([jpeg]);
 assert.equal(response.code,200);
 assert.equal(response.data.request,'');
 assert.equal(response.data.questions.length,1);
 const sent=JSON.parse(calls[0].init.body);
 assert.equal(sent.messages[1].content[2].image_url.url,'data:image/jpeg;base64,'+jpeg.data);
 assert.equal(sent.model,process.env.DEEPSEEK_VISION_MODEL||'deepseek-flash');
 reply={observed:'商品及要求',request:'白底抠图',details:'保留投影',questions:[],price:1};
 const mixed=await send([pdf,jpeg,{role:'brief',type:'txt',data:'保留投影'}]);
 assert.equal(mixed.code,200);assert.equal(mixed.data.price,undefined);
 assert.equal(calls[1].init.body.get('purpose'),'rich_layout_recognition');
 assert.equal(calls[1].init.body.get('expires_after[seconds]'),'3600');
 assert.equal(JSON.parse(calls[2].init.body).messages[1].content[2].file_id,'file-api-123');
 assert.equal(calls[3].init.method,'DELETE');
 reply={price:40};
 assert.equal((await send([pdf])).code,502);
 assert.equal(calls.at(-1).init.method,'DELETE');
 global.fetch=async()=>{throw Error('offline')};
 assert.equal((await send([jpeg])).code,502);
 assert.equal((await send([pdf])).data.error,'document');
 assert.equal((await send([jpeg])).code,429);
});
