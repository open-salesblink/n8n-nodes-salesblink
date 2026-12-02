import {
	IDataObject,
	IHttpRequestOptions,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';
import { buildMultipart, get, Operation, salesblinkRequest, salesblinkRequestAllItems } from './GenericFunctions';
import { operations, properties } from './properties';

const SNAKE = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

export class SalesBlink implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'SalesBlink',
		name: 'salesBlink',
		icon: { light: 'file:salesblink.svg', dark: 'file:salesblink.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
		description: 'Interact with SalesBlink API',
		defaults: {
			name: 'SalesBlink',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		credentials: [
			{
				name: 'salesblinkApi',
				required: true,
			},
		],
		properties,
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const op = operations.find((o) => o.resource === resource && o.operation === operation);
				if (!op) throw new NodeOperationError(this.getNode(), `Unknown operation ${resource}.${operation}`, { itemIndex: i });
				let body: unknown;
				if (op.custom) {
					body = await addContacts(this, i);
				} else {
					body = await run(this, op, i);
				}
				const pair = { item: i };
				if (op.download) {
					const prop = this.getNodeParameter('binaryPropertyName', i) as string;
					const buf = Buffer.from(body as ArrayBuffer);
					const id = this.getNodeParameter('id', i) as string;
					const binary = await this.helpers.prepareBinaryData(buf, `sequence-${id}-leads.csv`, 'text/csv');
					returnData.push({ json: { sequence_id: id, bytes: buf.length }, binary: { [prop]: binary }, pairedItem: pair });
					continue;
				}
				if (op.itemsPath !== undefined && !op.custom) {
					let list = (Array.isArray(body) ? body : get(body, op.itemsPath) ?? []) as IDataObject[];
					// some endpoints (GET /users) ignore limit
					if (op.paging && !this.getNodeParameter('returnAll', i, false)) {
						list = list.slice(0, this.getNodeParameter('limit', i, 50) as number);
					}
					for (const json of list) returnData.push({ json, pairedItem: pair });
				} else {
					returnData.push({ json: body as IDataObject, pairedItem: pair });
				}
			} catch (e) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: e.message, description: e.description }, pairedItem: { item: i } });
					continue;
				}
				throw e instanceof NodeApiError || e instanceof NodeOperationError
					? e
					: new NodeApiError(this.getNode(), e as JsonObject, { itemIndex: i });
			}
		}
		return [returnData];
	}
}

async function run(ctx: IExecuteFunctions, op: Operation, i: number): Promise<unknown> {
	const node = ctx.getNode();
	const values: Record<string, unknown> = {};
	for (const f of op.fields.filter((f) => f.required)) values[f.name] = ctx.getNodeParameter(f.name, i);
	Object.assign(values, ctx.getNodeParameter(op.collection ?? 'additionalFields', i, {}) as IDataObject);

	let path = op.path;
	const qs: IDataObject = {};
	const body: IDataObject = {};
	for (const f of op.fields) {
		if (!(f.name in values)) continue;
		let v = values[f.name];
		if (f.type === 'json' && typeof v === 'string') {
			try {
				v = JSON.parse(v);
			} catch {
				throw new NodeOperationError(node, `${f.name} must be valid JSON`, { itemIndex: i });
			}
		}
		if (f.in === 'path') {
			// a blank, "." or ".." id collapses the route: DELETE /unsubscribe/ would hit DELETE /unsubscribe (delete all)
			if (v == null || /^\.{0,2}$/.test(String(v).trim())) throw new NodeOperationError(node, `${f.name} is required`, { itemIndex: i });
			path = path.replace(`{${f.name}}`, encodeURIComponent(String(v).trim()));
		}
		else if (f.in === 'query') {
			// the API reads boolean filters by presence, so starred=false would mean starred only
			if (v !== '' && v !== false) qs[f.name] = v as IDataObject[string];
		} else body[f.name] = v as IDataObject[string];
	}

	if (op.confirm && ctx.getNodeParameter('confirmDeleteAll', i, false) !== true) {
		throw new NodeOperationError(node, "Enable 'Confirm Delete All' to delete every blocklist entry", { itemIndex: i });
	}
	let extra: Partial<IHttpRequestOptions> = {};
	if (op.download) extra = { json: false, encoding: 'arraybuffer' };
	if (op.upload) {
		const props = op.upload.required
			? [ctx.getNodeParameter('binaryPropertyName', i) as string]
			: String((values.attachmentBinaryProperties as string) ?? '').split(',').map((s) => s.trim()).filter(Boolean);
		const files = [];
		for (const prop of props) {
			const bin = ctx.helpers.assertBinaryData(i, prop);
			files.push({
				field: op.upload.field,
				fileName: bin.fileName ?? 'file',
				mimeType: bin.mimeType,
				data: await ctx.helpers.getBinaryDataBuffer(i, prop),
			});
		}
		if (files.length) extra = buildMultipart(body, files);
	}
	if (op.paging && ctx.getNodeParameter('returnAll', i, false)) {
		return salesblinkRequestAllItems(ctx, op, path, qs, body, i);
	}
	if (op.paging) {
		qs[op.paging === 'page' ? 'per_page' : 'limit'] = ctx.getNodeParameter('limit', i, 50) as number;
		qs[op.paging === 'page' ? 'page' : 'skip'] = op.paging === 'page' ? 1 : 0;
	}
	return salesblinkRequest(ctx, op.method, path, qs, body, extra, i);
}

async function addContacts(ctx: IExecuteFunctions, i: number): Promise<unknown> {
	const node = ctx.getNode();
	const rawContacts = ctx.getNodeParameter('contacts.contact', i, []) as Array<Record<string, string>>;
	if (rawContacts.length > 500) throw new NodeOperationError(node, 'You can add at most 500 contacts per request', { itemIndex: i });

	const custom: Record<string, string> = {};
	for (const f of ctx.getNodeParameter('customFields.field', i, []) as Array<{ name: string; value: string }>) {
		const key = f.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
		if (!SNAKE.test(key)) {
			throw new NodeOperationError(node, `Custom field "${f.name}" cannot be converted to a valid snake_case name`, { itemIndex: i });
		}
		custom[key] = f.value;
	}
	const contacts = rawContacts.map((c) => {
		const out: Record<string, string> = {};
		for (const [k, v] of Object.entries(c)) if (v !== '') out[k.toLowerCase()] = v;
		return { ...out, ...custom };
	});
	return salesblinkRequest(ctx, 'POST', '/contacts', {}, {
		list_id: ctx.getNodeParameter('list_id', i) as string,
		contacts,
		remove_duplicates: ctx.getNodeParameter('remove_duplicates', i) as boolean,
		...(ctx.getNodeParameter('additionalFields', i, {}) as IDataObject),
	}, {}, i);
}
