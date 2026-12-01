// Run with a booking-specific fixed-amount payment request created in the Apex Payfast dashboard.
import { createHash, randomBytes } from 'node:crypto';
import { writeFile, mkdir } from 'node:fs/promises';
const [link] = process.argv.slice(2);
const url = new URL(link);
if (!['www.payfast.co.za','payfast.co.za','payment.payfast.io'].includes(url.host) ||
    url.protocol !== 'https:' || url.username || url.password || url.pathname === '/') {
  throw new Error('Supply a Payfast-hosted HTTPS payment request URL.');
}
const reference = randomBytes(12).toString('hex').toUpperCase();
const digest = createHash('sha256').update(reference).digest('hex');
const folder = new URL('../dist/quotes/',import.meta.url);
await mkdir(folder,{recursive:true});
await writeFile(new URL(digest+'.json',folder),JSON.stringify({link:url.href}),{flag:'wx'});
console.log('Publish the updated site, then share this checkout reference with the customer: '+reference);
