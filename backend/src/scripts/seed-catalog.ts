
import { prisma } from "../config/prisma.js";

const brands = [
    {
        name: "Samsung",
        slug: "samsung",
        description: "Samsung smartphones and mobile devices",
    },
    {
        name: "Apple",
        slug: "apple",
        description: "Apple iPhones and mobile devices",
    },
    {
        name: "Xiaomi",
        slug: "xiaomi",
        description: "Xiaomi smartphones and mobile devices",
    },
    {
        name: "Tecno",
        slug: "tecno",
        description: "Tecno smartphones and mobile devices",
    },
    {
        name: "Infinix",
        slug: "infinix",
        description: "Infinix smartphones and mobile devices",
    },
    {
        name: "Google",
        slug: "google",
        description: "Google Pixel smartphones",
    },
];

const seedCatalog = async () => {
    try {
        const now = new Date();

        // 1. Seed brands.
        for (const brand of brands) {
            await prisma.brand.upsert({
                where: {
                    slug: brand.slug,
                },
                update: {
                    name: brand.name,
                    description: brand.description,
                    isActive: true,
                },
                create: {
                    ...brand,
                    isActive: true,
                    createdAt: now,
                },
            });

            console.log(`Brand "${brand.name}" seeded successfully.`);
        }

        // 2. Create root categories.
        const smartphones = await prisma.category.upsert({
            where: {
                slug: "smartphones",
            },
            update: {
                name: "Smartphones",
                description: "Mobile phones and smartphones",
                parentCategoryId: null,
                isActive: true,
            },
            create: {
                name: "Smartphones",
                slug: "smartphones",
                description: "Mobile phones and smartphones",
                parentCategoryId: null,
                isActive: true,
                createdAt: now,
            },
        });

        console.log('Category "Smartphones" seeded successfully.');

        const accessories = await prisma.category.upsert({
            where: {
                slug: "phone-accessories",
            },
            update: {
                name: "Phone Accessories",
                description: "Accessories for smartphones and mobile devices",
                parentCategoryId: null,
                isActive: true,
            },
            create: {
                name: "Phone Accessories",
                slug: "phone-accessories",
                description: "Accessories for smartphones and mobile devices",
                parentCategoryId: null,
                isActive: true,
                createdAt: now,
            },
        });

        console.log('Category "Phone Accessories" seeded successfully.');

        // 3. Create child categories under Phone Accessories.
        const childCategories = [
            {
                name: "Chargers",
                slug: "chargers",
                description: "Phone chargers and charging adapters",
            },
            {
                name: "Headphones",
                slug: "headphones",
                description: "Wired and wireless headphones and earbuds",
            },
            {
                name: "Cases and Covers",
                slug: "cases-and-covers",
                description: "Protective phone cases and covers",
            },
            {
                name: "Screen Protectors",
                slug: "screen-protectors",
                description: "Protective films and glass for phone screens",
            },
            {
                name: "Power Banks",
                slug: "power-banks",
                description: "Portable battery chargers",
            },
        ];

        for (const category of childCategories) {
            await prisma.category.upsert({
                where: {
                    slug: category.slug,
                },
                update: {
                    name: category.name,
                    description: category.description,
                    parentCategoryId: accessories.categoryId,
                    isActive: true,
                },
                create: {
                    ...category,
                    parentCategoryId: accessories.categoryId,
                    isActive: true,
                    createdAt: now,
                },
            });

            console.log(`Category "${category.name}" seeded successfully.`);
        }

        console.log("\nCatalog seeding completed successfully.");
        console.log(`Smartphones category ID: ${smartphones.categoryId}`);
        console.log(`Accessories category ID: ${accessories.categoryId}`);
    } catch (error) {
        console.error("Failed to seed catalog:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
};

seedCatalog();
