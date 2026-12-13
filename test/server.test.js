const test=require('node:test');
const assert=require('node:assert/strict');
const {createServer,cached,cache,rate,health,RATE_MAX}=require('../src/server');

test('cache returns fresh value without invoking loader twice',async()=>{
  cache.clear();let calls=0;const loader=async()=>{calls++;return {price:42}};
  const first=await cached('unit-cache',1000,loader),second=await cached('unit-cache',1000,loader);
  assert.equal(first.cached,false);assert.equal(second.cached,true);assert.deepEqual(second.data,{price:42});assert.equal(calls,1);
});
test('cache serves stale data if refresh fails',async()=>{
  cache.clear();await cached('stale-cache',0,async()=>({ok:true}));
  const result=await cached('stale-cache',0,async()=>{throw new Error('offline')});
  assert.equal(result.stale,true);assert.deepEqual(result.data,{ok:true});
});
test('health endpoint reports server diagnostics',async()=>{
  const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/health`);const body=await response.json();assert.equal(response.status,200);assert.ok('uptimeSeconds'in body);assert.ok('cacheHits'in body)}finally{await new Promise(r=>server.close(r))}
});
test('rate limiter rejects requests beyond configured per-minute cap',async()=>{
  rate.clear();const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{const base=`http://127.0.0.1:${server.address().port}/api/health`;let last;for(let i=0;i<RATE_MAX+1;i++)last=await fetch(base);assert.equal(last.status,429)}finally{await new Promise(r=>server.close(r))}
});

test('advanced analysis API integrates candle and order-book data and returns 60 metrics',async()=>{
 const originalFetch=global.fetch;
 const rows=Array.from({length:120},(_,i)=>{const p=100+i*.2+Math.sin(i/4);return [String(120-i),String(p-.1),String(p+1),String(p-1),String(p),String(1000+i), '0','0','1']});
 global.fetch=async input=>{const url=String(input);if(url.includes('/market/candles'))return {ok:true,json:async()=>({code:'0',data:rows})};if(url.includes('/market/books'))return {ok:true,json:async()=>({code:'0',data:[{bids:[['100', '3'],['99','2']],asks:[['101','4'],['102','2']]}]})};return originalFetch(input)};
 rate.clear();cache.clear();
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await originalFetch(`http://127.0.0.1:${server.address().port}/api/advanced-analysis?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.metrics.length,60);assert.equal(body.symbol,'BTC-USDT');assert.equal(body.candleCount,120);}finally{global.fetch=originalFetch;await new Promise(r=>server.close(r))}
});

test('extended analysis API integrates confirmed candles and order book and returns 60 new metrics',async()=>{
 const originalFetch=global.fetch;
 const rows=Array.from({length:220},(_,i)=>{const p=80+i*.13+Math.sin(i/5);return [String(220-i),String(p-.08),String(p+.8),String(p-.7),String(p),String(700+i*2),'0','0','1']});
 global.fetch=async input=>{const url=String(input);if(url.includes('/market/candles'))return {ok:true,json:async()=>({code:'0',data:rows})};if(url.includes('/market/books'))return {ok:true,json:async()=>({code:'0',data:[{bids:Array.from({length:20},(_,i)=>[String(100-i*.1),String(2+i*.1)]),asks:Array.from({length:20},(_,i)=>[String(100.2+i*.1),String(2+i*.1)])}]})};return originalFetch(input)};
 rate.clear();cache.clear();
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await originalFetch(`http://127.0.0.1:${server.address().port}/api/extended-analysis?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.metricCount,60);assert.equal(body.metrics.length,60);assert.equal(body.symbol,'BTC-USDT');assert.equal(body.candleCount,220);assert.equal(body.metrics.find(x=>x.id==='sma200').available,true);}finally{global.fetch=originalFetch;await new Promise(r=>server.close(r))}
});


test('professional analysis API returns 120 additional metrics from confirmed candles and order book',async()=>{
 const originalFetch=global.fetch;
 const rows=Array.from({length:220},(_,i)=>{const p=80+i*.13+Math.sin(i/5)+Math.cos(i/9)*.3;return [String(1700000000000+i*3600000),String(p-.08),String(p+.8),String(p-.7),String(p),String(700+i*2),'0','0','1']});
 global.fetch=async input=>{const url=String(input);if(url.includes('/market/candles'))return {ok:true,json:async()=>({code:'0',data:rows})};if(url.includes('/market/books'))return {ok:true,json:async()=>({code:'0',data:[{bids:Array.from({length:20},(_,i)=>[String(100-i*.1),String(2+i*.1)]),asks:Array.from({length:20},(_,i)=>[String(100.2+i*.1),String(2+i*.1)])}]})};return originalFetch(input)};
 rate.clear();cache.clear();
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await originalFetch(`http://127.0.0.1:${server.address().port}/api/professional-analysis?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.metricCount,120);assert.equal(body.metrics.length,120);assert.equal(body.groups.length,12);assert.equal(body.symbol,'BTC-USDT');assert.equal(body.candleCount,220);assert.equal(body.metrics.find(x=>x.id==='wma30_pro').available,true);}finally{global.fetch=originalFetch;await new Promise(r=>server.close(r))}
});

test('professional analysis rejects invalid symbols with HTTP 400',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/professional-analysis?instId=BAD!&bar=1H`);assert.equal(response.status,400);const body=await response.json();assert.equal(body.error,'Invalid market parameters')}finally{await new Promise(r=>server.close(r))}
});

