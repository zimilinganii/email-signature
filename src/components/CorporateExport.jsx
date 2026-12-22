import { useState } from 'react';
import { copySignature } from '../utils/copySignature';
import { prepareCorporateExport, corporateImageSource, readCorporateInlineImage, createCorporateMessage } from '../utils/corporateExport';

function saveFile(contents, type, name) {
  const url = URL.createObjectURL(new Blob([contents], {type}));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CorporateExport({ profile, invalid }) {
  const [includeImage, setIncludeImage] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const source = corporateImageSource(profile);
  const hosted = !!source && source.startsWith('https://');
  const selected = prepareCorporateExport(profile, { includeHostedImage: hosted && includeImage });
  const noImage = prepareCorporateExport(profile);
  async function copy(result) {
    try {
      await copySignature(result.html, result.plain);
      setStatus('Copied. Paste normally into your Outlook signature settings, then save.');
    } catch (e) { setStatus(e.message); }
  }
  async function embeddedMessage() {
    setBusy(true); setStatus('Preparing the inline image…');
    try {
      const image = await readCorporateInlineImage(source);
      saveFile(createCorporateMessage(profile, image), 'message/rfc822', 'corporate-signature-test.eml');
      setStatus('Downloaded an unsent email. Open it in a compatible mail client; this does not install a signature.');
    } catch (e) { setStatus(e.message); }
    finally { setBusy(false); }
  }
  return <details className="panel corporate-export" style={{marginTop:16}}>
    <summary style={{fontWeight:700,cursor:'pointer'}}>Corporate / Outlook export</summary>
    <p className="hint">A simpler email-safe layout using real text and standard fonts. Available without uploading an image or connecting an account.</p>
    {hosted && <label className="checkbox" style={{whiteSpace:'normal'}}><input type="checkbox" checked={includeImage} onChange={e=>setIncludeImage(e.target.checked)}/>Include hosted logo or photo (recipient may block it)</label>}
    <div className="signature-scroll" style={{padding:'14px 0',background:'#fff',overflowWrap:'anywhere'}} data-testid="corporate-preview" dangerouslySetInnerHTML={{__html:selected.html}}/>
    <div className="actions" style={{display:'flex',flexWrap:'wrap',gap:8}}>
      <button className="primary" disabled={invalid} onClick={()=>copy(selected)}>Copy for Outlook</button>
      {hosted && includeImage && <button className="secondary" disabled={invalid} onClick={()=>copy(noImage)}>Copy without any images</button>}
      <button className="secondary" disabled={invalid} onClick={()=>saveFile(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Corporate signature</title><body>${selected.html}</body></html>`,'text/html','corporate-signature.html')}>Download corporate HTML</button>
    </div>
    <p className="hint">For a reusable signature with no remote image dependency, use the image-free copy (the default). Insert your company-approved logo in Outlook's signature editor if permitted. If your organisation uses a centrally managed signature, follow its IT policy.</p>
    <button className="secondary" disabled={invalid || !source || busy} onClick={embeddedMessage}>{busy?'Preparing…':'Download inline-image test email (.eml)'}</button>
    <p className="hint">Optional: embed the selected PNG/JPEG in a portable email draft using CID. No email is sent. This is a test email, not a signature installer. Some clients may still strip images. Company-approved images only.</p>
    <p className="notice" role="status" aria-live="polite">{status}</p>
    <a href="https://support.microsoft.com/en-us/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook" target="_blank" rel="noopener noreferrer">Outlook setup guide ↗</a>
  </details>;
}
