#!/usr/bin/env node
// Dev harness: runs the built node's execute() against a local API without n8n.
// Usage: node scripts/run-local.js <params.json>
// File: { baseUrl, apiKey, params: {...}, items?: [{ json, binary?: { prop: { data(base64), fileName, mimeType } } }] }
// shortcut: imitates n8n's helpers, so it does not replace one real n8n run.
const fs = require('fs');
const path = require('path');
const { SalesBlink } = require(path.join(__dirname, '../dist/nodes/SalesBlink/SalesBlink.node.js'));

const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const items = cfg.items || [{ json: {} }];
const node = { name: 'SalesBlink', type: 'salesBlink' };
const dig = (o, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);

const ctx = {
	getInputData: () => items,
	getNodeParameter: (name, i, fallback) => {
		const v = dig(cfg.params, name);
		if (v === undefined) {
			if (fallback === undefined) throw new Error(`Missing parameter ${name}`);
			return fallback;
		}
		return v;
	},
	getCredentials: async () => ({ apiKey: cfg.apiKey, baseUrl: cfg.baseUrl }),
	getNode: () => node,
	continueOnFail: () => false,
	helpers: {
		httpRequestWithAuthentication: async (_cred, o) => {
			const url = new URL(o.url);
			for (const [k, v] of Object.entries(o.qs || {})) url.searchParams.set(k, String(v));
			const headers = { Authorization: cfg.apiKey, ...(o.headers || {}) };
			let body;
			if (Buffer.isBuffer(o.body)) body = o.body;
			else if (o.body) { body = JSON.stringify(o.body); headers['Content-Type'] = 'application/json'; }
			const res = await fetch(url, { method: o.method, headers, body });
			const raw = Buffer.from(await res.arrayBuffer());
			let parsed = raw;
			if (o.encoding !== 'arraybuffer') {
				try { parsed = JSON.parse(raw.toString('utf8')); } catch { parsed = raw.toString('utf8'); }
			}
			return { statusCode: res.status, headers: Object.fromEntries(res.headers), body: parsed };
		},
		assertBinaryData: (i, prop) => {
			const b = items[i].binary && items[i].binary[prop];
			if (!b) throw new Error(`No binary data in "${prop}"`);
			return b;
		},
		getBinaryDataBuffer: async (i, prop) => Buffer.from(items[i].binary[prop].data, 'base64'),
		prepareBinaryData: async (buf, fileName, mimeType) => ({ data: buf.toString('base64'), fileName, mimeType }),
	},
};

new SalesBlink().execute.call(ctx).then(
	([out]) => console.log(JSON.stringify(out, null, 2)),
	(e) => {
		console.error(JSON.stringify({ message: e.message, description: e.description, httpCode: e.httpCode }, null, 2));
		process.exit(1);
	},
);
