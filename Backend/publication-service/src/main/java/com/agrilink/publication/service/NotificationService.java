package com.agrilink.publication.service;

import com.agrilink.publication.entity.Notification;
import com.agrilink.publication.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public void notify(String recipientSubject, String actorSubject, String actorName,
                       String type, Long postId, String message) {
        if (recipientSubject == null || recipientSubject.equals(actorSubject)) {
            return;
        }
        Notification saved = notificationRepository.save(Notification.builder()
                .recipientSubject(recipientSubject)
                .actorSubject(actorSubject)
                .actorName(actorName)
                .type(type)
                .postId(postId)
                .message(message)
                .readStatus(false)
                .build());
        try {
            messagingTemplate.convertAndSend("/topic/notifications/" + recipientSubject, saved);
        } catch (Exception ex) {
            log.debug("WebSocket broadcast skipped: {}", ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<Notification> getForUser(String subject) {
        return notificationRepository.findByRecipientSubjectOrderByCreatedAtDesc(subject);
    }

    @Transactional(readOnly = true)
    public long countUnread(String subject) {
        return notificationRepository.countByRecipientSubjectAndReadStatusFalse(subject);
    }

    @Transactional
    public void markAsRead(Long id) {
        notificationRepository.findById(id).ifPresent(n -> {
            n.setReadStatus(true);
            notificationRepository.save(n);
        });
    }

    @Transactional
    public void markAllAsRead(String subject) {
        List<Notification> list = notificationRepository.findByRecipientSubjectOrderByCreatedAtDesc(subject);
        list.forEach(n -> n.setReadStatus(true));
        notificationRepository.saveAll(list);
    }
}
