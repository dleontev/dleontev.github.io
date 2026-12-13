const {test, expect} = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const data = require('../.validation/manifest.json');
for (const width of [320,390,768,1280]) {
  test('all pages fit and preserve heading hierarchy at '+width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    for (const target of data.pages) {
      const response = await page.goto(target.url);
      expect(response.status(),target.url).toBe(200);
      await page.evaluate(()=>document.fonts.ready);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),target.url).toBe(true);
      await expect(page).toHaveTitle(target.browserTitle);
      await expect(page.locator('h1')).toHaveCount(1);
      const sizes = await page.locator('h1,h2,h3,h4,h5,h6').evaluateAll(nodes=>nodes.map(e=>({level:Number(e.tagName.slice(1)),size:parseFloat(getComputedStyle(e).fontSize)})));
      for (let level=2;level<=6;level++) {
        const parents=sizes.filter(h=>h.level===level-1), children=sizes.filter(h=>h.level===level);
        if(parents.length && children.length) expect(Math.max(...children.map(h=>h.size)),target.url).toBeLessThanOrEqual(Math.min(...parents.map(h=>h.size)));
      }
    }
  });
}
for(const scheme of ['light','dark']) {
  test('all pages are accessible in '+scheme,async({page})=>{
    await page.emulateMedia({colorScheme:scheme});
    for(const target of data.pages) {
      await page.goto(target.url);
      const audit=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      expect(audit.violations,target.url+': '+JSON.stringify(audit.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})))).toEqual([]);
    }
  });
}
test('Home and active navigation distinguish pages from sections',async({page})=>{
  for(const target of data.pages) {
    await page.goto(target.url);
    const nav=page.getByRole('navigation',{name:'Main navigation'});
    await expect(nav.getByRole('link',{name:'Home',exact:true})).toBeVisible();
    if(target.section) {
      const link=nav.getByRole('link',{name:target.section,exact:true});
      if(await link.getAttribute('href')===target.url) await expect(link).toHaveAttribute('aria-current','page');
      else { await expect(link).toHaveClass('active-section'); expect(await link.getAttribute('aria-current')).toBeNull(); }
    }
    if(target.url!=='/') expect(await nav.getByRole('link',{name:'Home',exact:true}).getAttribute('aria-current')).toBeNull();
  }
});
test('mobile menu and changing theme action work by keyboard and persist',async({page})=>{
  await page.emulateMedia({colorScheme:'light'}); await page.setViewportSize({width:390,height:844}); await page.goto('/');
  const menu=page.getByRole('button',{name:'Menu',exact:true}); await menu.focus(); await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Home',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'About',exact:true}).focus(); await page.keyboard.press('Tab');
  const theme=page.getByRole('button',{name:'Switch to dark mode',exact:true}); await expect(theme).toBeFocused();
  await page.keyboard.press('Space'); await expect(page.getByRole('button',{name:'Switch to light mode',exact:true})).toBeFocused();
  expect(await page.locator('#theme-toggle').getAttribute('aria-pressed')).toBeNull();
  await page.keyboard.press('Escape'); await expect(menu).toBeFocused(); await expect(menu).toHaveAttribute('aria-expanded','false');
  await page.goto('/about/'); await menu.click(); await expect(page.getByRole('button',{name:'Switch to light mode',exact:true})).toBeVisible();
});
for (const focusTarget of ['button', 'link']) {
  test(`Escape closes the mobile menu from the menu ${focusTarget}`, async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto('/');
    const nav = page.getByRole('navigation', {name:'Main navigation'});
    const menuButton = nav.getByRole('button', {name:'Menu', exact:true});
    const homeLink = nav.getByRole('link', {name:'Home', exact:true});

    await menuButton.focus();
    await page.keyboard.press('Enter');
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(homeLink).toBeVisible();

    if (focusTarget === 'link') await page.keyboard.press('Tab');
    await expect(focusTarget === 'link' ? homeLink : menuButton).toBeFocused();
    await page.keyboard.press('Escape');

    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    await expect(homeLink).toBeHidden();
    await expect(menuButton).toBeFocused();
  });
}
test('search matches every term across the title, tags and description', async ({page}) => {
  await page.goto('/blog/');
  const field = page.getByRole('searchbox', {name:'Search articles'});
  const matches = page.getByRole('region', {name:'Search results'}).getByRole('link');
  const dnsArticle = 'DNS or Connectivity? How to Triage an Unreachable Service';
  await expect(field).toBeEnabled();

  await field.fill('DNS service');
  await expect(matches).toHaveText([dnsArticle]);

  await field.fill('  cLIENT   NETWORKING  unreachable  ');
  await expect(matches).toHaveText([dnsArticle]);
});
test('search separates results from the archive and clears without losing focus',async({page})=>{
  await page.goto('/blog/'); const field=page.getByRole('searchbox',{name:'Search articles'}); await expect(field).toBeEnabled();
  const query=data.pages.find(p=>p.collection==='posts' && p.tags?.length).title;
  await field.fill(query); await expect(page.locator('#results-container a')).toHaveCount(1); await expect(page.locator('#results-container p')).not.toBeEmpty();
  await field.fill('DNS zzzz-no-match'); await expect(page.getByRole('status')).toContainText('No matching articles');
  await expect(page.locator('#results-container a')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'All articles',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Clear search'}).click(); await expect(field).toBeFocused(); await expect(page.locator('#search-results')).toBeHidden();
  await expect(field).toHaveValue('');
});
test('failed and malformed search can retry while browsing remains available',async({page})=>{
  let requests=0; await page.route('**/search.json',route=>{requests++; return requests===1 ? route.fulfill({status:503,body:'Unavailable'}) : route.continue();});
  await page.goto('/blog/'); await expect(page.getByRole('status')).toContainText('Search is unavailable');
  await expect(page.locator('.article-card')).toHaveCount(data.pages.filter(p=>p.collection==='posts').length);
  await page.getByRole('button',{name:'Retry search'}).click(); await expect(page.getByRole('searchbox')).toBeEnabled();
  await page.route('**/search.json',route=>route.fulfill({contentType:'application/json',body:'[{"title":"bad"}]'}));
  await page.reload(); await expect(page.getByRole('status')).toContainText('Search is unavailable');
});
test('slow search stops loading and offers retry',async({page})=>{
  await page.route('**/search.json',()=>new Promise(()=>{})); await page.goto('/blog/');
  await expect(page.getByRole('button',{name:'Retry search'})).toBeVisible({timeout:12000});
  await expect(page.locator('.article-card')).toHaveCount(data.pages.filter(p=>p.collection==='posts').length);
});
test('source certification links and every skill remain available',async({page})=>{
  await page.setViewportSize({width:320,height:740}); await page.goto('/');
  const links=await page.locator('.cert-link').evaluateAll(nodes=>nodes.map(e=>({href:e.href,width:e.querySelector('img').getBoundingClientRect().width})));
  expect(links.map(l=>l.href).sort()).toEqual(data.certifications.map(c=>c.verification_url).sort()); expect(links.every(l=>l.width>=96)).toBe(true);
  for(const skill of data.skills) await expect(page.getByText(skill.home,{exact:true})).toBeVisible();
  await page.goto('/about/'); expect((await page.locator('.certification-list a').evaluateAll(nodes=>nodes.map(e=>e.href))).sort()).toEqual(data.certifications.map(c=>c.verification_url).sort());
});
test('project cards link directly to available material',async({page})=>{
  await page.goto('/projects/');
  const sections = {'Deployed':'Deployed projects','Published':'Published toolkits','In progress':'In-progress projects','Planned':'Planned projects'};
  const projects = data.pages.filter(p=>p.collection==='projects');
  await expect(page.locator('.project-summary')).toHaveCount(projects.length);
  for (const [status, heading] of Object.entries(sections)) {
    const section = page.getByRole('region',{name:heading,exact:true});
    const expected = projects.filter(p=>p.status===status).map(p=>p.url).sort();
    await expect(section).toHaveCount(expected.length ? 1 : 0);
    if (!expected.length) continue;
    const urls = await section.locator('.project-summary h3 a').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
    expect(urls.sort()).toEqual(expected);
  }
  const guides = page.getByRole('region',{name:'Published guides',exact:true});
  await expect(guides.getByRole('link',{name:'CCNA lab practice and study notes'})).toHaveAttribute('href','/blog/ccna-ocg');
  const current=data.pages.filter(p=>p.article);
  for(const target of current) {
    const card=page.locator('.project-summary').filter({has:page.getByRole('heading',{name:target.title,exact:true})});
    const url=await card.getByRole('link',{name:'Read the initial article'}).getAttribute('href');
    expect(url).toBe(target.article);
  }
  await page.goto(current[0].url); await page.getByRole('link',{name:'All projects',exact:true}).click(); await expect(page).toHaveURL(/\/projects\/$/);
  for(const target of data.pages.filter(p=>p.collection==='posts')) {
    await page.goto(target.url);
    const related=page.locator('.related-reading');
    const urls=await related.locator('li a').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
    expect(urls.length).toBeLessThanOrEqual(3);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).not.toContain(target.url);
    expect(urls.slice(0,target.related_posts.length)).toEqual(target.related_posts);
    if(target.related_project) await expect(related.getByRole('link',{name:'Explore the related project'})).toHaveAttribute('href',target.related_project);
  }
});
test('mobile contents disclose and focus their target, with a back-to-top link',async({page})=>{
  await page.setViewportSize({width:390,height:844}); await page.goto('/blog/ccna-ocg');
  const toc=page.locator('.article-toc'); expect(await toc.evaluate(e=>e.open)).toBe(false);
  await toc.locator('summary').click(); const link=toc.getByRole('link').first(); const target=await link.getAttribute('href');
  await link.click(); await expect(page.locator(target)).toBeFocused();
  await page.getByRole('link',{name:'Back to top',exact:true}).click(); await expect(page.locator('#article-top')).toBeFocused();
  expect(await page.locator('.related-reading li').count()).toBeLessThanOrEqual(3);
});
test('legacy redirects still reach their destination',async({page})=>{
  for(const target of data.redirects){ await page.goto(target.url+'#skills'); await expect(page).toHaveURL('http://127.0.0.1:4000'+target.target+'#skills'); }
});

