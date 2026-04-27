import { AsyncLocalStorage } from 'async_hooks';

export interface RequestContextData {
  traceId: string;
  username: string;
}

export class RequestContext {
  private static readonly storage = new AsyncLocalStorage<RequestContextData>();

  static run(data: RequestContextData, callback: () => void): void {
    this.storage.run(data, callback);
  }

  static getTraceId(): string {
    return this.storage.getStore()?.traceId ?? 'NO_TRACE';
  }

  static getUsername(): string {
    return this.storage.getStore()?.username ?? '-';
  }

  static setUsername(username: string): void {
    const store = this.storage.getStore();
    if (store) {
      store.username = username;
    }
  }
}
