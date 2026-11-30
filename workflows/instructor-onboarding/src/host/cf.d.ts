/**
 * Minimal typings for the Cloudflare modules this Worker imports.
 * Tests do not load those modules. Replace this with `wrangler types` before a deploy.
 */
declare module "cloudflare:workers" {
  interface ExecutionContext {
    waitUntil(promise: Promise<unknown>): void;
    passThroughOnException(): void;
  }

  export interface WorkflowStepConfig {
    retries?: {
      limit: number;
      delay: string | number;
      backoff?: "constant" | "linear" | "exponential";
    };
    timeout?: string | number;
  }

  export interface WorkflowStep {
    do<T>(name: string, config: WorkflowStepConfig, callback: () => Promise<T>): Promise<T>;
  }

  export interface WorkflowEvent<T = unknown> {
    payload: T;
    instanceId: string;
    timestamp: Date;
  }

  export abstract class WorkflowEntrypoint<Env = unknown, T = unknown> {
    env: Env;
    constructor(ctx: ExecutionContext, env: Env);
    abstract run(event: WorkflowEvent<T>, step: WorkflowStep): Promise<unknown>;
  }

  export interface WorkflowInstance {
    id: string;
    status(): Promise<unknown>;
    /** Restart from the beginning, or from a named step (earlier step results are reused). */
    restart?(options?: { from?: { name: string; count?: number; type?: "do" | "sleep" | "waitForEvent" } }): Promise<void>;
  }

  export interface WorkflowBinding<T = unknown> {
    create(options?: { id?: string; params?: T }): Promise<WorkflowInstance>;
    get(id: string): Promise<WorkflowInstance>;
  }

  export interface QueueBinding<T = unknown> {
    send(message: T): Promise<void>;
  }

  export interface KvNamespace {
    get(key: string): Promise<string | null>;
    put(key: string, value: string): Promise<void>;
    delete(key: string): Promise<void>;
  }

  export interface QueueMessage<T = unknown> {
    body: T;
    ack(): void;
    retry(): void;
  }

  export interface MessageBatch<T = unknown> {
    messages: ReadonlyArray<QueueMessage<T>>;
  }

  /** Cloudflare Email Sending Workers binding (`send_email` in wrangler). */
  export interface EmailAddress {
    email: string;
    name: string;
  }

  export interface EmailMessageBuilder {
    to?: string | EmailAddress | (string | EmailAddress)[];
    cc?: string | EmailAddress | (string | EmailAddress)[];
    bcc?: string | EmailAddress | (string | EmailAddress)[];
    from: string | EmailAddress;
    subject: string;
    html?: string;
    text?: string;
    replyTo?: string | EmailAddress;
  }

  export interface SendEmail {
    send(message: EmailMessageBuilder): Promise<{ messageId: string }>;
  }
}

declare module "cloudflare:workflows" {
  export class NonRetryableError extends Error {
    constructor(message: string);
  }
}
