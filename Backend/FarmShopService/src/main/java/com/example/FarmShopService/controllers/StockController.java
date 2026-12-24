package com.example.FarmShopService.controllers;

import com.example.FarmShopService.ImplServices.ExploitationIntegrationService;
import com.example.FarmShopService.dto.LotResponse;
import com.example.FarmShopService.entities.User;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
@PreAuthorize("hasRole('AGRICULTEUR')")
public class StockController {

    private final ExploitationIntegrationService exploitationService;

    // ==================== AVAILABLE LOTS ====================

    @GetMapping("/lots")
    public ResponseEntity<List<LotResponse>> getAvailableLots(
            @AuthenticationPrincipal User farmer) {

        return ResponseEntity.ok(
                exploitationService.getAvailableLots(farmer)
        );
    }

    // ==================== LOT DETAILS ====================

    @GetMapping("/lots/{id}")
    public ResponseEntity<LotResponse> getLotDetails(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal User farmer) {

        return ResponseEntity.ok(
                exploitationService.getOwnedLot(id, farmer)
        );
    }
}