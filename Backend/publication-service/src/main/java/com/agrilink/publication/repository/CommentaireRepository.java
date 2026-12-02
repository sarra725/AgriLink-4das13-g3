package com.agrilink.publication.repository;

import com.agrilink.publication.entity.Commentaire;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentaireRepository extends JpaRepository<Commentaire, Long> {
    List<Commentaire> findByPostIdOrderByDateCommentaireDesc(Long postId);
    long countByPostId(Long postId);
}
