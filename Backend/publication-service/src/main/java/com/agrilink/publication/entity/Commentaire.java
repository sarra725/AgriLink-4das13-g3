package com.agrilink.publication.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "commentaires")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Commentaire {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String contenu;

    @Column(name = "date_commentaire", nullable = false)
    private LocalDateTime dateCommentaire;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "author_subject", length = 128)
    private String authorSubject;

    @Column(name = "author_name", length = 150)
    private String authorName;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(name = "likes_count", nullable = false)
    @Builder.Default
    private int likesCount = 0;

    @Column(nullable = false)
    @Builder.Default
    private boolean modifie = false;

    @Column(name = "report_count", nullable = false)
    @Builder.Default
    private int reportCount = 0;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "post_id", nullable = false)
    private Post post;

    @PrePersist
    public void prePersist() {
        if (dateCommentaire == null) {
            dateCommentaire = LocalDateTime.now();
        }
    }
}
