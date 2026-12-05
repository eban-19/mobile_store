
import { prisma } from "./config/prisma.js";

async function testDatabaseConnection() {
  try {
    const result = await prisma.$queryRaw<
      Array<{ version: string }>
    >`SELECT VERSION() AS version`;

    console.log("Database connection successful!");
    console.log("MySQL version:", result[0].version);
  } catch (error) {
    console.error("Database connection failed:");

    console.dir(error, { depth: null });
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseConnection();
