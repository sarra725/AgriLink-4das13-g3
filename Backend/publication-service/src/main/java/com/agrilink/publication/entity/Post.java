package com.agrilink.publication.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "posts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Post {

    public static final int DEFAULT_POPULAIRE = 0;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String titre;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String contenu;

    @Column(name = "date_publication", nullable = false)
    private LocalDateTime datePublication;

    @Column(nullable = false)
    @Builder.Default
    private int populaire = 0;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "author_subject", length = 128)
    private String authorSubject;

    @Column(name = "author_name", length = 150)
    private String authorName;

    @Column(name = "author_role", length = 60)
    private String authorRole;

    @Column(length = 80)
    private String categorie;

    @Column(length = 500)
    private String hashtags;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "post_images", joinColumns = @JoinColumn(name = "post_id"))
    @Column(name = "image_url", columnDefinition = "TEXT")
    @Builder.Default
    private List<String> images = new ArrayList<>();

    @Column(nullable = false)
    @Builder.Default
    private boolean brouillon = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean modifie = false;

    @Column(name = "date_modification")
    private LocalDateTime dateModification;

    @Column(nullable = false)
    @Builder.Default
    private long vues = 0L;

    @Column(name = "meilleure_reponse_id")
    private Long meilleureReponseId;

    @Column(name = "moderation_status", length = 20)
    @Builder.Default
    private String moderationStatus = "APPROVED";

    @Column(name = "report_count", nullable = false)
    @Builder.Default
    private int reportCount = 0;

    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Commentaire> commentaires = new ArrayList<>();

    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Like> likes = new ArrayList<>();

    @OneToMany(mappedBy = "post", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Favoris> favoris = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (datePublication == null) {
            datePublication = LocalDateTime.now();
        }
    }
}
