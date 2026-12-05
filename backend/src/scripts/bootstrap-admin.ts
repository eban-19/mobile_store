import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";

const bootstrapAdmin = async () => {
    const firstName = process.env.BOOTSTRAP_ADMIN_FIRST_NAME?.trim();
    const lastName = process.env.BOOTSTRAP_ADMIN_LAST_NAME?.trim();
    const phone = process.env.BOOTSTRAP_ADMIN_PHONE?.trim();
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim() || null;
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    const confirmation = process.env.BOOTSTRAP_ADMIN_PASSWORD_CONFIRM;

    if (!firstName || !lastName || !phone || !password) {
        throw new Error("Required administrator details are missing.");
    }

    if (password.length < 12) {
        throw new Error("Password must contain at least 12 characters.");
    }

    if (password !== confirmation) {
        throw new Error("Password confirmation does not match.");
    }

    const adminRole = await prisma.role.findUnique({
        where: { name: "ADMIN" },
    });

    if (!adminRole) {
        throw new Error('The ADMIN role does not exist. Run "npm run db:seed" first.');
    }

    const existingAdmin = await prisma.user.count({
        where: {
            roles: {
                some: {
                    role: {
                        name: "ADMIN",
                    },
                },
            },
        },
    });

    if (existingAdmin > 0) {
        throw new Error(
            "An administrator already exists. Initial provisioning is disabled."
        );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.create({
        data: {
            firstName,
            lastName,
            phone,
            ...(email ? { email } : {}),
            passwordHash,
            status: "ACTIVE",
            createdAt: new Date(),

            roles: {
                create: {
                    role: {
                        connect: {
                            name: "ADMIN",
                        },
                    },
                    assignedAt: new Date(),
                },
            },
        },
    });

    console.log("Initial administrator created successfully.");
};

bootstrapAdmin()
    .catch((error) => {
        console.error("Administrator provisioning failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });