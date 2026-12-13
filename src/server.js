const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const { advancedAnalysis } = require('./advanced');
const { extendedAnalysis } = require('./extended');
const { professionalAnalysis } = require('./professional');
const { quantitativeAnalysis } = require('./quantitative');
const { flowAnalysis } = require('./flow');
const { diagnosticsAnalysis } = require('./diagnostics');
const { backtest } = require('./backtest');
const { decisionEngine } = require('./decision');
const { decisionBacktest } = require('./decision-backtest');
const ROOT = path.join(__dirname, '..', 'public');
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8'};
const cache = new Map();
const rate = new Map();
const health = {startedAt:Date.now(),lastSuccess:null,lastError:null,requests:0,cacheHits:0};
const CACHE_TTL = {market:5000,candles:10000,orderbook:1500};
const RATE_WINDOW=60000, RATE_MAX=90;
async function okx(pathname) {
  const response = await fetch(`https://www.okx.com${pathname}`, {headers:{'accept':'application/json'}, signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error(`OKX HTTP ${response.status}`);
  const json = await response.json();
  if (json.code !== '0') throw new Error(json.msg || 'OKX API error');
  health.lastSuccess=new Date().toISOString(); health.lastError=null;
  return json.data;
}
async function cached(key,ttl,loader){
  const now=Date.now(), hit=cache.get(key);
  if(hit && now-hit.time<ttl){health.cacheHits++;return {data:hit.data,cached:true,stale:false}}
  try {const data=await loader();cache.set(key,{time:Date.now(),data});return {data,cached:false,stale:false}}
  catch(err){health.lastError={at:new Date().toISOString(),message:err.message};if(hit)return {data:hit.data,cached:true,stale:true};throw err}
}
function createServer(){return http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',')[0].trim();
  const now=Date.now(), bucket=rate.get(ip)||{start:now,count:0};
  if(now-bucket.start>=RATE_WINDOW){bucket.start=now;bucket.count=0} bucket.count++;rate.set(ip,bucket);health.requests++;
  if(bucket.count>RATE_MAX){res.writeHead(429,{'content-type':MIME['.json'],'retry-after':'60'});return res.end(JSON.stringify({error:'تعداد درخواست‌ها بیش از حد مجاز است؛ یک دقیقه بعد دوباره تلاش کنید.'}))}
  try {
    if(url.pathname==='/api/health'){
      const payload={status:health.lastError?'degraded':'ok',uptimeSeconds:Math.floor((now-health.startedAt)/1000),lastSuccess:health.lastSuccess,lastError:health.lastError,requests:health.requests,cacheHits:health.cacheHits,cacheEntries:cache.size,rateLimit:{windowSeconds:60,maxRequests:RATE_MAX}};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify(payload));
    }
    let key,ttl,pathname;
    if(url.pathname==='/api/market'){key='market';ttl=CACHE_TTL.market;pathname='/api/v5/market/tickers?instType=SPOT'}
    else if(url.pathname==='/api/candles'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar))throw new Error('Invalid market parameters');
      key=`candles:${instId}:${bar}`;ttl=CACHE_TTL.candles;pathname=`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${encodeURIComponent(bar)}&limit=120`;
    } else if(url.pathname==='/api/advanced-analysis'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar))throw new Error('Invalid market parameters');
      const [candles,book]=await Promise.all([
        cached(`candles:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${encodeURIComponent(bar)}&limit=120`)),
        cached(`orderbook:${instId}`,CACHE_TTL.orderbook,()=>okx(`/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=20`))
      ]);
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=advancedAnalysis(confirmed,book.data[0]);result.symbol=instId;result.timeframe=bar;result.dataStatus={candlesStale:candles.stale,orderbookStale:book.stale};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':candles.cached||book.cached?'HIT':'MISS'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/extended-analysis'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar))throw new Error('Invalid market parameters');
      const [candles,book]=await Promise.all([
        cached(`candles:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${encodeURIComponent(bar)}&limit=220`)),
        cached(`orderbook:${instId}`,CACHE_TTL.orderbook,()=>okx(`/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=20`))
      ]);
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=extendedAnalysis(confirmed,book.data[0]);result.symbol=instId;result.timeframe=bar;result.dataStatus={candlesStale:candles.stale,orderbookStale:book.stale};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':candles.cached||book.cached?'HIT':'MISS'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/professional-analysis'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar)){res.writeHead(400,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify({error:'Invalid market parameters'}))}
      const [candles,book]=await Promise.all([
        cached(`candles:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=220`)),
        cached(`orderbook:${instId}`,CACHE_TTL.orderbook,()=>okx(`/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=20`))
      ]);
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=professionalAnalysis(confirmed,book.data[0]);result.symbol=instId;result.timeframe=bar;result.dataStatus={candlesStale:candles.stale,orderbookStale:book.stale};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':candles.cached||book.cached?'HIT':'MISS'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/quantitative-analysis'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar)){res.writeHead(400,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify({error:'Invalid market parameters'}))}
      const candles=await cached(`candles:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=220`));
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=quantitativeAnalysis(confirmed);result.symbol=instId;result.timeframe=bar;result.dataStatus={candlesStale:candles.stale};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':candles.cached?(candles.stale?'STALE':'HIT'):'MISS'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/flow-analysis'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar)){res.writeHead(400,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify({error:'Invalid market parameters'}))}
      const candles=await cached(`candles:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=220`));
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=flowAnalysis(confirmed);result.symbol=instId;result.timeframe=bar;result.dataStatus={candlesStale:candles.stale};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':candles.cached?(candles.stale?'STALE':'HIT'):'MISS'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/backtest'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(15m|1H|4H|1D)$/.test(bar)){res.writeHead(400,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify({error:'Invalid market parameters'}))}
      const params={initialCapital:Number(url.searchParams.get('capital')||1000),riskPct:Number(url.searchParams.get('riskPct')||1),feeBps:Number(url.searchParams.get('feeBps')||10),slippageBps:Number(url.searchParams.get('slippageBps')||5),atrMultiple:Number(url.searchParams.get('atrMultiple')||2),rewardRisk:Number(url.searchParams.get('rewardRisk')||2),symbol:instId,timeframe:bar};
      const candles=await cached(`backtest:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=300`));
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=backtest(confirmed,params);
      if(result.status==='ok')result.decisionStrategy=decisionBacktest(confirmed,{initialCapital:params.initialCapital,riskPct:params.riskPct,feeBps:params.feeBps,slippageBps:params.slippageBps,symbol:instId,timeframe:bar});
      result.dataStatus={candlesStale:candles.stale,cached:candles.cached};
      const status=result.status==='invalid'?400:200;res.writeHead(status,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/decision'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(15m|1H|4H|1D)$/.test(bar)){res.writeHead(400,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify({error:'Invalid market parameters'}))}
      const capital=Number(url.searchParams.get('capital')||1000),riskPct=Number(url.searchParams.get('riskPct')||1);
      const candles=await cached(`decision:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=300`));
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=decisionEngine(confirmed,{capital,riskPct,symbol:instId,timeframe:bar});result.dataStatus={candlesStale:candles.stale,cached:candles.cached};
      const status=result.status==='invalid'?400:200;res.writeHead(status,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/diagnostics-analysis'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase(),bar=url.searchParams.get('bar')||'1H';
      if(!/^[A-Z0-9-]{3,24}$/.test(instId)||!/^(1m|5m|15m|1H|4H|1D)$/.test(bar)){res.writeHead(400,{'content-type':MIME['.json'],'cache-control':'no-store'});return res.end(JSON.stringify({error:'Invalid market parameters'}))}
      const candles=await cached(`candles:${instId}:${bar}`,CACHE_TTL.candles,()=>okx(`/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=${bar}&limit=220`));
      const confirmed=candles.data.filter(x=>Number(x[8])===1).reverse();
      const result=diagnosticsAnalysis(confirmed);result.symbol=instId;result.timeframe=bar;result.dataStatus={candlesStale:candles.stale};
      res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':candles.cached?(candles.stale?'STALE':'HIT'):'MISS'});return res.end(JSON.stringify(result));
    } else if(url.pathname==='/api/orderbook'){
      const instId=(url.searchParams.get('instId')||'BTC-USDT').toUpperCase();if(!/^[A-Z0-9-]{3,24}$/.test(instId))throw new Error('Invalid instrument');
      key=`orderbook:${instId}`;ttl=CACHE_TTL.orderbook;pathname=`/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=20`;
    }
    if(key){const result=await cached(key,ttl,()=>okx(pathname));res.writeHead(200,{'content-type':MIME['.json'],'cache-control':'no-store','x-cryptiq-cache':result.cached?(result.stale?'STALE':'HIT'):'MISS'});return res.end(JSON.stringify(result.data))}
    const requested=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname),file=path.resolve(ROOT,'.'+requested);
    if(!file.startsWith(ROOT+path.sep)&&file!==path.join(ROOT,'index.html')){res.writeHead(403);return res.end('Forbidden')}
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('Not found')}
    res.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
  }catch(error){res.writeHead(502,{'content-type':MIME['.json'],'cache-control':'no-store'});res.end(JSON.stringify({error:error.message||'Upstream error'}))}
})}
if(require.main===module){const port=Number(process.env.PORT||8080);createServer().listen(port,'0.0.0.0',()=>console.log(`CRYPTIQ listening on http://0.0.0.0:${port}`))}
module.exports={createServer,cached,health,cache,rate,CACHE_TTL,RATE_MAX};
