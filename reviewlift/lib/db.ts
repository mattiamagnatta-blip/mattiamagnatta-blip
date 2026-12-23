import pg from "pg";

const store = globalThis as unknown as { reviewliftPool?: pg.Pool };

export function db() {
  if (!store.reviewliftPool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See .env.example.");
    store.reviewliftPool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    // Hosted Postgres closes idle connections; without a listener that would crash the process.
    store.reviewliftPool.on("error", (error) => console.error("Idle database connection error", error));
  }
  return store.reviewliftPool;
}

export async function transaction<T>(run: (client: pg.PoolClient) => Promise<T>) {
  const client = await db().connect();
  try {
    await client.query("begin");
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
