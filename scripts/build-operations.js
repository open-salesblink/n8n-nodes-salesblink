#!/usr/bin/env node
// Generates nodes/SalesBlink/operations.json from the public OpenAPI spec.
// `--check` rebuilds in memory and exits 1 if the committed file is stale.
const fs = require('fs');
const path = require('path');

const SPEC = path.join(__dirname, '../../../workers/api-docs/openapi.json');
const OUT = path.join(__dirname, '../nodes/SalesBlink/operations.json');

// Operation labels per n8n UX guidelines: name in Title Case without the resource, action in sentence case without articles.
// Operations missing here fall back to the OpenAPI summary.
const LABELS = {
	"auth.signup": ["Create Account", "Create account"],
	"auth.getSignupLink": ["Get Signup Login Link", "Get signup login link"],
	"billing.getAddCardLoginLink": ["Get Add Card Login Link", "Get add card login link"],
	"billing.getRemoveCardLoginLink": ["Get Remove Card Login Link", "Get remove card login link"],
	"list.getAllLists": ["Get Many", "Get many lists"],
	"list.createList": ["Create", "Create list"],
	"list.getList": ["Get", "Get list"],
	"list.updateList": ["Update", "Update list"],
	"list.archiveList": ["Archive or Unarchive", "Archive or unarchive list"],
	"list.addContacts": ["Add Leads", "Add leads to list"],
	"lead.getLeads": ["Get Many in List", "Get many leads in list"],
	"lead.removeContact": ["Remove From List", "Remove lead from list"],
	"lead.updateLead": ["Update", "Update lead"],
	"lead.moveLead": ["Move to Another List", "Move lead to another list"],
	"lead.unsubscribeLeadGlobally": ["Unsubscribe Globally", "Unsubscribe lead globally"],
	"lead.archiveContact": ["Archive or Unarchive", "Archive or unarchive lead"],
	"lead.getLeadActivityByEmail": ["Get Activity by Email", "Get lead activity by email"],
	"lead.getLeadActivityById": ["Get Activity by ID", "Get lead activity by ID"],
	"template.getAllTemplates": ["Get Many", "Get many templates"],
	"template.createTemplate": ["Create", "Create template"],
	"template.getTemplate": ["Get", "Get template"],
	"template.updateTemplate": ["Update", "Update template"],
	"template.archiveTemplate": ["Archive or Unarchive", "Archive or unarchive template"],
	"inbox.getInboxThreads": ["Get Threads", "Get inbox threads"],
	"inbox.getThreadMessages": ["Get Thread Messages", "Get inbox thread messages"],
	"inbox.sendReply": ["Send Reply", "Send reply from inbox"],
	"inbox.updateMailState": ["Update Mail State", "Update inbox mail state"],
	"inbox.forwardInboxMessage": ["Forward Message", "Forward inbox message"],
	"sequence.getAllSequences": ["Get Many", "Get many sequences"],
	"sequence.createSequence": ["Create", "Create sequence"],
	"sequence.getSequence": ["Get", "Get sequence"],
	"sequence.updateSequence": ["Update", "Update sequence"],
	"sequence.getSequenceStats": ["Get Stats", "Get sequence stats"],
	"sequence.cloneSequence": ["Clone", "Clone sequence"],
	"sequence.archiveSequence": ["Archive or Unarchive", "Archive or unarchive sequence"],
	"sequence.exportSequenceLeads": ["Export Leads", "Export sequence leads"],
	"sequence.updateSequenceStatus": ["Update Status", "Update sequence status"],
	"sequence.getSequenceLeads": ["Get Leads", "Get sequence leads"],
	"sequence.getLeadMessages": ["Get Lead Message History", "Get lead message history in sequence"],
	"sequence.unsubscribeLeadFromSequence": ["Remove Lead", "Remove lead from sequence"],
	"user.getAllUsers": ["Get Many", "Get many users"],
	"user.addUser": ["Add", "Add user"],
	"user.generateLoginLink": ["Generate Login Link", "Generate user login link"],
	"user.updateUser": ["Update", "Update user"],
	"mailbox.getAllSenders": ["Get Many", "Get many mailboxes"],
	"mailbox.getSenderConnectLink": ["Get Connect Link", "Get mailbox connect link"],
	"mailbox.getBulkSenderConnectLink": ["Get Bulk Upload Link", "Get bulk mailbox upload link"],
	"mailbox.addSender": ["Add SMTP Mailbox", "Add SMTP mailbox"],
	"mailbox.addBulkSenders": ["Add in Bulk", "Add mailboxes in bulk"],
	"mailbox.updateSender": ["Update", "Update mailbox"],
	"mailbox.reconnectSender": ["Reconnect", "Reconnect mailbox"],
	"mailbox.getSenderHealth": ["Get Health", "Get mailbox health"],
	"mailbox.getSenderWarmupStats": ["Get Warmup Stats", "Get mailbox warmup stats"],
	"mailbox.fetchSenderMessages": ["Fetch Messages", "Fetch mailbox messages"],
	"mailbox.fetchMultipleSenderMessages": ["Fetch Messages of Several Mailboxes", "Fetch messages of several mailboxes"],
	"mailbox.initializeGoogleOauth": ["Initialize Google OAuth", "Initialize Google OAuth for mailbox"],
	"mailbox.initializeOutlookOauth": ["Initialize Outlook OAuth", "Initialize Outlook OAuth for mailbox"],
	"folder.getAllFolders": ["Get Many", "Get many folders"],
	"folder.createFolder": ["Create", "Create folder"],
	"activity.getSent": ["Get Sent", "Get sent activity"],
	"activity.getOpens": ["Get Opens", "Get opens activity"],
	"activity.getClicks": ["Get Clicks", "Get clicks activity"],
	"activity.getReplies": ["Get Replies", "Get replies activity"],
	"workspace.getAllWorkspaces": ["Get Many", "Get many workspaces"],
	"workspace.createWorkspace": ["Create", "Create workspace"],
	"workspace.updateWorkspace": ["Update", "Update workspace"],
	"inboxPlacement.getInboxPlacementTests": ["Get Many", "Get many inbox placement tests"],
	"inboxPlacement.createInboxPlacementTest": ["Create", "Create inbox placement test"],
	"inboxPlacement.pauseInboxPlacementTest": ["Stop", "Stop inbox placement test"],
	"inboxPlacement.deleteInboxPlacementTest": ["Delete", "Delete inbox placement test"],
	"report.getReports": ["Get Many", "Get many reports"],
	"domain.getCustomDomains": ["Get Custom Domains", "Get custom domains"],
	"domain.searchDomains": ["Search", "Search domains"],
	"signature.getSignatures": ["Get Many", "Get many email signatures"],
	"dfy.getDfyOrderLink": ["Get Order Login Link", "Get DFY order login link"],
	"dfy.getDfyOrders": ["Get Orders", "Get DFY orders"],
	"dfy.getDfyMailboxLink": ["Get Add-Mailbox Login Link", "Get DFY add-mailbox login link"],
	"dfy.getDfyMailboxCancelLink": ["Get Mailbox Cancel Login Link", "Get DFY mailbox cancel login link"],
	"warmupLink.getWarmupLinks": ["Get Many", "Get many warmup links"],
	"apiKey.getApiKeys": ["Get Many", "Get many API keys"],
	"apiKey.getApiKeyCreateLink": ["Get Management Login Link", "Get API key management login link"],
	"apiKey.deleteApiKey": ["Delete", "Delete API key"],
	"apiKey.getApiKeyRefreshLink": ["Get Refresh Login Link", "Get API key refresh login link"],
	"analytics.getAnalyticsOverall": ["Get Overall", "Get overall analytics"],
	"analytics.getAnalyticsDaily": ["Get Daily", "Get daily analytics"],
	"analytics.getAnalyticsLeadStats": ["Get Lead Stats", "Get lead-level analytics"],
	"analytics.getAnalyticsMailboxStats": ["Get Mailbox Stats", "Get mailbox analytics"],
	"blocklist.getBlocklist": ["Get Many", "Get many blocklist entries"],
	"blocklist.addToBlocklist": ["Add", "Add to blocklist"],
	"blocklist.deleteAllBlocklist": ["Delete All", "Delete all blocklist entries"],
	"blocklist.removeFromBlocklist": ["Remove", "Remove from blocklist"],
	"blocklist.previewRemoveFromBlocklist": ["Preview Remove", "Preview remove from blocklist"],
	"blocklist.checkBlocklist": ["Check", "Check blocklist"],
	"blocklist.deleteBlocklistEntry": ["Delete by ID", "Delete blocklist entry by ID"],
	"blocklist.previewDeleteBlocklistEntry": ["Preview Delete by ID", "Preview delete blocklist entry by ID"],
	"emailVerification.verifyEmail": ["Verify", "Verify email address"],
	"account.verifyAccount": ["Verify", "Verify account"],
};

