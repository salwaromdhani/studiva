package com.example.studiva.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PublicationVideoStorage {

    private static final long MAX_FILE_SIZE = 50L * 1024 * 1024;
    private static final String VIDEO_PATH_PREFIX = "/uploads/videos/";

    private final Path storageDirectory;

    public PublicationVideoStorage(
            @Value("${studiva.publication-video.directory:uploads/videos}") String directory) {
        this.storageDirectory = Path.of(directory).toAbsolutePath().normalize();
    }

    public String store(MultipartFile video) {
        if (video == null || video.isEmpty()) {
            throw badRequest("Sélectionnez une vidéo à importer.");
        }
        if (video.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                HttpStatus.CONTENT_TOO_LARGE, "La vidéo ne peut pas dépasser 50 Mo.");
        }

        String extension;
        try {
            extension = detectFormat(video);
        } catch (IOException exception) {
            throw badRequest("Le fichier sélectionné doit être une vidéo MP4 ou WebM valide.");
        }

        String filename = UUID.randomUUID() + extension;
        Path destination = storageDirectory.resolve(filename);
        try {
            Files.createDirectories(storageDirectory);
            try (InputStream input = video.getInputStream()) {
                Files.copy(input, destination);
            }
        } catch (IOException exception) {
            try {
                Files.deleteIfExists(destination);
            } catch (IOException cleanupException) {
                exception.addSuppressed(cleanupException);
            }
            throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Impossible d'enregistrer la vidéo.", exception);
        }

        return VIDEO_PATH_PREFIX + filename;
    }

    public void delete(String videoUrl) throws IOException {
        if (videoUrl == null || !videoUrl.startsWith(VIDEO_PATH_PREFIX)) {
            throw new IllegalArgumentException("Invalid stored video path");
        }
        String filename = videoUrl.substring(VIDEO_PATH_PREFIX.length());
        if (!filename.matches("[0-9a-f-]+\\.(mp4|webm)")) {
            throw new IllegalArgumentException("Invalid stored video filename");
        }
        Files.deleteIfExists(storageDirectory.resolve(filename).normalize());
    }

    public Path getStorageDirectory() {
        return storageDirectory;
    }

    private String detectFormat(MultipartFile video) throws IOException {
        try (InputStream input = video.getInputStream()) {
            byte[] header = input.readNBytes(12);
            if (header.length >= 12
                    && "ftyp".equals(new String(header, 4, 4, StandardCharsets.US_ASCII))) {
                return ".mp4";
            }
            if (header.length >= 4
                    && (header[0] & 0xff) == 0x1a
                    && (header[1] & 0xff) == 0x45
                    && (header[2] & 0xff) == 0xdf
                    && (header[3] & 0xff) == 0xa3) {
                return ".webm";
            }
            throw new IOException("Unsupported video format");
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
