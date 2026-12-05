package com.example.studiva.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.example.studiva.dto.ProfileImageResponse;
import com.example.studiva.service.ProfileImageStorage;

@RestController
@RequestMapping("/api/etudiants")
public class ProfileImageController {

    private final ProfileImageStorage storage;

    public ProfileImageController(ProfileImageStorage storage) {
        this.storage = storage;
    }

    @PostMapping("/profile-image")
    @ResponseStatus(HttpStatus.CREATED)
    public ProfileImageResponse upload(@RequestPart("image") MultipartFile image) {
        return new ProfileImageResponse(storage.store(image));
    }
}