// n8n UX guidelines: boolean descriptions start with "Whether". Sentences about how the raw API reads
// a value are dropped: the node never sends a false filter.
const BOOL_DESC = {
	"true to archive, false to unarchive": "Whether to archive (on) or unarchive (off)",
	"Mark as read (false) or unread (true)": "Whether to mark as unread (on) or read (off)",
	"Pause (true) or resume (false) the sequence. Resuming a draft launches it.": "Whether to pause (on) or resume (off) the sequence. Resuming a draft launches it.",
	"Include template tests when true": "Whether to include template tests",
	"Approval of the conversation's replies. Set it to `true` to approve an AI reply that is waiting for approval. Only roles that can approve emails in the Outbox may do this.": "Whether to approve an AI reply that is waiting for approval. Only roles that can approve emails in the Outbox may do this.",
	"Ignored when creating. Star the sequence afterwards with PATCH /sequences/{id}.": "Whether to star the sequence. Ignored when creating: star it afterwards with Sequence → Update.",
	"Default true: the sequence is saved as a draft and sends nothing. Send false to launch it now or at scheduledAt.": "Whether to save the sequence as a draft that sends nothing (on by default). Turn it off to launch it now or at scheduledAt.",
	"Set to true by SalesBlink when autoPause paused the sequence because of bounces": "Whether auto-pause paused the sequence because of bounces. SalesBlink sets this.",
	"Accepted for compatibility, but currently not applied.": "Whether to apply this setting. Accepted for compatibility, but currently not applied.",
	"Ignored: inbox monitoring is always on for a mailbox with IMAP and off for an SMTP-only one.": "Whether to monitor the inbox. Ignored: inbox monitoring is always on for a mailbox with IMAP and off for an SMTP-only one.",
	"Mark/unmark the lead as starred. This is a contact setting, not a data field/column.": "Whether to star the lead. This is a contact setting, not a data field.",
};
const whether = (d) => {
	if (!d) return d;
	if (BOOL_DESC[d]) return BOOL_DESC[d];
	if (/^whether/i.test(d)) return d;
	d = d.split(/(?<=[.!?])\s+/).filter((x) => !/(any (non-empty |other )?value|leave it out|are accepted too)/i.test(x)).join(" ");
	d = d.replace(/^"([^"]+)"\.\s*/, "$1. ").replace(/^set (it )?to `true`( or `1`)? to /i, "").replace(/^enable\/disable /i, "enable ").replace(/^(star|mark) or un\w+ /i, "$1 ");
	const first = d.split(" ")[0];
	if (!/^[A-Z]{2,}/.test(first)) d = d[0].toLowerCase() + d.slice(1);
	return "Whether to " + d.replace(/\.$/, "");
};