test('legacy redirects work without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  try {
    const page=await context.newPage();
    for(const target of data.redirects){ await page.goto('http://127.0.0.1:4000'+target.url); await expect(page).toHaveURL('http://127.0.0.1:4000'+target.target); }
  } finally { await context.close(); }
});
test('content, Home and contents remain available without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}}); const page=await context.newPage();
  await page.goto('http://127.0.0.1:4000/blog/ccna-ocg'); await expect(page.getByRole('link',{name:'Home',exact:true})).toBeVisible();
  await page.locator('.article-toc summary').click(); await expect(page.locator('.article-toc nav')).toBeVisible(); await context.close();
});

test('PowerShell examples scroll by keyboard without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try {
    const page=await context.newPage();
    for (const [route,count] of [
      ['/blog/where-did-the-email-go-troubleshooting-exchange-online-with-message-trace',4],
      ['/blog/building-a-microsoft-365-incident-triage-toolkit-with-powershell',6],
      ['/projects/pomodoro-timer/',1],
    ]) {
      await page.goto('http://127.0.0.1:4000'+route);
      const examples=page.locator('.language-powershell pre');
      await expect(examples).toHaveCount(count);
      for (const example of await examples.all()) {
        await expect(example).toHaveAttribute('tabindex','0');
        await expect(example).toHaveAccessibleName('Code example');
      }
      const example=examples.first();
      await expect(example).toHaveAccessibleName('Code example');
      expect(await example.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
      await example.focus(); await expect(example).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect.poll(()=>example.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
    }
  } finally { await context.close(); }
});
