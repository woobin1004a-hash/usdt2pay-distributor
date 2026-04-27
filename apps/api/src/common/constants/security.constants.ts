export const SECURITY = {
  SENSITIVE_BODY_FIELDS: [
    'password',
    'passwordHash',
    'token',
    'accessToken',
    'refreshToken',
    'statusToken',
    'secret',
    'jwtSecret',
    'privateKey',
    'masterWalletPrivateKey',
    'mnemonic',
    'walletMnemonic',
    'apiKey',
    'xtraderApiKey',
    'authorization',
    'cookie',
    'signature',
    'key',
  ] as readonly string[],

  LOG_MAX_BODY_LENGTH: 2048,
} as const;
