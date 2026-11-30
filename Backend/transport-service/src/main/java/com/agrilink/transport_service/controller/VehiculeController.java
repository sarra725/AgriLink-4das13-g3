package com.agrilink.transport_service.controller;

import com.agrilink.transport_service.dto.VehiculeRequest;
import com.agrilink.transport_service.enums.StatutVehicule;
import com.agrilink.transport_service.model.Vehicule;
import com.agrilink.transport_service.service.VehiculeService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/vehicules")
@RequiredArgsConstructor
public class VehiculeController {

    private final VehiculeService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Vehicule creer(@Valid @RequestBody VehiculeRequest req) {
        return service.creer(req);
    }

    // Filtres optionnels :
    // /vehicules?transporteurId=...&statut=DISPONIBLE
    @GetMapping
    public List<Vehicule> lister(
            @RequestParam(required = false) String transporteurId,
            @RequestParam(required = false) StatutVehicule statut) {

        return service.lister(transporteurId, statut);
    }

    // Véhicules utilisables à une date (et pour une quantité) :
    // /vehicules/disponibles?date=2026-12-05&quantiteKg=500
    @GetMapping("/disponibles")
    public List<Vehicule> disponibles(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date,
            @RequestParam(required = false) Double quantiteKg) {

        return service.disponibles(date, quantiteKg);
    }

    @GetMapping("/{id}")
    public Vehicule trouver(@PathVariable String id) {
        return service.trouver(id);
    }

    @PutMapping("/{id}")
    public Vehicule modifier(
            @PathVariable String id,
            @Valid @RequestBody VehiculeRequest req) {

        return service.modifier(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable String id) {
        service.supprimer(id);
    }
}