const TAGS = {
	Account: ['account', 'Account'],
	Activity: ['activity', 'Activity'],
	Analytics: ['analytics', 'Analytics'],
	'API Keys': ['apiKey', 'API Key'],
	Authentication: ['auth', 'Auth'],
	Billing: ['billing', 'Billing'],
	Blocklist: ['blocklist', 'Blocklist'],
	DFY: ['dfy', 'DFY'],
	Domains: ['domain', 'Domain'],
	'Email Verification': ['emailVerification', 'Email Verification'],
	Folders: ['folder', 'Folder'],
	Inbox: ['inbox', 'Inbox'],
	'Inbox Placement': ['inboxPlacement', 'Inbox Placement'],
	Leads: ['lead', 'Lead'],
	Lists: ['list', 'List'],
	Mailboxes: ['mailbox', 'Mailbox'],
	OAuth: ['mailbox', 'Mailbox'],
	Reports: ['report', 'Report'],
	Sequences: ['sequence', 'Sequence'],
	'Sequence Stats': ['sequence', 'Sequence'],
	Signatures: ['signature', 'Signature'],
	Templates: ['template', 'Template'],
	Users: ['user', 'User'],
	Warmup: ['warmupLink', 'Warmup Link'],
	Workspaces: ['workspace', 'Workspace'],
};

