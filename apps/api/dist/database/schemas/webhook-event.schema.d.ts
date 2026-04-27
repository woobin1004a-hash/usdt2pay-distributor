import { HydratedDocument } from 'mongoose';
export type WebhookEventDocument = HydratedDocument<WebhookEvent>;
export declare class WebhookEvent {
    event: string;
    sessionId: string;
    signatureValid: boolean;
    payload: Record<string, unknown>;
}
export declare const WebhookEventSchema: import("mongoose").Schema<WebhookEvent, import("mongoose").Model<WebhookEvent, any, any, any, import("mongoose").Document<unknown, any, WebhookEvent, any, {}> & WebhookEvent & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, WebhookEvent, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<WebhookEvent>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<WebhookEvent> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
