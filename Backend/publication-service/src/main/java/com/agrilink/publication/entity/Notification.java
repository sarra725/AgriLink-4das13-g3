package com.agrilink.publication.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "recipient_subject", nullable = false, length = 128)
    private String recipientSubject;

    @Column(name = "actor_subject", length = 128)
    private String actorSubject;

    @Column(name = "actor_name", length = 150)
    private String actorName;

    @Column(nullable = false, length = 40)
    private String type;

    @Column(name = "post_id")
    private Long postId;

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "read_status", nullable = false)
    @Builder.Default
    private boolean readStatus = false;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
