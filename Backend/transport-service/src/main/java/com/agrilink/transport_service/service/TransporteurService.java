package com.agrilink.transport_service.service;

import com.agrilink.transport_service.dto.TransporteurRequest;
import com.agrilink.transport_service.model.Transporteur;
import com.agrilink.transport_service.repository.TransporteurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TransporteurService {

    private final TransporteurRepository repository;

    public Transporteur creer(TransporteurRequest req) {
        if (repository.existsByIdUtilisateur(req.idUtilisateur())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Un profil transporteur existe déjà pour l'utilisateur " + req.idUtilisateur());
        }
        return repository.save(Transporteur.builder()
                .idUtilisateur(req.idUtilisateur())
                .telephone(req.telephone())
                .nomEntreprise(req.nomEntreprise())
                .build());
    }

    public List<Transporteur> lister() {
        return repository.findAll();
    }

    public Transporteur trouver(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Transporteur introuvable : " + id));
    }

    public Transporteur modifier(String id, TransporteurRequest req) {
        Transporteur t = trouver(id);
        if (!t.getIdUtilisateur().equals(req.idUtilisateur())
                && repository.existsByIdUtilisateur(req.idUtilisateur())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Un profil transporteur existe déjà pour l'utilisateur " + req.idUtilisateur());
        }
        t.setIdUtilisateur(req.idUtilisateur());
        t.setTelephone(req.telephone());
        t.setNomEntreprise(req.nomEntreprise());
        return repository.save(t);
    }

    public void supprimer(String id) {
        trouver(id);
        repository.deleteById(id);
    }
}