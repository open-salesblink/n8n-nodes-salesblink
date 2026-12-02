# Changelog

## 0.2.2

- Current SalesBlink logo for the node icon (light and dark).

## 0.2.1

- Yes/no options are described the way n8n recommends ("Whether to …"), without notes about how the raw API reads values.

## 0.2.0

- Published under a new name, `n8n-nodes-salesblink` (previously `n8n-nodes-salesblink-io`). See "Moving from n8n-nodes-salesblink-io" in the README.
- Every SalesBlink public API operation is now available (97 operations across 23 resources), generated from the OpenAPI spec.
- Return All and Limit on list operations, with automatic retry of rate-limited pages.
- Multipart uploads (template and inbox attachments, bulk mailbox CSV) and CSV export of sequence leads as binary data.
- Delete All Blocklist Entries needs the Confirm Delete All switch.
- Fix Add Contacts to List: field names are sent in the form the API requires, and the operation values and parameter names from 0.1.x still work.
- Migrated to `@n8n/node-cli`, strict mode, light and dark icons, and the node is usable as an AI tool.
- Published from GitHub Actions with npm provenance.

## 0.1.x

- Add Contacts to List and Activity operations.
