# Online receipt reader

An optional Cloudflare Worker that reads receipt photos more accurately than a phone can. Splitify works without it: while the `RECEIPT_READER_URLS` list in `js/receipt.js` is empty, receipts are read on the device.

It uses the `@cf/qwen/qwen3.8-27b` model on Cloudflare Workers AI. There are no API keys, and the worker stores nothing.

## Set it up in the Cloudflare dashboard

1. Create a free Cloudflare account. Stay on the Workers Free plan and don't add a card.
2. Open **Workers & Pages** and create a Worker from the "Hello World" starter. Name it `splitify-receipt` and deploy it.
3. Open the Worker's settings, add a **Workers AI** binding, and name it exactly `AI`.
4. Choose **Edit code**, replace everything with the contents of `worker.js`, and deploy.
5. Add the Worker's address to the `RECEIPT_READER_URLS` list in `js/receipt.js`, then upload `js/receipt.js`.

With the Wrangler command line tool, `wrangler deploy` in this folder does steps 2 to 4 and also adds a limit per visitor.

## Limits

- The Workers Free plan includes 10,000 Neurons of AI use per day. Past that, requests fail until the next day, and Splitify reads on the device instead.
- Only requests from the address in `ALLOWED_ORIGINS` are accepted. This stops other websites, but not someone who fakes the address with a script.

## Privacy

Cloudflare says Workers AI doesn't keep inputs after answering and doesn't train on them: [Workers AI data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/).
