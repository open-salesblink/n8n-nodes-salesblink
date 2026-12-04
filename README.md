# n8n-nodes-salesblink

[![npm](https://img.shields.io/npm/v/n8n-nodes-salesblink)](https://www.npmjs.com/package/n8n-nodes-salesblink) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

This is an n8n community node. It lets you use SalesBlink in your n8n workflows.

SalesBlink is a sales outreach automation platform that helps you send cold emails and track engagement in one place.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

- [Installation](#installation)
- [Operations](#operations)
- [Credentials](#credentials)
- [Compatibility](#compatibility)
- [Usage](#usage)
- [Resources](#resources)
- [Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation-and-management/) in the n8n community nodes documentation.

### n8n Cloud and self-hosted: install from the nodes panel

SalesBlink is a verified community node, so you can install it from inside n8n:

1. Open a workflow and open the nodes panel (select **+** or press **N**).
2. Search for **SalesBlink**.
3. In the **More from the community** section at the bottom of the panel, select **SalesBlink**.
4. Select **Install**.

Only instance owners and admins can install community nodes. After installation, all members of the instance can use the node. If SalesBlink doesn't appear, check that verified community nodes are turned on: in the n8n Cloud admin panel under **Instance settings**, or with the `N8N_VERIFIED_PACKAGES_ENABLED` [environment variable](https://docs.n8n.io/deploy/host-n8n/configure-n8n/basic-configuration/use-environment-variables/nodes) when self-hosting (on by default).

See [Install verified community nodes](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes).

### Self-hosted: install from Settings

1. Go to **Settings > Community Nodes**.
2. Select **Install**.
3. Enter `n8n-nodes-salesblink` in **Enter npm package name**.
4. Select **I understand the risks of installing unverified code from a public source**.
5. Select **Install**.

See [GUI installation](https://docs.n8n.io/integrations/community-nodes/installation-and-management/gui-installation).

### Self-hosted: manual installation

Use this if your instance runs in queue mode or doesn't support installing through the GUI. With Docker, open a shell in your n8n container first (replace `n8n` with your container name):

```sh
docker exec -it n8n sh
```

Then install the package in the `nodes` folder of your n8n user folder:

```sh
mkdir -p ~/.n8n/nodes
cd ~/.n8n/nodes
npm install --omit=peer n8n-nodes-salesblink
```

Then restart n8n. With Docker, keep `/home/node/.n8n` on a volume so the node stays installed when the container is recreated.

`--omit=peer` matters: without it, npm also installs n8n's own `n8n-workflow` package, whose native build fails in the official n8n Docker image. Don't install the package in a `custom` folder or through `N8N_CUSTOM_EXTENSIONS`: n8n then names the node differently, and workflows built with the other installation methods can't find it.

See [Manual installation](https://docs.n8n.io/integrations/community-nodes/installation-and-management/manual-installation).

## Operations

The node supports every operation in the [SalesBlink public API](https://developer.salesblink.io). Select a **Resource**, then an **Operation**:

- **Account**: Verify
- **Activity**: Get Clicks, Get Opens, Get Replies, Get Sent
- **Analytics**: Get Daily, Get Lead Stats, Get Mailbox Stats, Get Overall
- **API Key**: Delete, Get Management Login Link, Get Many, Get Refresh Login Link
- **Auth**: Create Account, Get Signup Login Link
- **Billing**: Get Add Card Login Link, Get Remove Card Login Link
- **Blocklist**: Add, Check, Delete All, Delete by ID, Get Many, Preview Delete by ID, Preview Remove, Remove
- **DFY**: Get Add-Mailbox Login Link, Get Mailbox Cancel Login Link, Get Order Login Link, Get Orders
- **Domain**: Get Custom Domains, Search
- **Email Verification**: Verify
- **Folder**: Create, Get Many
- **Inbox**: Forward Message, Get Thread Messages, Get Threads, Send Reply, Update Mail State
- **Inbox Placement**: Create, Delete, Get Many, Stop
- **Lead**: Archive or Unarchive, Get Activity by Email, Get Activity by ID, Get Many in List, Move to Another List, Remove From List, Unsubscribe Globally, Update
- **List**: Add Leads, Archive or Unarchive, Create, Get, Get Many, Update
- **Mailbox**: Add in Bulk, Add SMTP Mailbox, Fetch Messages, Fetch Messages of Several Mailboxes, Get Bulk Upload Link, Get Connect Link, Get Health, Get Many, Get Warmup Stats, Initialize Google OAuth, Initialize Outlook OAuth, Reconnect, Update
- **Report**: Get Many
- **Sequence**: Archive or Unarchive, Clone, Create, Export Leads, Get, Get Lead Message History, Get Leads, Get Many, Get Stats, Remove Lead, Update, Update Status
- **Signature**: Get Many
- **Template**: Archive or Unarchive, Create, Get, Get Many, Update
- **User**: Add, Generate Login Link, Get Many, Update
- **Warmup Link**: Get Many
- **Workspace**: Create, Get Many, Update

The node can also be used as a tool by n8n AI agents.

## Credentials

### Prerequisites

[Sign up](https://salesblink.io/) for a SalesBlink account.

### Authentication method

API key.

### Set up

1. In SalesBlink, go to **Settings > API keys** and create an API key.
2. In n8n, create a **SalesBlink API** credential.
3. Enter your **API Key**. Leave **Base URL** as the default (`https://run.salesblink.io/api/public/v1.0.0`).

When you save the credential, n8n tests it with **Account > Verify**, which needs the `workspaces.read` scope. Keys created in **Settings > API keys** have full access, so they pass. Keys limited to certain scopes fail an operation outside those scopes, and the error message names the missing scope.

## Compatibility

- Tested against n8n version 3.4.3.
- Node.js 20.15 or higher.

## Usage

New to n8n? See [Build your first workflow](https://docs.n8n.io/build-your-first-workflow).

- **Return All / Limit**: list operations can fetch every page automatically. Rate-limited pages are retried.
- **Lists of results**: operations that return a list output one n8n item per element.
- **Attachments**: Template Create/Update and Inbox Send Reply/Forward Message take a comma-separated list of binary field names from the input item.
- **Bulk mailboxes**: Mailbox > Add in Bulk takes a CSV file in a binary field.
- **Exports**: Sequence > Export Leads returns a CSV file in a binary field.
- **Delete All**: Blocklist > Delete All requires the **Confirm Delete All** switch to be on.
- **Nested inputs**: enter arrays and objects as JSON.
- **Archiving in-use items**: archiving a list or template that a sequence uses returns an error naming those sequences. Turn on **Force** under **Additional Fields** to continue.

### Example workflow: add new leads to a list

1. Add a trigger that receives leads (for example a form or webhook trigger).
2. Add the SalesBlink node and select **List > Add Leads**.
3. Enter the **List ID** and map the lead fields from the trigger. Custom field names are saved in snake_case.

### Example workflow: check for new replies

The package has no trigger node, so poll for replies on a schedule:

1. Add a **Schedule Trigger** (for example, every 15 minutes).
2. Add the SalesBlink node and select **Activity > Get Replies**. Set **since** to the previous run time as a Unix timestamp in milliseconds, for example `{{ $now.minus({ minutes: 15 }).toMillis() }}`.
3. Add nodes to handle each reply, for example to notify your team or update your CRM.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [SalesBlink API documentation](https://developer.salesblink.io)
- [Connect SalesBlink with n8n](https://help.salesblink.io/article/integrations-api/connect-salesblink-with-n8n) (SalesBlink help center)
- [Source code and issues](https://github.com/open-salesblink/n8n-nodes-salesblink)

## Version history

- **0.2.2**: First version verified by n8n.
- **0.2.0**: Published as `n8n-nodes-salesblink`, with every SalesBlink public API operation.
- **Migrating from `n8n-nodes-salesblink-io`** (0.1.x): the old package is no longer available, and n8n treats the new package as a different node type. Uninstall the old package, install `n8n-nodes-salesblink`, and replace the old SalesBlink nodes in your workflows. You can also download the workflow JSON, replace `n8n-nodes-salesblink-io.salesBlink` with `n8n-nodes-salesblink.salesBlink`, and import it again: the new node accepts the old settings as they are. Saved SalesBlink API credentials keep working.

See the [changelog](CHANGELOG.md) for details.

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
