import { describe, it, expect, vi, afterEach } from 'vitest';
import { prepareCorporateExport, createCorporateMessage, readCorporateInlineImage } from './corporateExport';
import { defaultProfile } from '../data/defaultProfile';

afterEach(() => vi.unstubAllGlobals());

describe('Corporate signature', () => {
  it('uses real text for identity and links; no remote image by default', () => {
    const result = prepareCorporateExport({...defaultProfile, mode:'business', fullName:'Zimi <Test>', businessLocation:'Cape Town', logoUrl:'https://example.org/logo.png', links:[{enabled:true,label:'Work',url:'https://example.org/work'},{enabled:false,label:'Hidden',url:'https://example.org/hidden'},{enabled:true,label:'Bad',url:'javascript:alert(1)'}]});
    expect(result.html).toContain('Zimi &lt;Test&gt;');
    expect(result.html).toContain('mailto:you@example.com');
    expect(result.html).toContain('Cape Town');
    expect(result.html).toContain('https://example.org/work');
    expect(result.html).not.toMatch(/<img|javascript:|Hidden|border-radius|display:flex|display:grid/i);
    expect(result.plain).toContain('Work: https://example.org/work');
    expect(result.plain).toContain('Your Role | Your Company');
  });
  it('includes the hosted image only after an explicit choice', () => {
    const p = {...defaultProfile, photoUrl:'https://example.org/image.jpg'};
    expect(prepareCorporateExport(p, {includeHostedImage:true}).html).toContain('src="https://example.org/image.jpg"');
    expect(prepareCorporateExport({...p,photoUrl:'data:image/png;base64,eA=='},{includeHostedImage:true}).html).not.toContain('<img');
  });
  it('creates a related MIME part with a matching CID and a separate plain-text alternative', () => {
    const image = {type:'image/png', bytes:Uint8Array.from([137,80,78,71]), width:80,height:40};
    const eml = createCorporateMessage({...defaultProfile,fullName:'Língani'}, image, 'fixed-id');
    expect(eml).toContain('X-Unsent: 1\r\n');
    expect(eml).not.toMatch(/^To:|^From:/m);
    expect(eml).toContain('Content-ID: <logo-fixed-id@signature.local>');
    expect(eml).toContain('Content-Disposition: inline; filename="signature.png"');
    const payload = [...eml.matchAll(/Content-Transfer-Encoding: base64\r\n(?:[^\r\n]+\r\n)*\r\n([A-Za-z0-9+/=\r\n]+?)(?=\r\n--)/g)].map(part=>Buffer.from(part[1],'base64'));
    expect(payload).toHaveLength(3);
    expect(payload[0].toString('utf8')).toContain('Língani');
    expect(payload[1].toString('utf8')).toContain('src="cid:logo-fixed-id@signature.local"');
    expect(payload[1].toString('utf8')).toContain('height="50"');
    expect([...payload[2]]).toEqual([...image.bytes]);
    expect(eml.split('\r\n').every(line=>line.length<=998)).toBe(true);
    expect(()=>createCorporateMessage(defaultProfile,{...image,type:'image/svg+xml'},'bad')).toThrow();
    expect(()=>createCorporateMessage(defaultProfile,image,'bad\r\nTo: someone')).toThrow();
  });
  it('reads only supported image content when inline export is requested', async () => {
    const close=vi.fn();
    vi.stubGlobal('fetch',vi.fn(async()=>new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'image/png'}})));
    vi.stubGlobal('createImageBitmap',vi.fn(async()=>({width:10,height:20,close})));
    const image=await readCorporateInlineImage('https://example.org/logo.png');
    expect([...image.bytes]).toEqual([1,2,3]);
    expect(image.height).toBe(20);
    expect(close).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith('https://example.org/logo.png',expect.objectContaining({credentials:'omit',referrerPolicy:'no-referrer'}));
    await expect(readCorporateInlineImage('http://example.org/logo.png')).rejects.toThrow();
    vi.stubGlobal('fetch',vi.fn(async()=>new Response('not an image',{headers:{'Content-Type':'text/html'}})));
    await expect(readCorporateInlineImage('https://example.org/logo.png')).rejects.toThrow('PNG and JPEG');
  });
});
