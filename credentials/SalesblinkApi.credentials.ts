import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class SalesblinkApi implements ICredentialType {
	name = 'salesblinkApi';
	displayName = 'SalesBlink API';
	icon = {
		light: 'file:../nodes/SalesBlink/salesblink.svg',
		dark: 'file:../nodes/SalesBlink/salesblink.dark.svg',
	} as const;
	documentationUrl = 'https://developer.salesblink.io';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: {
				password: true,
			},
			default: '',
			description: 'The credential test needs the workspaces.read scope',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://run.salesblink.io/api/public/v1.0.0',
			description: 'Change only for a self-hosted or local SalesBlink API',
		},
	];
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				authorization: '={{$credentials.apiKey}}',
			},
		},
	};
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl || "https://run.salesblink.io/api/public/v1.0.0"}}',
			url: '/account/verify',
		},
	};
}
