package com.agrilink.publication.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "user_reputations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserReputation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_subject", nullable = false, unique = true, length = 128)
    private String userSubject;

    @Column(name = "display_name", length = 150)
    private String displayName;

    @Column(nullable = false)
    @Builder.Default
    private int points = 0;

    @Column(nullable = false, length = 60)
    @Builder.Default
    private String badge = "Nouveau membre";

    public void addPoints(int delta) {
        this.points = Math.max(0, this.points + delta);
        this.badge = computeBadge(this.points);
    }

    public static String computeBadge(int pts) {
        if (pts >= 200) return "Ambassadeur AgriLink";
        if (pts >= 100) return "Expert agricole";
        if (pts >= 50) return "Contributeur";
        if (pts >= 15) return "Agriculteur actif";
        return "Nouveau membre";
    }
}
