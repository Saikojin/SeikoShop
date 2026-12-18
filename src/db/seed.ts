import { getDb } from "./index";
import { ensureSeeded } from "./seed-data";

async function main() {
  const db = await getDb();
  await ensureSeeded(db);
  console.log("SeikoShop database seeded successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
