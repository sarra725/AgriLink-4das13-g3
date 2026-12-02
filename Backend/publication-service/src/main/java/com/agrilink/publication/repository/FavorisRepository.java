package com.agrilink.publication.repository;

import com.agrilink.publication.entity.Favoris;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface FavorisRepository extends JpaRepository<Favoris, Long> {
    boolean existsByUserIdAndPostId(Long userId, Long postId);
    Optional<Favoris> findByUserIdAndPostId(Long userId, Long postId);
    long countByPostId(Long postId);
}
