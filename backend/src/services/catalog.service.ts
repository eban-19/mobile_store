import { prisma } from "../config/prisma.js";


export const getBrands = async () => {
    return prisma.brand.findMany({
        where: {
            isActive: true,
        },
        select: {
            brandId: true,
            name: true,
            slug: true,
            description: true,
            logoUrl: true,
        },
        orderBy: {
            name: "asc",
        },
    });
};


export const getCategories = async () => {
    return prisma.category.findMany({
        where: {
            isActive: true,
        },
        select: {
            categoryId: true,
            parentCategoryId: true,
            name: true,
            slug: true,
            description: true,
            imageUrl: true,
        },
        orderBy: {
            name: "asc",
        },
    });
};

export const getPublicLocations = async () => {
    return prisma.storeLocation.findMany({
        where: {
            isActive: true,
        },
        select: {
            locationId: true,
            name: true,
            address: true,
            phone: true,
        },
        orderBy: {
            name: "asc",
        },
    });
};