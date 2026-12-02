import type { IExecuteFunctions, IHttpRequestOptions, IDataObject, JsonObject } from 'n8n-workflow';
import { NodeApiError, randomString, sleep } from 'n8n-workflow';

export type Field = {
	name: string;
	in: 'path' | 'query' | 'body';
	type: 'string' | 'number' | 'boolean' | 'options' | 'json';
	required: boolean;
	description: string;
	default?: string | number | boolean;
	options?: string[];
	object?: true;
};

export type Operation = {
	resource: string;
	resourceName: string;
	operation: string;
	name: string;
	action: string;
	description: string;
	method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	path: string;
	fields: Field[];
	paging?: 'skip' | 'page';
	skipIsPage?: true;
	shortPages?: true;
	pageMax?: number;
	itemsPath?: string;
	upload?: { field: 'attachment' | 'csvFile'; required: boolean };
	download?: true;
	confirm?: true;
	custom?: true;
	collection?: string;
};

type ApiError = {
	code?: string;
	message?: string;
	required_scope?: string;
	sequences?: { name: string }[];
};

const DEFAULT_BASE_URL = 'https://run.salesblink.io/api/public/v1.0.0';

export function get(obj: unknown, path: string): unknown {
	if (!path) return obj;
	return path
		.split('.')
		.reduce((o: unknown, k) => (o == null ? undefined : (o as IDataObject)[k]), obj);
}

export async function salesblinkRequest(
	ctx: IExecuteFunctions,
	method: IHttpRequestOptions['method'],
	path: string,
	qs: IDataObject = {},
	body?: IDataObject,
	extra: Partial<IHttpRequestOptions> = {},
	itemIndex = 0,
): Promise<unknown> {
	const creds = await ctx.getCredentials('salesblinkApi');
	const url = String(creds.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '') + path;
	const options: IHttpRequestOptions = {
		method,
		url,
		qs,
		json: true,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
		...extra,
	};
	if (body !== undefined && Object.keys(body).length > 0 && !options.body) options.body = body;

	for (let attempt = 1; ; attempt++) {
		const res = await ctx.helpers.httpRequestWithAuthentication.call(ctx, 'salesblinkApi', options);
		const { statusCode } = res;
		let data: unknown = res.body;
		if (statusCode === 429) {
			const wait = Number((data as IDataObject | undefined)?.retryAfter) || Number(res.headers?.['retry-after']) || 60;
			// long windows (email-verify, signup) are never slept on
			if (wait <= 60 && attempt < 3) {
				await sleep(wait * 1000);
				continue;
			}
		}
		if (statusCode >= 400) {
			if (Buffer.isBuffer(data) || data instanceof ArrayBuffer) {
				try {
					data = JSON.parse(Buffer.from(data as ArrayBuffer).toString('utf8'));
				} catch {
					data = {};
				}
			}
			const d = (data && typeof data === 'object' ? data : {}) as ApiError;
			const description = [
				d.code,
				d.required_scope ? `required_scope: ${d.required_scope}` : '',
				Array.isArray(d.sequences) ? d.sequences.map((s) => s.name).join(', ') : '',
				d.code === 'IN_USE' ? 'Repeat with Force enabled to override' : '',
			]
				.filter(Boolean)
				.join('. ');
			throw new NodeApiError(ctx.getNode(), d as JsonObject, {
				httpCode: String(statusCode),
				message: d.message ?? `HTTP ${statusCode}`,
				description,
				itemIndex,
			});
		}
		return data;
	}
}

export async function salesblinkRequestAllItems(
	ctx: IExecuteFunctions,
	op: Operation,
	path: string,
	qs: IDataObject,
	body: IDataObject | undefined,
	itemIndex: number,
): Promise<IDataObject[]> {
	const size = op.pageMax ?? 100;
	const all: IDataObject[] = [];
	let prevFirst: unknown;
	for (let n = 0; ; n++) {
		const paging =
			op.paging === 'page'
				? { per_page: size, page: n + 1 }
				: { limit: size, skip: op.skipIsPage ? n : n * size };
		const res = await salesblinkRequest(ctx, op.method, path, { ...qs, ...paging }, body, {}, itemIndex);
		const items = (get(res, op.itemsPath ?? '') ?? []) as IDataObject[];
		// a server that ignores skip would return the same page forever
		if (items.length && n > 0 && JSON.stringify(items[0]) === JSON.stringify(prevFirst)) break;
		all.push(...items);
		// shortPages: the server dedupes after paging, so only an empty page is the end
		if (items.length < (op.shortPages ? 1 : size)) break;
		prevFirst = items[0];
	}
	return all;
}

export function buildMultipart(
	fields: IDataObject,
	files: { field: string; fileName: string; mimeType?: string; data: Buffer }[],
): { body: Buffer; headers: Record<string, string> } {
	const b = '----n8nSalesBlink' + randomString(24);
	const parts: Buffer[] = [];
	for (const [k, v] of Object.entries(fields)) {
		const s = typeof v === 'string' ? v : v !== null && typeof v === "object" ? JSON.stringify(v) : String(v);
		parts.push(Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${s}\r\n`, 'utf8'));
	}
	for (const f of files) {
		const name = f.fileName.replace(/["\r\n]/g, '');
		parts.push(
			Buffer.from(
				`--${b}\r\nContent-Disposition: form-data; name="${f.field}"; filename="${name}"\r\nContent-Type: ${f.mimeType || 'application/octet-stream'}\r\n\r\n`,
				'utf8',
			),
			f.data,
			Buffer.from('\r\n'),
		);
	}
	parts.push(Buffer.from(`--${b}--\r\n`));
	return { body: Buffer.concat(parts), headers: { 'Content-Type': `multipart/form-data; boundary=${b}` } };
}
