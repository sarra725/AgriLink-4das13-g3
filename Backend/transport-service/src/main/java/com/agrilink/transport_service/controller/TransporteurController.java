package com.agrilink.transport_service.controller;

import com.agrilink.transport_service.dto.TransporteurRequest;
import com.agrilink.transport_service.dto.ValidationRequest;
import com.agrilink.transport_service.model.Transporteur;
import com.agrilink.transport_service.service.TransporteurService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/transporteurs")
@RequiredArgsConstructor
public class TransporteurController {

    private final TransporteurService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Transporteur creer(@Valid @RequestBody TransporteurRequest req) {
        return service.creer(req);
    }

    @GetMapping
    public List<Transporteur> lister() {
        return service.lister();
    }

    @GetMapping("/{id}")
    public Transporteur trouver(@PathVariable String id) {
        return service.trouver(id);
    }

    @PutMapping("/{id}")
    public Transporteur modifier(@PathVariable String id, @Valid @RequestBody TransporteurRequest req) {
        return service.modifier(id, req);
    }

    /** Valider ou refuser un transporteur (à réserver à l'administrateur lors de l'intégration de la sécurité). */
    @PatchMapping("/{id}/validation")
    public Transporteur valider(@PathVariable String id, @Valid @RequestBody ValidationRequest req) {
        return service.changerValidation(id, req.statutValidation());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable String id) {
        service.supprimer(id);
    }
}