package com.example.FarmShopService.ImplServices;


import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;

@Service
public class ProductImageService {

    private static final long MAX_SIZE =
            5 * 1024 * 1024;

    public String uploadImage(MultipartFile file) {

        if (file == null || file.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select an image."
            );
        }

        if (file.getSize() > MAX_SIZE) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Image size must not exceed 5 MB."
            );
        }

        try {

            // Vérifier la signature réelle du fichier

            byte[] header;

            try (InputStream input = file.getInputStream()) {
                header = input.readNBytes(12);
            }

            String extension = detectExtension(header);

            // Même emplacement que WebConfig.java

            Path uploadDir = Paths.get(
                    "Backend/FarmShopService/uploads"
            ).toAbsolutePath().normalize();

            if (!Files.isDirectory(uploadDir)) {

                uploadDir = Paths.get("uploads")
                        .toAbsolutePath()
                        .normalize();
            }

            Path productsDir =
                    uploadDir.resolve("products");

            Files.createDirectories(productsDir);

            // Nom unique pour éviter les écrasements

            String fileName =
                    UUID.randomUUID() + extension;

            Path destination =
                    productsDir.resolve(fileName);

            try (InputStream input = file.getInputStream()) {

                Files.copy(input, destination);

            }

            return "/uploads/products/" + fileName;

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to save the product image.",
                    e
            );

        }
    }

    private String detectExtension(byte[] h) {

        // JPEG

        if (h.length >= 3 &&
                (h[0] & 0xFF) == 0xFF &&
                (h[1] & 0xFF) == 0xD8 &&
                (h[2] & 0xFF) == 0xFF) {

            return ".jpg";
        }

        // PNG

        if (h.length >= 8 &&
                (h[0] & 0xFF) == 0x89 &&
                h[1] == 0x50 &&
                h[2] == 0x4E &&
                h[3] == 0x47 &&
                h[4] == 0x0D &&
                h[5] == 0x0A &&
                h[6] == 0x1A &&
                h[7] == 0x0A) {

            return ".png";
        }

        // WebP

        if (h.length >= 12 &&
                h[0] == 'R' &&
                h[1] == 'I' &&
                h[2] == 'F' &&
                h[3] == 'F' &&
                h[8] == 'W' &&
                h[9] == 'E' &&
                h[10] == 'B' &&
                h[11] == 'P') {

            return ".webp";
        }

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Only JPG, PNG and WebP images are allowed."
        );
    }
}
