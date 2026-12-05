import { prisma } from "../config/prisma.js";

const roles = [
    {
        name: "ADMIN",
        description: "Administrator with access to manage the website",
    },
    {
        name: "CUSTOMER",
        description: "Registered customer account",
    },
];

const seedRoles = async () => {
    try {
        for (const role of roles) {
            await prisma.role.upsert({
                where: {
                    name: role.name,
                },
                update: {
                    description: role.description,
                },
                create: role,
            });

            console.log(`Role "${role.name}" seeded successfully.`);
        }
    } catch (error) {
        console.error("Failed to seed roles:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
};

seedRoles();