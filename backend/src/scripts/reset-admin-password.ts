
import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";

const askHidden = (prompt: string): Promise<string> => {
    return new Promise((resolve) => {
        stdout.write(prompt);

        let password = "";

        const onData = (data: Buffer) => {
            const input = data.toString();

            for (const char of input) {
                if (char === "\n" || char === "\r") {
                    stdin.off("data", onData);
                    stdout.write("\n");
                    resolve(password);
                    return;
                }

                if (char === "\u0003") {
                    process.exit(1);
                }

                if (char === "\u007f" || char === "\b") {
                    password = password.slice(0, -1);
                    continue;
                }

                password += char;
            }
        };

        stdin.on("data", onData);
    });
};

const resetAdminPassword = async () => {
    const rl = createInterface({ input: stdin, output: stdout });

    try {
        const admins = await prisma.user.findMany({
            where: {
                roles: {
                    some: {
                        role: {
                            name: "ADMIN",
                        },
                    },
                },
            },
            select: {
                userId: true,
                phone: true,
            },
        });

        if (admins.length !== 1) {
            throw new Error(
                `Expected exactly one administrator, found ${admins.length}.`
            );
        }

        const admin = admins[0];

        console.log(`Resetting password for administrator: ${admin.phone}`);

        rl.close();
        stdin.setRawMode(true);
        stdin.resume();

        const password = await askHidden("Enter new password: ");
        const confirmation = await askHidden("Confirm new password: ");

        stdin.setRawMode(false);

        if (password.length < 12) {
            throw new Error("Password must contain at least 12 characters.");
        }

        if (password.length > 128) {
            throw new Error("Password must not exceed 128 characters.");
        }

        if (password !== confirmation) {
            throw new Error("Passwords do not match.");
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await prisma.user.update({
            where: {
                userId: admin.userId,
            },
            data: {
                passwordHash,
            },
        });

        console.log("Administrator password reset successfully.");
    } finally {
        if (stdin.isTTY) {
            stdin.setRawMode(false);
        }

        rl.close();
    }
};

resetAdminPassword()
    .catch((error) => {
        console.error("Password reset failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
