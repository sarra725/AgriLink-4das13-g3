package com.agrilink.publication.repository;

import com.agrilink.publication.entity.ModerationReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ModerationReportRepository extends JpaRepository<ModerationReport, Long> {
    List<ModerationReport> findByStatusOrderByCreatedAtDesc(String status);
}