test('quantitative analysis API returns 120 additional metrics from confirmed candles',async()=>{
 const originalFetch=global.fetch;
 const rows=Array.from({length:220},(_,i)=>{const p=80+i*.13+Math.sin(i/5)+Math.cos(i/9)*.3;return [String(1700000000000+i*3600000),String(p-.08),String(p+.8),String(p-.7),String(p),String(700+i*2),'0','0','1']});
 global.fetch=async input=>{const url=String(input);if(url.includes('/market/candles'))return {ok:true,json:async()=>({code:'0',data:rows})};return originalFetch(input)};
 rate.clear();cache.clear();
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await originalFetch(`http://127.0.0.1:${server.address().port}/api/quantitative-analysis?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.metricCount,120);assert.equal(body.metrics.length,120);assert.equal(body.groups.length,12);assert.equal(body.symbol,'BTC-USDT');assert.equal(body.candleCount,220);assert.equal(body.metrics.find(x=>x.id==='ichiTenkan_q').available,true);}finally{global.fetch=originalFetch;await new Promise(r=>server.close(r))}
});

test('quantitative analysis rejects invalid symbols with HTTP 400',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/quantitative-analysis?instId=BAD!&bar=1H`);assert.equal(response.status,400);const body=await response.json();assert.equal(body.error,'Invalid market parameters')}finally{await new Promise(r=>server.close(r))}
});

test('flow analysis API returns 120 new metrics using confirmed candle data',async()=>{
 const originalFetch=global.fetch;
 const rows=Array.from({length:220},(_,i)=>{const p=80+i*.13+Math.sin(i/5)+Math.cos(i/9)*.3;return [String(1700000000000+i*3600000),String(p-.08),String(p+.8),String(p-.7),String(p),String(700+i*2),'0','0','1']});
 global.fetch=async input=>{const url=String(input);if(url.includes('/market/candles'))return {ok:true,json:async()=>({code:'0',data:rows})};return originalFetch(input)};
 rate.clear();cache.clear();const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await originalFetch(`http://127.0.0.1:${server.address().port}/api/flow-analysis?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.metricCount,120);assert.equal(body.metrics.length,120);assert.equal(body.groups.length,12);assert.equal(body.symbol,'BTC-USDT');assert.equal(body.candleCount,220);assert.equal(body.metrics.find(x=>x.id==='flowReturn2').available,true)}finally{global.fetch=originalFetch;await new Promise(r=>server.close(r))}
});
test('flow analysis rejects invalid market parameters',async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/flow-analysis?instId=BAD!&bar=1H`);assert.equal(response.status,400)}finally{await new Promise(r=>server.close(r))}});

test('diagnostics analysis API returns 120 distinct diagnostics from confirmed candles',async()=>{
 const originalFetch=global.fetch;const rows=Array.from({length:220},(_,i)=>{const p=80+i*.13+Math.sin(i/5)+Math.cos(i/9)*.3;return [String(1700000000000+i*3600000),String(p-.08),String(p+.8),String(p-.7),String(p),String(700+i*2),'0','0','1']});
 global.fetch=async input=>{if(String(input).includes('/market/candles'))return {ok:true,json:async()=>({code:'0',data:rows})};return originalFetch(input)};
 rate.clear();cache.clear();const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const response=await originalFetch(`http://127.0.0.1:${server.address().port}/api/diagnostics-analysis?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.metricCount,120);assert.equal(body.metrics.length,120);assert.equal(body.groups.length,12);assert.equal(body.symbol,'BTC-USDT');assert.equal(body.candleCount,220);assert.equal(new Set(body.metrics.map(x=>x.id)).size,120)}finally{global.fetch=originalFetch;await new Promise(r=>server.close(r))}
});
test('diagnostics analysis rejects invalid market parameters',async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/diagnostics-analysis?instId=BAD!&bar=1H`);assert.equal(response.status,400)}finally{await new Promise(r=>server.close(r))}});
