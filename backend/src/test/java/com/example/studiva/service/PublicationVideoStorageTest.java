package com.example.studiva.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

class PublicationVideoStorageTest {

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesValidMp4UnderGeneratedVideoPath() throws IOException {
        PublicationVideoStorage storage =
            new PublicationVideoStorage(temporaryDirectory.toString());
        byte[] mp4Header = {
            0, 0, 0, 24, 'f', 't', 'y', 'p', 'i', 's', 'o', 'm',
            0, 0, 2, 0, 'i', 's', 'o', 'm'
        };
        MockMultipartFile video = new MockMultipartFile(
            "video", "campus.mp4", "video/mp4", mp4Header);

        String videoUrl = storage.store(video);
        Path savedVideo = temporaryDirectory.resolve(Path.of(videoUrl).getFileName());

        assertTrue(videoUrl.matches("/uploads/videos/[0-9a-f-]+\\.mp4"));
        assertTrue(Files.isRegularFile(savedVideo));
        assertEquals(video.getSize(), Files.size(savedVideo));
    }

    @Test
    void storesValidWebmUnderGeneratedVideoPath() throws IOException {
        PublicationVideoStorage storage =
            new PublicationVideoStorage(temporaryDirectory.toString());
        MockMultipartFile video = new MockMultipartFile(
            "video",
            "campus.webm",
            "video/webm",
            new byte[] { 0x1a, 0x45, (byte) 0xdf, (byte) 0xa3, 0x01, 0x02 });

        String videoUrl = storage.store(video);
        Path savedVideo = temporaryDirectory.resolve(Path.of(videoUrl).getFileName());

        assertTrue(videoUrl.matches("/uploads/videos/[0-9a-f-]+\\.webm"));
        assertTrue(Files.isRegularFile(savedVideo));
        assertEquals(video.getSize(), Files.size(savedVideo));
    }

    @Test
    void rejectsUnsupportedFilesWithoutSavingThem() throws IOException {
        PublicationVideoStorage storage =
            new PublicationVideoStorage(temporaryDirectory.toString());
        MockMultipartFile video = new MockMultipartFile(
            "video", "not-a-video.mp4", "video/mp4", "not a video".getBytes());

        ResponseStatusException exception =
            assertThrows(ResponseStatusException.class, () -> storage.store(video));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        try (Stream<Path> files = Files.list(temporaryDirectory)) {
            assertTrue(files.findAny().isEmpty());
        }
    }

    @Test
    void rejectsVideosLargerThan50Megabytes() {
        PublicationVideoStorage storage =
            new PublicationVideoStorage(temporaryDirectory.toString());
        MockMultipartFile video = new MockMultipartFile(
            "video", "large.mp4", "video/mp4", new byte[] { 0 }) {
                @Override
                public long getSize() {
                    return 50L * 1024 * 1024 + 1;
                }
            };

        ResponseStatusException exception =
            assertThrows(ResponseStatusException.class, () -> storage.store(video));

        assertEquals(HttpStatus.CONTENT_TOO_LARGE, exception.getStatusCode());
    }
}
