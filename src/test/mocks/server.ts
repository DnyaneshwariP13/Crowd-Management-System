import { setupServer } from 'msw/node';

// Feature handlers will be registered here as API integrations are implemented.
export const server = setupServer();
