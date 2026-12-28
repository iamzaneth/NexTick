import type { GatewayMetadata } from '@nestjs/websockets';

// All market gateways share one Socket.IO server, including its CORS callback.
export const marketGatewayOptions: GatewayMetadata = {
  cors: {
    origin: (origin, callback) => {
      const allowedOrigins = [process.env.BACKEND_URL, process.env.FRONTEND_URL];

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
};
