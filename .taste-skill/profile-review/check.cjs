const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const AxeBuilder = require('@axe-core/playwright').default;
(async () => {
  const root = __dirname;
  const server = http.createServer((req, res) => {
    const target = path.join(root, new URL(req.url, 'http://localhost').pathname);
    const mime = {'.html':'text/html','.css':'text/css','.woff2':'font/woff2'}[path.extname(target)];
    if (!target.startsWith(root + path.sep) || !fs.existsSync(target)) {res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',mime || 'application/octet-stream');res.end(fs.readFileSync(target));
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  const context = await browser.newContext({reducedMotion:'reduce'});
  const page = await context.newPage();
  const results=[];
  try {
    for (const [name,width] of [['overview',1680],['overview',1440],['overview',1280],['overview',1024],['overview',768],['overview',390],['overview',320],['personal',1440],['personal',390],['career',390],['family',390],['benefits',390],['assignment',390],['dark',1440],['rtl',1440],['rtl',390]]) {
      await page.setViewportSize({width,height:900});
      await page.goto(`http://127.0.0.1:${server.address().port}/${name}.html`);
      await page.evaluate(()=>document.fonts.ready);
      const layout=await page.evaluate(()=>{
        const visible=el=>el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
        const labels=[...document.querySelectorAll('[data-testid="employee-detail-rail-vertical"] nav button > div > span')].filter(visible);
        const badLabels=labels.filter(el=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().height>parseFloat(getComputedStyle(el).lineHeight)*1.5).map(el=>el.textContent);
        const overflow=[...document.querySelectorAll('body *')].filter(visible).filter(el=>el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().left< -1).map(el=>({tag:el.tagName,text:el.textContent.slice(0,55)}));
        return {pageOverflow:document.documentElement.scrollWidth>innerWidth,wrappedLabels:badLabels,overflow:overflow.slice(0,6),headerHeight:document.querySelector('[data-testid="employee-detail-header"]').getBoundingClientRect().height};
      });
      let violations=[];
      if ((name==='overview'&&[1440,768,390].includes(width)) || name==='dark' || name==='personal') {
        const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
        violations=result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,8)}));
      }
      results.push({name,width,...layout,violations});
      if([1440,390,1680].includes(width))await page.screenshot({path:path.join(root,`${name}-${width}.png`)});
    }
    fs.writeFileSync(path.join(root,'checks.json'),JSON.stringify(results,null,2));
    console.log(JSON.stringify(results,null,2));
  } finally {await browser.close();server.close();}
})();
