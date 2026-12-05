package com.example.studiva.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.example.studiva.service.ProfileImageStorage;
import com.example.studiva.service.PublicationVideoStorage;

@Configuration
public class ProfileImageResourceConfig implements WebMvcConfigurer {

    private final ProfileImageStorage storage;
    private final PublicationVideoStorage videoStorage;

    public ProfileImageResourceConfig(
            ProfileImageStorage storage,
            PublicationVideoStorage videoStorage) {
        this.storage = storage;
        this.videoStorage = videoStorage;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = storage.getStorageDirectory().toUri().toString();
        if (!location.endsWith("/")) {
            location += "/";
        }
        registry.addResourceHandler("/uploads/profiles/**")
            .addResourceLocations(location);

        String videoLocation = videoStorage.getStorageDirectory().toUri().toString();
        if (!videoLocation.endsWith("/")) {
            videoLocation += "/";
        }
        registry.addResourceHandler("/uploads/videos/**")
            .addResourceLocations(videoLocation);
    }
}
