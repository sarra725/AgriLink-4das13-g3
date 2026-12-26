package com.agrilink.publication.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "likes",
        uniqueConstraints = @UniqueConstraint(name = "uk_like_user_post", columnNames = {"user_id", "post_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Like {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Boolean statut = Boolean.TRUE;

    @Column(name = "reaction_type", length = 20)
    @Builder.Default
    private String reactionType = "LIKE";

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "user_subject", length = 128)
    private String userSubject;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "post_id", nullable = false)
    private Post post;
}
