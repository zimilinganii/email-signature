import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('corporate export works without review, uploads or Google sign-in',async({page})=>{
  await page.goto('/');
  await page.evaluate(()=>{
    window.lastCorporateCopy={};
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{write:async items=>{
      for(const type of items[0].types)window.lastCorporateCopy[type]=await (await items[0].getType(type)).text();
    }}});
  });
  await page.getByText('Corporate / Outlook export',{exact:true}).click();
  const preview=page.getByTestId('corporate-preview');
  await expect(preview).toContainText('Your Name');
  await expect(preview.locator('img')).toHaveCount(0);
  await page.getByRole('button',{name:'Copy for Outlook',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>window.lastCorporateCopy['text/html'])).toContain('mailto:you@example.com');
  await expect.poll(()=>page.evaluate(()=>window.lastCorporateCopy['text/plain'])).toContain('GitHub: https://github.com/your-profile');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download corporate HTML'}).click();
  expect((await download).suggestedFilename()).toBe('corporate-signature.html');
  await expect(page.getByRole('button',{name:/Download inline-image test email/})).toBeDisabled();
  await page.getByRole('button',{name:'Review & create →',exact:true}).click();
  await expect(page.getByRole('button',{name:'Copy signature',exact:true}).first()).toBeEnabled();
});

test('a local portrait can be exported as CID without a cloud upload',async({page})=>{
  await page.addInitScript(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=32;canvas.height=16;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#265f47';ctx.fillRect(0,0,32,16);
    localStorage.setItem('sincerely.signature-drafts.v1',JSON.stringify({version:1,profile:{mode:'personal',fullName:'Example Person',photoUrl:canvas.toDataURL('image/png')},drafts:{}}));
  });
  await page.goto('/');
  await page.getByText('Corporate / Outlook export',{exact:true}).click();
  await expect(page.getByTestId('corporate-preview').locator('img')).toHaveCount(0);
  const downloadPromise=page.waitForEvent('download');
  await page.getByRole('button',{name:/Download inline-image test email/}).click();
  const download=await downloadPromise;
  expect(download.suggestedFilename()).toBe('corporate-signature-test.eml');
  const eml=await readFile(await download.path(),'utf8');
  expect(eml).toContain('Content-Disposition: inline');
  const cid=eml.match(/Content-ID: <([^>]+)>/)[1];
  const html=Buffer.from(eml.split('Content-Transfer-Encoding: base64\r\n\r\n')[2].split('\r\n--')[0],'base64').toString('utf8');
  expect(html).toContain('cid:'+cid);
});