const attachment = { upload: { field: 'attachment', required: false } };
const OVERRIDES = {
	'POST /contacts': { resource: 'list', operation: 'addContacts', custom: true },
	'GET /sent': { operation: 'getSent', collection: 'filters' },
	'GET /opens': { operation: 'getOpens', collection: 'filters' },
	'GET /clicks': { operation: 'getClicks', collection: 'filters' },
	'GET /replies': { operation: 'getReplies', collection: 'filters' },
	'GET /lists/{id}/leads': { itemsPath: 'data.contacts' },
	'GET /inbox': { itemsPath: 'data.result' },
	'GET /sequences/{id}/export': { download: true },
	'POST /templates': attachment,
	'PATCH /templates/{id}': attachment,
	'POST /inbox/{messageId}/reply': attachment,
	'POST /inbox/{messageId}/forward': attachment,
	'POST /senders/add-bulk-senders': { upload: { field: 'csvFile', required: true } },
	'DELETE /unsubscribe': { confirm: true },
	'GET /senders/{id}/warmup-stats': { noSplit: true },
	'GET /analytics/daily': { noSplit: true },
	'GET /sequences/{id}/leads': { shortPages: true }, // dedupes leads after skip/limit
};

const RESERVED = ['resource', 'operation', 'returnAll', 'limit', 'binaryPropertyName',
	'attachmentBinaryProperties', 'confirmDeleteAll', 'additionalFields', 'filters'];
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function build() {
	const spec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
	const resolve = (o) => {
		if (!o || typeof o !== 'object') return o;
		if (o.$ref) {
			const target = o.$ref.replace('#/', '').split('/').reduce((a, k) => a[k], spec);
			return resolve(target);
		}
		return o;
	};
	const used = new Set();
	const seenOps = new Set();
	const ops = [];
	const camel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

	for (const [p, item] of Object.entries(spec.paths)) {
		for (const method of METHODS) {
			const o = item[method];
			if (!o) continue;
			const key = `${method.toUpperCase()} ${p}`;
			used.add(key);
			const ov = OVERRIDES[key] || {};
			if (o.tags.length !== 1 || !TAGS[o.tags[0]]) throw new Error(`${key}: unmapped tag ${o.tags}`);
			const [resource, resName] = TAGS[o.tags[0]];
			const op = {
				resource: ov.resource || resource,
				resourceName: ov.resource ? TAGS.Lists[1] : resName,
				operation: ov.operation || camel(o.operationId),
				name: o.summary,
				action: o.summary,
				description: (o.description || o.summary).split(/\n/)[0].replace(/(?<=[.!?])\s.*$/, ''),
				method: method.toUpperCase(),
				path: p,
				fields: [],
			};
			const id = `${op.resource}.${op.operation}`;
			if (seenOps.has(id)) throw new Error(`duplicate operation ${id}`);
			seenOps.add(id);
			if (LABELS[id]) [op.name, op.action] = LABELS[id];

			const params = [...(item.parameters || []), ...(o.parameters || [])].map(resolve);
			const byName = {};
			for (const q of params) byName[`${q.in}:${q.name}`] = q;
			const add = (name, where, schema, required, description) => {
				schema = resolve(schema);
				if (op.fields.some((f) => f.name === name)) throw new Error(`${key}: duplicate field ${name}`);
				const f = { name, in: where, required: !!required, description: description || schema.description || '' };
				if (schema.enum) { f.type = 'options'; f.options = schema.enum.map(String); }
				else if (schema.type === 'integer' || schema.type === 'number') f.type = 'number';
				else if (schema.type === 'boolean') { f.type = 'boolean'; f.description = whether(f.description); }
				else if (schema.type === 'array' || schema.type === 'object') f.type = 'json';
				else f.type = 'string';
				if (schema.type === 'object') f.object = true;
				if (schema.default !== undefined) f.default = schema.default;
				op.fields.push(f);
			};
			for (const q of Object.values(byName)) add(q.name, q.in, q.schema || {}, q.required, q.description);

			const rb = o.requestBody && resolve(o.requestBody).content;
			if (rb) {
				const media = rb['application/json'] || rb['multipart/form-data'];
				const schema = resolve(media.schema);
				const req = schema.required || [];
				for (const [n, s] of Object.entries(schema.properties || {})) add(n, 'body', s, req.includes(n));
			}
			if (ov.upload) {
				op.fields = op.fields.filter((f) => f.name !== ov.upload.field);
				op.upload = ov.upload;
			}

			// paging
			const names = op.fields.filter((f) => f.in === 'query').map((f) => f.name);
			const qp = (n) => byName[`query:${n}`];
			let sizeParam;
			if (names.includes('limit') && names.includes('skip')) { op.paging = 'skip'; sizeParam = qp('limit'); }
			else if (names.includes('page') && names.includes('per_page')) { op.paging = 'page'; sizeParam = qp('per_page'); }
			if (op.paging) {
				op.pageMax = sizeParam.schema.maximum || 100;
				// some endpoints take `skip` as a 0-based page number, not a row offset
				if (op.paging === 'skip' && /^(a )?page number/i.test(qp('skip').description || '')) op.skipIsPage = true;
				op.fields = op.fields.filter((f) => !['limit', 'skip', 'page', 'per_page'].includes(f.name));
			}
			for (const f of op.fields) {
				if (RESERVED.includes(f.name) && !(f.name === 'limit' && !op.paging)) throw new Error(`${key}: reserved field ${f.name}`);
			}

			// itemsPath
			const ok = Object.entries(o.responses || {}).find(([c]) => /^2/.test(c));
			const rs = ok && ok[1].content && ok[1].content['application/json'] && resolve(ok[1].content['application/json'].schema);
			if (rs && rs.type === 'array') op.itemsPath = '';
			else if (rs && rs.properties && rs.properties.data && resolve(rs.properties.data).type === 'array') op.itemsPath = 'data';
			if (ov.itemsPath !== undefined) op.itemsPath = ov.itemsPath;
			if (ov.noSplit) delete op.itemsPath;
			for (const k of ['download', 'confirm', 'custom', 'collection', 'shortPages']) if (ov[k]) op[k] = ov[k];
			ops.push(op);
		}
	}
	for (const k of Object.keys(OVERRIDES)) if (!used.has(k)) throw new Error(`override ${k} matches no spec operation`);
	return JSON.stringify(ops, null, '\t') + '\n';
}

// the public mirror has no monorepo spec, so there is nothing to compare against
if (process.argv.includes('--check') && !fs.existsSync(SPEC)) {
	console.log('operations.json: OpenAPI spec not found (mirrored repo), check skipped');
	process.exit(0);
}
const out = build();
if (process.argv.includes('--check')) {
	// a Windows checkout (core.autocrlf) has CRLF line endings; git stores LF
	const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
	if (cur !== out) { console.error('operations.json is stale: run `npm run ops`'); process.exit(1); }
	console.log(`operations.json is up to date (${JSON.parse(out).length} operations)`);
} else {
	fs.writeFileSync(OUT, out);
	console.log(`wrote ${JSON.parse(out).length} operations`);
}
