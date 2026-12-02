# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Report vulnerabilities privately via GitHub's private vulnerability reporting:

<https://github.com/open-salesblink/n8n-nodes-salesblink/security/advisories/new>

Alternatively, email **security@salesblink.io** with a description, steps to reproduce and the affected version(s). We aim to acknowledge reports within 3 business days.

## Supported Versions

Only the latest published release (`n8n-nodes-salesblink` on npm) receives security fixes.

## API Key Handling

This node uses your SalesBlink API key through n8n credentials, which n8n stores encrypted. Never put the key in workflow JSON, expressions or source control. Rotate a compromised key in SalesBlink under Settings > API keys.
