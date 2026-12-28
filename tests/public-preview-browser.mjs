import { chromium, webkit } from 'playwright';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
const file='/tmp/open-language-browser-gate.mjs';
execFileSync(process.execPath,['scripts/build-public-preview-worker.mjs',file,'browser-test']);
const worker=(await import(pathToFileURL(file))).default;
const server=createServer(async(req,res)=>{try {const request=new Request('http://127.0.0.1'+req.url,{method:req.method,headers:req.headers}); const response=await worker.fetch(request);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));} catch {res.writeHead(500).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}/`;
try {
 for(const name of (process.env.PREVIEW_BROWSERS||'chromium,webkit').split(',')) {
  const options=name==='chromium'&&process.env.PREVIEW_CHROMIUM_PATH?{executablePath:process.env.PREVIEW_CHROMIUM_PATH,args:['--no-sandbox']}:{headless:true};
  const browser=await ({chromium,webkit}[name]).launch(options);
  try {for(const viewport of [{width:1280,height:800},{width:375,height:812}]){
   const context=await browser.newContext({viewport}); const page=await context.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base); await page.getByRole('button',{name:'Begin recall'}).click();await page.getByRole('button',{name:'Show help'}).click();
   await page.getByLabel('Your answer in Chinese characters').fill('你好');await page.getByRole('button',{name:'Check answer'}).click();
   assert.match(await page.locator('#result').innerText(),/not independent credit/);assert.match(await page.locator('#evidence').innerText(),/0 \/ 2/);
   await page.getByRole('button',{name:'Continue'}).click();
   for(let i=0;i<8;i++){const title=await page.locator('#engine h2').innerText();if(title.includes('Both words independently demonstrated'))break;await page.getByLabel('Your answer in Chinese characters').fill(/thank/i.test(title)?'谢谢':'你好');await page.getByRole('button',{name:'Check answer'}).click();assert.match(await page.locator('#result').innerText(),/Correct independently/);await page.getByRole('button',{name:'Continue'}).click();}
   await page.getByRole('heading',{name:'Both words independently demonstrated.'}).waitFor();await page.reload();await page.getByRole('heading',{name:'Both words independently demonstrated.'}).waitFor();
   await page.getByRole('button',{name:'Start over'}).click();assert.match(await page.locator('#evidence').innerText(),/0 \/ 2/);assert.deepEqual(errors,[]);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false,'horizontal overflow');
   console.log(`PASS ${name} ${viewport.width}: assisted vs independent, progression, reload, reset, no page errors`);await context.close();
  }} finally {await browser.close()}
 }
} finally {await new Promise(resolve=>server.close(resolve))}
