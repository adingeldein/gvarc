const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.SITE_DIR || '/private/tmp/gvarc-migrated';
const base = process.env.SITE_URL || 'http://127.0.0.1:4000';
(async () => {
 const browser = await chromium.launch({headless: true});
 try {
 const page = await browser.newPage();
 const errors=[]; page.on('pageerror', e=>errors.push(e.message));
 // Exercise the USGS renderer with a stable fixture; do not send analytics during tests.
 await page.route('**/*', route => {
  const url=new URL(route.request().url());
  if(url.hostname==='127.0.0.1') return route.continue();
  if(url.hostname==='www.hamqsl.com') return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="460" height="300"><rect width="460" height="300" fill="black"/></svg>'});
  if(url.hostname==='waterservices.usgs.gov') return route.fulfill({json:{value:{timeSeries:[{sourceInfo:{siteCode:[{value:'08167000'}],siteName:'Test river station'},values:[{value:[{value:'42',dateTime:'2026-12-24'}]}],variable:{variableName:'Discharge'}}]}}});
  return route.abort();
 });
 const pages=fs.readdirSync(root,{recursive:true}).filter(p=>p.endsWith('.html'));
 for(const width of [1440,390]) {
  await page.setViewportSize({width,height:900});
  for(const file of pages) {
   const response=await page.goto(base+'/'+file,{waitUntil:'load'});
   await page.waitForTimeout(60);
   assert.equal(response.status(),200,file);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Overflow at ${width}: ${file}`);
   assert.equal(await page.locator('.masthead').count(),1,file);
  }
  console.log(`PASS: ${pages.length} pages at ${width}px; HTTP 200, navigation present, no horizontal overflow`);
 }
 await page.setViewportSize({width:1440,height:1000});
 await page.goto(base+'/'); await page.waitForTimeout(300);
 for (const width of [1440,390]) {
  await page.setViewportSize({width,height:1000});
  await page.waitForTimeout(200);
  const dimensions=await page.evaluate(()=>({slideshow:document.querySelector('.slideshow-wrapper').getBoundingClientRect().width,solar:document.getElementById('home-solar-image').getBoundingClientRect().width}));
  assert.ok(Math.abs(dimensions.slideshow-dimensions.solar)<1,'Slideshow matches solar widget width');
 }
 await page.setViewportSize({width:1440,height:1000});
 await page.waitForTimeout(200);
 assert.equal(await page.locator('.orbit-container').count(),1);
 const slideshowAlbum=JSON.parse(fs.readFileSync(path.join(__dirname,'../_data/photos.json'),'utf8')).find(album=>album.id==='slideshow-photos');
 assert.deepEqual(await page.locator('[data-orbit] > li img').evaluateAll(images=>images.map(img=>({image:new URL(img.src).pathname,caption:img.alt}))),slideshowAlbum.items.map(({image,caption})=>({image,caption})));
 assert.deepEqual(await page.locator('[data-orbit] .orbit-caption').allTextContents(),slideshowAlbum.items.map(photo=>photo.caption));


 const framing=await page.locator('[data-orbit] > li.active .photo-crop').evaluate(el=>({width:el.getBoundingClientRect().width,imageWidth:el.querySelector('img').getBoundingClientRect().width,expected:parseFloat(el.style.getPropertyValue('--image-width'))/100}));
 assert.ok(Math.abs(framing.imageWidth/framing.width-framing.expected)<0.01,'Slideshow crop must retain full image width beyond the clipped frame');
 const before=await page.locator('[data-orbit] > li.active').innerText();
 await page.locator('.orbit-next').click(); await page.waitForTimeout(700);
 assert.notEqual(before,await page.locator('[data-orbit] > li.active').innerText());
 await page.screenshot({path:'/private/tmp/gvarc-desktop.png',fullPage:true});
 console.log('PASS: slideshow advances');
 await page.goto(base+'/2014/08/03/2014FieldDayReport.html');
 await page.locator('[data-clearing] a').first().click(); await page.waitForTimeout(300);
 assert.equal(await page.locator('.clearing-blackout').isVisible(),true);
 assert.equal(await page.locator('.visible-img img').isVisible(),true);
 await page.locator('.clearing-close').click();
 console.log('PASS: photo gallery opens and closes');
 await page.goto(base+'/photos/');

 for(const width of [1440,390]) {
  await page.setViewportSize({width,height:900});
  const cards=await page.locator('.photo-grid figure').evaluateAll(figures=>figures.map(figure=>{
   const image=figure.querySelector('img').getBoundingClientRect();
   const link=figure.querySelector('a').getBoundingClientRect();
   const caption=figure.querySelector('figcaption').getBoundingClientRect();
   return {width:image.width,height:image.height,captionBelow:caption.top>=link.bottom-1};
  }));
  assert.equal(cards.length,49);
  for(const card of cards) {
   assert.ok(card.width>80&&card.height>80,`Visible thumbnail at ${width}px`);
   assert.ok(card.captionBelow,`Caption below its photo at ${width}px`);
  }
 }
 await page.setViewportSize({width:1440,height:1000});
 const photoLinks=page.locator('.photo-grid a');
 assert.equal(await photoLinks.count(),49);

 const actualPhotos=await photoLinks.evaluateAll(links=>links.map(a=>new URL(a.href).pathname).sort());
 const excludedGraphics=["2015_FD_Logo.jpg", "cartoon_amateur_radio_exams.jpg", "christmasparty.jpg", "granzins.png", "santa_radio.jpg", "use_fdtcStreetView.png", "test.jpg"];
 const expectedPhotos=fs.readdirSync(path.join(root,'img'),{recursive:true}).filter(p=>/\.(jpe?g|png|gif|webp)$/i.test(p)&&!path.basename(p).startsWith('thumb_')&&!excludedGraphics.includes(path.basename(p))).map(p=>'/img/'+p).sort();
 assert.deepEqual(actualPhotos,expectedPhotos);
 const slideshowPhotos=page.locator('section[aria-labelledby="slideshow-photos"] .photo-grid a');
 assert.equal(await slideshowPhotos.count(),8);
 assert.equal(await page.locator('section[aria-labelledby="club-archive"] .photo-grid a').count(),10);
 assert.equal(new Set(actualPhotos).size,49);

 for(const img of await page.locator('.photo-grid img').all()) {
  await img.scrollIntoViewIfNeeded();
  await img.evaluate(el=>el.decode());
 }
 await photoLinks.first().click();
 assert.equal(await page.locator('.mfp-wrap').isVisible(),true);
 await page.locator('.mfp-arrow-right').click();
 await page.locator('.mfp-close').click();
 await page.locator('.mfp-wrap').waitFor({state:'detached'});
 await page.setViewportSize({width:390,height:844});
 await page.goto(base+'/photos/');
 await page.locator('.photo-grid a').first().click();
 assert.equal(await page.locator('.mfp-wrap').isVisible(),true);
 await page.locator('.mfp-close').click();
 console.log('PASS: all 49 archive photos present and load; graphics excluded; Photos lightbox works on desktop and mobile');
 await page.goto(base+'/info/');
 await page.locator('#row1').getByText('Test river station').waitFor();
 assert.match(await page.locator('#row1').innerText(),/42 Discharge/);
 console.log('PASS: USGS data rendering with fixture');
 await page.goto(base+'/news/');
 const next=page.locator('.club-content a').filter({hasText:/^Next$/});
 await next.click(); assert.match(page.url(),/news\/page2/);
 console.log('PASS: news pagination');
 await page.setViewportSize({width:390,height:844}); await page.goto(base+'/');
 for (const width of [1440, 1024, 768, 390, 320]) {
  await page.setViewportSize({width,height:844});
  await page.waitForTimeout(100);
  const links=page.locator('.club-nav__links a');
  assert.equal(await links.count(),8);
  for (const link of await links.all()) assert.equal(await link.isVisible(),true);
  assert.equal(await page.locator('.greedy-nav__toggle').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }
 await page.locator('.club-nav__links a').filter({hasText:'Study Info'}).click();
 assert.match(page.url(),/testing\/study.html/);
 await page.goto(base+'/');
 await page.waitForTimeout(800);
 await page.screenshot({path:'/private/tmp/gvarc-mobile.png',fullPage:true});
 console.log('PASS: all eight menu links visible at 320–1440px, no hamburger, Study Info link works');
 assert.deepEqual(errors,[]);
 console.log('PASS: no JavaScript exceptions');
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
