import multer from "multer";
import AppError from "../utils/app-error.js";

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 50 * 1024 * 1024,
        files: 1,
    },

    fileFilter: (_req, file, callback) => {
        const extension = file.originalname
            .split(".")
            .pop()
            ?.toLowerCase();

        if (!["glb", "gltf"].includes(extension ?? "")) {
            return callback(
                new AppError(
                    "Only GLB and GLTF 3D model files are allowed.",
                    400
                )
            );
        }

        callback(null, true);
    },
});

export const uploadProductModel = upload.single("model");