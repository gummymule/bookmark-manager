import { seedDatabase } from "./db.ts";

const reset = process.argv.includes("--reset");
const inserted = seedDatabase({ reset });

console.log(
  inserted > 0
    ? `Seeded ${inserted} bookmarks${reset ? " (database reset)" : ""}.`
    : "Database already has bookmarks; nothing seeded. Use --reset to start over.",
);
