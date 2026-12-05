package com.example.studiva.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

class ProfileImageStorageTest {

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesValidPngUnderGeneratedProfilePath() throws IOException {
        ProfileImageStorage storage = new ProfileImageStorage(temporaryDirectory.toString());
        MockMultipartFile image = new MockMultipartFile(
            "image", "profile.png", "image/png", createPng());

        String imageUrl = storage.store(image);
        Path savedImage = temporaryDirectory.resolve(Path.of(imageUrl).getFileName());

        assertTrue(imageUrl.matches("/uploads/profiles/[0-9a-f-]+\\.png"));
        assertTrue(Files.isRegularFile(savedImage));
        assertEquals(image.getSize(), Files.size(savedImage));
    }

    @Test
    void rejectsFilesThatAreNotSupportedImages() throws IOException {
        ProfileImageStorage storage = new ProfileImageStorage(temporaryDirectory.toString());
        MockMultipartFile image = new MockMultipartFile(
            "image", "profile.png", "image/png", "not an image".getBytes());

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class, () -> storage.store(image));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        try (Stream<Path> files = Files.list(temporaryDirectory)) {
            assertTrue(files.findAny().isEmpty());
        }
    }

    private byte[] createPng() throws IOException {
        BufferedImage bufferedImage = new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(bufferedImage, "png", output);
        return output.toByteArray();
    }
}
