import { Server } from 'http';
import { Response } from 'express';
export declare const sseClients: Map<string, Set<Response<any, Record<string, any>>>>;
export declare function initWebSocket(server: Server): void;
export declare function broadcastToPartner(partnerId: string, payload: unknown): void;
//# sourceMappingURL=index.d.ts.map