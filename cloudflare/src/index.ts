import { Container, getContainer } from "@cloudflare/containers";

interface Env {
  APP: DurableObjectNamespace<WiccApp>;
  /** Optional: `wrangler secret put DATABASE_URL` to use an external MySQL instead of the embedded one. */
  DATABASE_URL?: string;
}

export class WiccApp extends Container<Env> {
  defaultPort = 8080;
  // Embedded-MySQL data lives only as long as the container, so keep it warm for a while.
  sleepAfter = "2h";

  constructor(ctx: DurableObjectState<{}>, env: Env) {
    super(ctx, env);
    if (env.DATABASE_URL) this.envVars = { DATABASE_URL: env.DATABASE_URL };
  }

  override onStart() {
    console.log("Western International Case Competition container started");
  }

  override onError(error: unknown) {
    console.error("Western International Case Competition container error", error);
    throw error;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Route every request to the single named instance.
    return getContainer(env.APP, "main").fetch(request);
  },
} satisfies ExportedHandler<Env>;
