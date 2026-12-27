package com.example.FarmShopService.admin;

import com.example.FarmShopService.Interfservices.ICommandeService;
import com.example.FarmShopService.dto.CommandeResponse;
import com.example.FarmShopService.entities.Payment;
import com.example.FarmShopService.enumeration.StatutPayment;
import com.example.FarmShopService.repositories.PaymentRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/commandes")
public class AdminOrdersController {

    private final ICommandeService commandes;
    private final PaymentRepository payments;

    public AdminOrdersController(ICommandeService commandes, PaymentRepository payments) {
        this.commandes = commandes;
        this.payments = payments;
    }

    public record AdminOrder(CommandeResponse commande, BigDecimal montantPaye) {}

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<AdminOrder> getOrders() {
        Map<Long, BigDecimal> montants = new HashMap<>();
        for (Payment p : payments.findByStatut(StatutPayment.REUSSI)) {
            montants.put(p.getCommande().getId(), p.getMontant());
        }
        return commandes.getAllCommandes().stream()
                .sorted(Comparator.comparing(CommandeResponse::getId).reversed())
                .map(c -> new AdminOrder(c, montants.get(c.getId())))
                .toList();
    }
}
