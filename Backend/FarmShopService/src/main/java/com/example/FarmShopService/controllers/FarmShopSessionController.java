package com.example.FarmShopService.controllers;

import com.example.FarmShopService.entities.User;

import org.springframework.security.core.annotation.AuthenticationPrincipal;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/session")
public class FarmShopSessionController {

    @GetMapping("/me")
    public User getCurrentUser(

            @AuthenticationPrincipal
            User user

    ) {

        return user;
    }
}