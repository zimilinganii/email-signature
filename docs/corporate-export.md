# Corporate / Outlook export

The original Personal and Business designs remain available. Open **Corporate / Outlook export** beneath the preview for a compact HTML-table layout with Arial, visible contact text and readable links. It works before Review & create and does not require Google sign-in, image hosting, or access to an organisation's account.

- **Copy for Outlook**: by default this includes no images whatsoever (including icons). Both HTML and plain-text clipboard formats are supplied. Paste normally into Settings → Accounts → Signatures (new Outlook/web) or File → Options → Mail → Signatures (classic Outlook).
- **Include hosted logo or photo**: optionally includes the existing public HTTPS image, which may still be blocked by the recipient. The image-free copy remains available. Do not upload confidential company images to a public image host without permission.
- **Download corporate HTML**: open the downloaded file and copy the rendered text, not the HTML source.
- For reusable signatures without a remote image, Outlook's own editor can insert a company-approved local logo. Verify the final received message; the app cannot control how Outlook stores or sends the image.
- **Download inline-image test email (.eml)**: generates a local, unsent MIME message with a plain-text alternative and HTML plus a PNG/JPEG embedded as a related CID attachment. It reads the selected image only on request (local data or public HTTPS with CORS); the image must be no larger than 1 MB. This does not install or send a signature. Open the message in a compatible client to inspect it; if the client treats it as a received item rather than an editable draft, create a new email instead. Some gateways still remove attachments.

## Verify with your organisation

Use approved dummy details first, then test new HTML messages internally and externally in classic Outlook, new Outlook, Outlook web, and Gmail. Verify text, clickable contact details, image-blocked display, reply/forward behavior, mobile, and dark mode. Check whether the corporate mail system appends or replaces signatures. Do not bypass corporate image or mail security controls. Organisation-wide managed signatures require IT approval and a separate integration; this export does not register an app in Microsoft 365.

[Microsoft signature setup](https://support.microsoft.com/en-us/outlook/mail/how-to-add-and-change-an-email-signature-in-outlook) · [Image blocking in classic Outlook](https://support.microsoft.com/en-us/outlook/block-or-unblock-automatic-picture-downloads-in-classic-outlook-email-messages) · [Organisation-wide signatures](https://learn.microsoft.com/microsoft-365/admin/setup/create-signatures-and-disclaimers).
