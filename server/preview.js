import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { enableDemo } from "./config/demo.js";
if (process.env.NODE_ENV === "production")
  throw Error("Preview cannot run in production");
const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = db.getUri();
process.env.SEED_ON_START = "true";
enableDemo();
process.on("SIGINT", async () => {
  await db.stop();
  process.exit();
});
await import("./server.js");
