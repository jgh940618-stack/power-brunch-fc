import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
const app=express();
app.use(express.json({limit:'80kb'}));
const origins=(process.env.ALLOWED_ORIGINS||'https://jgh940618-stack.github.io').split(',').map(x=>x.trim());
app.use(cors({origin:(origin,cb)=>cb(null,!origin||origins.includes(origin))}));
const ai=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
const model=process.env.OPENAI_MODEL||'gpt-4.1-mini';
const ipHits=new Map();
app.use('/api',(req,res,next)=>{const key=req.ip||'unknown',now=Date.now(),v=ipHits.get(key)||[];const recent=v.filter(t=>now-t<60000);if(recent.length>=15)return res.status(429).json({error:'잠시 후 다시 시도해 주세요.'});recent.push(now);ipHits.set(key,recent);next()});
const base='너는 한국 보험설계사 신입 교육 시뮬레이터 BRANCH다. 사용자는 FC 역할이다. 실제 사람처럼 반응하되 주어진 고객 상황과 앞선 대화의 맥락을 지켜라. 상담의 목적은 고객의 의사결정을 돕는 것이지 계약을 강요하는 것이 아니다. 투자 수익, 보험금 지급, 수입을 보장하지 마라. 민감정보를 요구하지 마라. 교육 시뮬레이션임을 전제로 하라.';
app.post('/api/roleplay',async(req,res)=>{
try{
const {scenario,category,history,mode}=req.body||{};
if(typeof scenario!=='string'||scenario.length>180||!Array.isArray(history)||history.length>24||!['reply','grade'].includes(mode))return res.status(400).json({error:'잘못된 요청입니다.'});
const turns=history.filter(x=>x&&['customer','fc'].includes(x.role)&&typeof x.text==='string'&&x.text.length<=1800);
const context='분야: '+String(category||'').slice(0,80)+'\n상황: '+scenario;
let instruction;
if(mode==='reply')instruction=base+'\n고객 역할만 연기해라. 자연스러운 한국어 구어체로 1~3문장만 말한다. FC가 공감하면 점진적으로 속내를 밝히고, 압박하거나 단정하면 경계하거나 반문한다. 매 턴 같은 질문을 반복하지 않는다. 고객 대사만 출력한다.';
else instruction=base+'\n당신은 엄격하지만 실용적인 FC 코치다. 아래 실제 대화를 분석해 JSON 객체만 출력해라. 형식: {"score":0~100 정수,"criteria":[{"name":"니즈 파악","score":0~20,"reason":"근거"},{"name":"공감·경청","score":0~20,"reason":"근거"},{"name":"설명 정확성·리스크","score":0~20,"reason":"근거"},{"name":"거절·반대 대응","score":0~20,"reason":"근거"},{"name":"대화 흐름·마무리","score":0~20,"reason":"근거"}],"strengths":["실제 대사 인용을 포함한 장점"],"improvements":["실제 대사 인용을 포함한 개선점"],"rewrite":"가장 아쉬운 FC 대사를 자연스럽게 수정한 예시","nextPractice":"다음 연습 과제"}; 점수는 5개 기준의 합계. 고객을 압박하거나 위험을 숨긴 경우 엄격하게 감점. 근거 없는 칭찬 금지.';
const messages=[{role:'system',content:instruction+'\n'+context},...turns.map(x=>({role:x.role==='fc'?'user':'assistant',content:(x.role==='fc'?'FC: ':'고객: ')+x.text}))];
const completion=await ai.chat.completions.create({model,messages,temperature:mode==='reply'?0.85:0.25,max_tokens:mode==='reply'?220:1200,...(mode==='grade'?{response_format:{type:'json_object'}}:{})});
const output=completion.choices?.[0]?.message?.content||'';
if(mode==='grade')return res.json({evaluation:JSON.parse(output)});
res.json({reply:output.trim()});
}catch(e){console.error(e.message);res.status(502).json({error:'AI 응답을 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.'})}
});
app.get('/health',(_,res)=>res.json({ok:true}));
app.listen(process.env.PORT||3000,()=>console.log('BRANCH AI API running'));
