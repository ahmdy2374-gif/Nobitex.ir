const test=require('node:test');
const assert=require('node:assert/strict');
const {createServer,cache,rate}=require('../src/server');

test('decision API returns rule-based assessment from confirmed candles',async()=>{
  const original=global.fetch;
  const rows=Array.from({length:300},(_,i)=>{const c=100+i*.025+Math.sin(i/7)*1.8;return [String(1700000000000+i*3600000),String(c-.1),String(c+.7),String(c-.7),String(c),String(i===299?3000:1000),'0','0','1'];}).reverse();
  global.fetch=async input=>String(input).includes('/market/candles')?{ok:true,json:async()=>({code:'0',data:rows})}:original(input);
  cache.clear();rate.clear();const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{const response=await original(`http://127.0.0.1:${server.address().port}/api/decision?instId=BTC-USDT&bar=1H`);const body=await response.json();assert.equal(response.status,200);assert.equal(body.status,'ok');assert.equal(body.candleCount,300);assert.equal(body.checks.length,6);}
  finally{global.fetch=original;await new Promise(r=>server.close(r));}
});

test('decision API validates symbol and timeframe',async()=>{
  const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{const response=await fetch(`http://127.0.0.1:${server.address().port}/api/decision?instId=BAD!&bar=1H`);assert.equal(response.status,400);}
  finally{await new Promise(r=>server.close(r));}
});
