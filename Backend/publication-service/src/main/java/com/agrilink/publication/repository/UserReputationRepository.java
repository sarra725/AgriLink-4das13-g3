package com.agrilink.publication.repository;

import com.agrilink.publication.entity.UserReputation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserReputationRepository extends JpaRepository<UserReputation, Long> {
    Optional<UserReputation> findByUserSubject(String userSubject);
    List<UserReputation> findTop5ByOrderByPointsDesc();
}
