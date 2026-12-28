import "dotenv/config";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import connect from "./config/db.js";
import User from "./models/User.js";
import Profile from "./models/TutorProfile.js";
const tutors = [
  [
    "Ananya Rao",
    "Mathematics,Physics",
    650,
    "both",
    "Bengaluru",
    [77.641, 12.978],
    "I teach algebra and mechanics through everyday examples and weekly practice problems.",
  ],
  [
    "Kabir Shah",
    "Python,Computer Science",
    800,
    "online",
    "Mumbai",
    null,
    "Build your first working Python app while learning to debug and design algorithms.",
  ],
  [
    "Meera Iyer",
    "English,French",
    500,
    "offline",
    "Bengaluru",
    [77.626, 12.935],
    "Join me for conversational French, essay feedback and school exam preparation.",
  ],
  [
    "Arjun Singh",
    "Chemistry,Biology",
    700,
    "both",
    "Delhi",
    [77.209, 28.614],
    "I help NEET students master organic reactions and human physiology with visual notes.",
  ],
  [
    "Zoya Khan",
    "History,Geography",
    450,
    "online",
    "Hyderabad",
    null,
    "Explore history through timelines, maps and primary sources for CBSE grades 8â€“12.",
  ],
  [
    "Dev Patel",
    "Mathematics,Economics",
    550,
    "offline",
    "Mumbai",
    [72.83, 19.06],
    "I coach senior secondary students in calculus, statistics and introductory economics.",
  ],
];
export async function seed() {
  for (const [name, list, hourlyRate, mode, city, coordinates, bio] of tutors) {
    const key = name.toLowerCase().replace(" ", ".");
    const user = await User.findOneAndUpdate(
      { firebaseUid: "sample-" + key },
      {
        $setOnInsert: { name, email: key + "@example.invalid", role: "tutor" },
      },
      { returnDocument: "after", upsert: true },
    );
    await Profile.updateOne(
      { userId: user.id },
      {
        $setOnInsert: {
          bio,
          subjects: list.split(","),
          hourlyRate,
          mode,
          city,
          ...(coordinates && { location: { type: "Point", coordinates } }),
          availability: ["Mon", "Wed", "Fri"].map((day) => ({
            day,
            startTime: "16:00",
            endTime: "20:00",
          })),
        },
      },
      { upsert: true },
    );
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await connect();
  try {
    await seed();
  } finally {
    await mongoose.disconnect();
  }
}
