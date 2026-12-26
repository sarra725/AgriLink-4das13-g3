package com.agrilink.publication.repository;

import com.agrilink.publication.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByRecipientSubjectOrderByCreatedAtDesc(String recipientSubject);
    long countByRecipientSubjectAndReadStatusFalse(String recipientSubject);
}
