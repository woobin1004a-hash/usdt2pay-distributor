export const SUPPORTED_NETWORKS = ['BSC', 'TRON'] as const;
export const VISIBLE_NETWORKS = ['BSC'] as const;

export type SupportedNetwork = (typeof SUPPORTED_NETWORKS)[number];

export const DEFAULT_NETWORK: SupportedNetwork = 'BSC';
export const BSC_NETWORK: SupportedNetwork = 'BSC';
