package com.example.studiva.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.UUID;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProfileImageStorage {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
    private static final int MAX_IMAGE_DIMENSION = 4096;
    private static final long MAX_IMAGE_PIXELS = 16_777_216L;

    private final Path storageDirectory;

    public ProfileImageStorage(
            @Value("${studiva.profile-image.directory:uploads/profiles}") String directory) {
        this.storageDirectory = Path.of(directory).toAbsolutePath().normalize();
    }

    public String store(MultipartFile image) {
        if (image == null || image.isEmpty()) {
            throw badRequest("Sélectionnez une image à importer.");
        }
        if (image.getSize() > MAX_FILE_SIZE) {
            throw badRequest("La photo ne peut pas dépasser 5 Mo.");
        }

        String format;
        try {
            format = validateImage(image);
        } catch (IOException exception) {
            throw badRequest("Le fichier sélectionné n'est pas une image PNG ou JPG valide.");
        }

        String extension = format.equalsIgnoreCase("png") ? ".png" : ".jpg";
        String filename = UUID.randomUUID() + extension;
        try {
            Files.createDirectories(storageDirectory);
            try (InputStream input = image.getInputStream()) {
                Files.copy(input, storageDirectory.resolve(filename));
            }
        } catch (IOException exception) {
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Impossible d'enregistrer la photo.", exception);
        }

        return "/uploads/profiles/" + filename;
    }

    public Path getStorageDirectory() {
        return storageDirectory;
    }

    private String validateImage(MultipartFile image) throws IOException {
        try (InputStream input = image.getInputStream();
                ImageInputStream imageInput = ImageIO.createImageInputStream(input)) {
            if (imageInput == null) {
                throw new IOException("Image stream is unavailable");
            }

            Iterator<ImageReader> readers = ImageIO.getImageReaders(imageInput);
            if (!readers.hasNext()) {
                throw new IOException("Unsupported image format");
            }

            ImageReader reader = readers.next();
            try {
                reader.setInput(imageInput, true, true);
                String format = reader.getFormatName();
                if (!format.equalsIgnoreCase("png") && !format.equalsIgnoreCase("jpeg")) {
                    throw new IOException("Unsupported image format");
                }

                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width < 1 || height < 1
                        || width > MAX_IMAGE_DIMENSION
                        || height > MAX_IMAGE_DIMENSION
                        || (long) width * height > MAX_IMAGE_PIXELS
                        || reader.read(0) == null) {
                    throw new IOException("Invalid image dimensions or content");
                }
                return format;
            } finally {
                reader.dispose();
            }
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
