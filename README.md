# n8n-nodes-salesblink

[![npm](https://img.shields.io/npm/v/n8n-nodes-salesblink)](https://www.npmjs.com/package/n8n-nodes-salesblink) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

This is an n8n community node. It lets you use SalesBlink in your n8n workflows.

SalesBlink is a sales outreach automation platform that helps you send cold emails, and track engagement, all in one place. This node allows you to automate interactions with the SalesBlink API directly from your n8n workflows.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Installation](#installation)  
[Operations](#operations)  
[Credentials](#credentials)  
[Compatibility](#compatibility)  
[Usage](#usage)  
[Resources](#resources)  

## Installation (quick installation)

Open your n8n instance then follow these steps:

- Click on settings
- Click on Community Nodes
- Click on Install
- Add "n8n-nodes-salesblink" to "npm Package Name"
- Click on Install


## Installation (non-docker - manual installation)
Install the package in the `nodes` folder of your n8n user folder (usually `~/.n8n`), then restart n8n:
```bash
mkdir -p ~/.n8n/nodes
cd ~/.n8n/nodes
npm install --omit=peer n8n-nodes-salesblink
```

## For docker users (manual installation)
Run the same commands inside your n8n container (replace `n8n` with your container name; keep `/home/node/.n8n` on a volume so the install persists), then restart the container:
```bash
docker exec -it n8n sh
mkdir -p ~/.n8n/nodes
cd ~/.n8n/nodes
npm install --omit=peer n8n-nodes-salesblink
```

Don't install the package in a `custom` folder or `N8N_CUSTOM_EXTENSIONS`: n8n then names the node `CUSTOM.salesBlink`, and workflows built with the community install don't find it.

### Moving from n8n-nodes-salesblink-io

This node used to be published as `n8n-nodes-salesblink-io`, which is no longer available. n8n treats the new package as a different node type:

1. Uninstall `n8n-nodes-salesblink-io` and install `n8n-nodes-salesblink`.
2. In each workflow, replace the old SalesBlink nodes with new ones, or download the workflow JSON, replace `n8n-nodes-salesblink-io.salesBlink` with `n8n-nodes-salesblink.salesBlink`, and import it again. The new node accepts the old settings as they are.
3. Saved SalesBlink API credentials keep working.

## Operations

Every operation in the [SalesBlink public API](https://developer.salesblink.io) is available. Pick a **Resource**, then an **Operation**:

- **Account** (1): Verify
- **Activity** (4): Get Clicks, Get Opens, Get Replies, Get Sent
- **Analytics** (4): Get Daily, Get Lead Stats, Get Mailbox Stats, Get Overall
- **API Key** (4): Delete, Get Management Login Link, Get Many, Get Refresh Login Link
- **Auth** (2): Create Account, Get Signup Login Link
- **Billing** (2): Get Add Card Login Link, Get Remove Card Login Link
- **Blocklist** (8): Add, Check, Delete All, Delete by ID, Get Many, Preview Delete by ID, Preview Remove, Remove
- **DFY** (4): Get Add-Mailbox Login Link, Get Mailbox Cancel Login Link, Get Order Login Link, Get Orders
- **Domain** (2): Get Custom Domains, Search
- **Email Verification** (1): Verify
- **Folder** (2): Create, Get Many
- **Inbox** (5): Forward Message, Get Thread Messages, Get Threads, Send Reply, Update Mail State
- **Inbox Placement** (4): Create, Delete, Get Many, Stop
- **Lead** (8): Archive or Unarchive, Get Activity by Email, Get Activity by ID, Get Many in List, Move to Another List, Remove From List, Unsubscribe Globally, Update
- **List** (6): Add Leads, Archive or Unarchive, Create, Get, Get Many, Update
- **Mailbox** (13): Add in Bulk, Add SMTP Mailbox, Fetch Messages, Fetch Messages of Several Mailboxes, Get Bulk Upload Link, Get Connect Link, Get Health, Get Many, Get Warmup Stats, Initialize Google OAuth, Initialize Outlook OAuth, Reconnect, Update
- **Report** (1): Get Many
- **Sequence** (12): Archive or Unarchive, Clone, Create, Export Leads, Get, Get Lead Message History, Get Leads, Get Many, Get Stats, Remove Lead, Update, Update Status
- **Signature** (1): Get Many
- **Template** (5): Archive or Unarchive, Create, Get, Get Many, Update
- **User** (4): Add, Generate Login Link, Get Many, Update
- **Warmup Link** (1): Get Many
- **Workspace** (3): Create, Get Many, Update

Notes:

- **Return All / Limit**: list operations can fetch every page for you. Pages are requested one at a time, and rate-limited pages are retried automatically.
- Operations that return a list emit one n8n item per element. Top-level extras such as a login link or totals are dropped on those operations; use a "Get" operation or Analytics > Get Overall Analytics to read them.
- **Attachments and uploads**: Template create/update and Inbox reply/forward take a comma-separated list of binary field names from the input item. Add Mailboxes in Bulk takes a CSV in a binary field.
- **Sequence → Export Leads** returns a CSV file in a binary field.
- **Blocklist → Delete All** needs the **Confirm Delete All** switch turned on.
- Nested inputs (arrays and objects) are entered as JSON.
- Archiving a list or template that a sequence uses returns a conflict that names the sequences. Turn on **Force** (under Additional Fields) to go ahead.

## Credentials

1. [Sign up](https://salesblink.io/) for a SalesBlink account if you don't have one.
2. In SalesBlink, go to **Settings > API keys** and create an API key.
3. In n8n, add **SalesBlink API** credentials and fill in:
   - **API Key**: the key you created.
   - **Base URL**: leave the default (`https://run.salesblink.io/api/public/v1.0.0`) unless you use a self-hosted or local SalesBlink API.

The credential test calls Account > Verify, which needs a key with the `workspaces.read` scope. Keys can be limited to scopes; an operation outside the key's scopes fails with the scope name in the error.

## Compatibility

- Node.js 20.15 or higher.
- n8n Nodes API version 1. Built with `n8n-workflow` 3.x (declared as a peer dependency, any version).
- Workflows saved with version 0.1.x keep working. Add Contacts to List now sends field names in the form the API requires, so the old Title-Case contact fields work again.

## Usage

- **Add Contacts to List**: Use the "List" resource and "Add Leads". Provide the List ID and the contacts. Custom field names are saved in snake_case.
- **Activity**: Get Sent, Opens, Clicks and Replies, optionally filtered by sequence ID or recipient email address.

### Example workflow: poll for new replies (there is no trigger node)

1. Add a **Schedule Trigger** (for example every 15 minutes).
2. Add the SalesBlink node: Activity > Get Replies, with **since** set to the previous run time as a Unix timestamp in milliseconds (for example `{{ $now.minus({ minutes: 15 }).toMillis() }}`).
3. Process each reply item downstream.

For field details and API behavior, see the [SalesBlink API documentation](https://developer.salesblink.io).

## Resources

* [SalesBlink API documentation](https://developer.salesblink.io)
* [Source code and issues](https://github.com/open-salesblink/n8n-nodes-salesblink)
* [Changelog](CHANGELOG.md)
* [n8n community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/gui-install)

## Development

```bash
npm install
npm run lint
npm run build
npm run dev   # n8n with hot reload at http://localhost:5678
```

`nodes/SalesBlink/operations.json` is generated from the SalesBlink OpenAPI spec (`npm run ops`) and committed. Releases are published to npm from GitHub Actions with provenance when a version tag (for example `0.2.0`) is pushed.

## License

[MIT](LICENSE.md)
