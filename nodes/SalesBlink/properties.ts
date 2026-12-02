import type { INodeProperties } from 'n8n-workflow';
import type { Field, Operation } from './GenericFunctions';
import operationsJson from './operations.json';

export const operations = operationsJson as unknown as Operation[];

const title = (s: string) =>
	s
		.replace(/([a-z])([A-Z])/g, '$1 $2')
		.split('_')
		.map((w) => w.charAt(0).toUpperCase() + w.slice(1))
		.join(' ')
		.replace(/\bId\b/g, 'ID');

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

function fieldProperty(f: Field, show: INodeProperties['displayOptions']): INodeProperties {
	const jsonHint = f.object ? 'JSON, e.g. {"key": "value"}' : 'JSON, e.g. ["id1","id2"]';
	const p = {
		displayName: title(f.name),
		name: f.name,
		type: f.type === 'json' ? 'string' : f.type,
		default: '',
		description: f.type === 'json' ? `${f.description} ${jsonHint}`.trim() : f.description,
		displayOptions: show,
	} as INodeProperties;
	if (show && f.required) p.required = true;
	if (f.type === 'number') p.default = f.default ?? 0;
	else if (f.type === 'boolean') p.default = f.default ?? false;
	else if (f.type === 'options') {
		p.options = f.options!.map((v) => ({ name: v, value: v }));
		p.default = f.options!.includes(String(f.default)) ? f.default : f.options![0];
	} else if (f.type === 'json') p.default = f.object ? '{}' : '[]';
	else p.default = f.default ?? '';
	if (f.type === 'json') p.typeOptions = { rows: 4 };
	if (/password/i.test(f.name)) p.typeOptions = { password: true };
	return p;
}

// The legacy addContacts block: names and shapes are kept for saved workflows.
const contactFields = [
	'City', 'Company_Name', 'Country', 'Department', 'Email', 'First_Name', 'Job_Title',
	'Last_Name', 'Office_Phone', 'Phone', 'State', 'Street', 'Website',
];
const legacyAddContacts = (op: Operation): INodeProperties[] => {
	const show = { show: { resource: ['list'], operation: ['addContacts'] } };
	const extra = op.fields.filter((f) => f.name === 'source' || f.name === 'source_reference');
	return [
		{
			displayName: 'List ID',
			name: 'list_id',
			type: 'string',
			required: true,
			default: '',
			description: 'The ID of the list to add contacts to',
			displayOptions: show,
		},
		{
			displayName: 'Contacts',
			name: 'contacts',
			type: 'fixedCollection',
			typeOptions: { multipleValues: true },
			required: true,
			description: 'One or more contacts to add',
			default: [],
			displayOptions: show,
			options: [
				{
					displayName: 'Contact',
					name: 'contact',
					values: contactFields.map((n) => ({
						displayName: title(n),
						name: n,
						type: 'string' as const,
						required: n === 'Email',
						default: '',
						description: n === 'Email' ? 'The email address of the contact' : `${title(n)} of the contact (optional)`,
					})),
				},
			],
		},
		{
			displayName: 'Custom Fields',
			name: 'customFields',
			type: 'fixedCollection',
			typeOptions: { multipleValues: true },
			default: [],
			description: 'Add custom contact fields. Names are saved in snake_case (for example "Favourite Color" becomes favourite_color).',
			displayOptions: show,
			options: [
				{
					displayName: 'Field',
					name: 'field',
					values: [
						{ displayName: 'Name', name: 'name', type: 'string', required: true, default: '', description: 'The name of the custom field' },
						{ displayName: 'Value', name: 'value', type: 'string', required: true, default: '', description: 'The value of the custom field' },
					],
				},
			],
		},
		{
			displayName: 'Remove Duplicates',
			name: 'remove_duplicates',
			type: 'boolean',
			default: true,
			description: 'Whether to remove duplicate contacts',
			displayOptions: show,
		},
		collectionProperty('additionalFields', 'Additional Fields', extra, show),
	];
};

function collectionProperty(
	name: string,
	displayName: string,
	fields: Field[],
	show: INodeProperties['displayOptions'],
): INodeProperties {
	return {
		displayName,
		name,
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show,
		options: fieldsToOptions(fields),
	};
}

function fieldsToOptions(fields: Field[]): INodeProperties[] {
	return fields
		.map((f) => fieldProperty(f, undefined))
		.map((p) => {
			delete p.displayOptions;
			return p;
		})
		.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

function operationProperties(op: Operation): INodeProperties[] {
	const show = { show: { resource: [op.resource], operation: [op.operation] } };
	if (op.custom) return legacyAddContacts(op);
	const props: INodeProperties[] = op.fields.filter((f) => f.required).map((f) => fieldProperty(f, show));
	const optional = op.fields.filter((f) => !f.required);
	if (op.upload?.required) {
		props.push({ displayName: 'Input Binary Field', name: 'binaryPropertyName', type: 'string', default: 'data', required: true, description: 'Name of the input binary field that holds the file', displayOptions: show });
	}
	if (op.download) {
		props.push({ displayName: 'Put Output File in Field', name: 'binaryPropertyName', type: 'string', default: 'data', required: true, description: 'Name of the output binary field to put the file in', displayOptions: show });
	}
	if (op.confirm) {
		props.push({ displayName: 'Confirm Delete All', name: 'confirmDeleteAll', type: 'boolean', default: false, description: 'Whether to really delete every blocklist entry in this workspace. This cannot be undone.', displayOptions: show });
	}
	if (optional.length || op.upload?.required === false) {
		const name = op.collection ?? 'additionalFields';
		const c = collectionProperty(name, name === 'filters' ? 'Filters' : 'Additional Fields', optional, show);
		if (op.upload?.required === false) {
			c.options = [
				...(c.options as INodeProperties[]),
				{ displayName: 'Attachment Binary Fields', name: 'attachmentBinaryProperties', type: 'string' as const, default: '', description: 'Comma-separated names of the input item binary fields to attach (up to 3). Leave empty to send no files.' },
			].sort((a, b) => a.displayName.localeCompare(b.displayName));
		}
		props.push(c);
	}
	if (op.paging) {
		props.push(
			{
				displayName: 'Return All',
				name: 'returnAll',
				type: 'boolean',
				default: false,
				description:
					'Whether to return all results or only up to a given limit',
				displayOptions: show,
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: op.pageMax },
				default: 50,
				description: 'Max number of results to return',
				displayOptions: { show: { ...show.show, returnAll: [false] } },
			},
		);
		// 0.1.x Activity returned the server's 100 rows, and saved workflows inherit this default
		if (op.resource === 'activity') props[props.length - 1].default = 100;
	}
	return props;
}

const opsByResource = new Map<string, Operation[]>();
for (const op of operations) opsByResource.set(op.resource, [...(opsByResource.get(op.resource) ?? []), op]);

const resourceOptions = [...opsByResource.entries()]
	.map(([value, ops]) => ({ name: ops[0].resourceName, value }))
	.sort(byName);

export const properties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: resourceOptions,
		default: 'list',
	},
];

for (const [resource, ops] of opsByResource) {
	const sorted = [...ops].sort(byName);
	const legacy: Record<string, string> = { list: 'addContacts', activity: 'getOpens' };
	const defaultOperation = legacy[resource] ?? sorted[0].operation;
	properties.push({
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: [resource] } },
		options: sorted.map((o) => ({ name: o.name, value: o.operation, action: o.action, description: o.description })),
		default: defaultOperation,
	});
	for (const op of sorted) properties.push(...operationProperties(op));
}
