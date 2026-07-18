import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Shared in-memory MongoDB instance for service/integration specs. Real
 * Mongoose behavior (unique indexes, validation, populate) without a
 * dependency on a locally running Mongo. Each spec starts its own server and
 * feeds the URI into MongooseModule.forRoot(uri) inside its own Nest testing
 * module — that way every spec gets an isolated connection lifecycle managed
 * by Nest itself.
 */
export class MongoMemoryTestContext {
  private server: MongoMemoryServer | null = null;

  async start(): Promise<string> {
    this.server = await MongoMemoryServer.create();
    return this.server.getUri();
  }

  async stop(): Promise<void> {
    if (this.server) {
      await this.server.stop();
    }
  }
}
