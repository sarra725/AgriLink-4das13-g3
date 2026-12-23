package com.example.FarmShopService.security;

import com.example.FarmShopService.entities.User;
import com.example.FarmShopService.enumeration.Role;

import com.example.FarmShopService.repositories.CommandeRepository;
import com.example.FarmShopService.repositories.OffreProduitRepository;
import com.example.FarmShopService.repositories.CarteBancaireRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component("shopAccess")
@RequiredArgsConstructor
public class ShopAccess {

    private final CommandeRepository commandeRepository;

    private final OffreProduitRepository offreRepository;

    private final CarteBancaireRepository carteRepository;

    private User currentUser() {

        Authentication authentication =

                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !(authentication.getPrincipal()
                        instanceof User user)) {

            return null;
        }

        return user;
    }

    // ==================== IDENTITY ====================

    public boolean self(Long id) {

        User user = currentUser();

        return user != null &&
                id != null &&
                id.equals(user.getId());
    }

    public boolean client(Long id) {

        User user = currentUser();

        return user != null &&
                user.getRole() == Role.CLIENT &&
                self(id);
    }

    public boolean farmer(Long id) {

        User user = currentUser();

        return user != null &&
                user.getRole() == Role.AGRICULTEUR &&
                self(id);
    }

    // ==================== ORDERS ====================

    public boolean orderClient(Long orderId) {

        User user = currentUser();

        return user != null &&
                user.getRole() == Role.CLIENT &&
                orderId != null &&

                commandeRepository.existsByIdAndClientId(
                        orderId,
                        user.getId()
                );
    }

    public boolean orderFarmer(Long orderId) {

        User user = currentUser();

        return user != null &&
                user.getRole() == Role.AGRICULTEUR &&
                orderId != null &&

                commandeRepository.existsByIdAndAgriculteurId(
                        orderId,
                        user.getId()
                );
    }

    public boolean orderRead(Long orderId) {

        return orderClient(orderId) ||
                orderFarmer(orderId);
    }

    // ==================== PRODUCTS ====================

    public boolean offerOwner(Long offerId) {

        User user = currentUser();

        return user != null &&
                user.getRole() == Role.AGRICULTEUR &&
                offerId != null &&

                offreRepository.existsByIdOffreAndAgriculteurId(
                        offerId,
                        user.getId()
                );
    }

    public boolean offerRead(Long offerId) {

        User user = currentUser();

        return user != null &&

                (
                        user.getRole() == Role.CLIENT ||
                                offerOwner(offerId)
                );
    }

    // ==================== CARDS ====================

    public boolean cardOwner(Long cardId) {

        User user = currentUser();

        return user != null &&
                user.getRole() == Role.CLIENT &&
                cardId != null &&

                carteRepository.existsByIdCarteAndClientId(
                        cardId,
                        user.getId()
                );
    }
}