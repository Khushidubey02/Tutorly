import mongoose from "mongoose";
export default async function connect() {
  const raw = process.env.MONGODB_URI;
  if (!raw) throw Error("Set MONGODB_URI in server/.env");
  if (raw.includes("<db_password>") && !process.env.MONGODB_PASSWORD)
    throw Error("Fill in MONGODB_PASSWORD in server/.env");
  const uri = raw.replace("<db_password>", () =>
    encodeURIComponent(process.env.MONGODB_PASSWORD),
  );
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 });
  } catch {
    throw Error(
      "MongoDB connection failed. Check database credentials, network and Atlas IP access.",
    );
  }
  await Promise.all(
    Object.values(mongoose.models).map((m) => m.createIndexes()),
  );
}
