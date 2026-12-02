package tn.esprit.gestion_sante_des_cultures_service.entity;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.MatchType;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Diagnosis rule of a disease. A rule has no plantId: its plant is derived
 * from its conditions (condition -> plantSymptom -> plant).
 */
@Entity
@Table(name = "disease_rule")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiseaseRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private MatchType matchType;

    /** Lower value = higher priority. */
    @Column(nullable = false)
    private Integer priority;

    @Column(nullable = false)
    private Double minMatchPercentage;

    @Builder.Default
    @Column(nullable = false)
    private Boolean active = Boolean.TRUE;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "disease_id", nullable = false)
    private Disease disease;

    @Builder.Default
    @OneToMany(mappedBy = "diseaseRule", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DiseaseRuleCondition> conditions = new ArrayList<>();

}
