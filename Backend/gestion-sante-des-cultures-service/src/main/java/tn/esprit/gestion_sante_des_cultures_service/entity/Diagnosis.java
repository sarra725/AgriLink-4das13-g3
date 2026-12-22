package tn.esprit.gestion_sante_des_cultures_service.entity;
import org.hibernate.annotations.CreationTimestamp;
import tn.esprit.gestion_sante_des_cultures_service.entity.enums.DiagnosisStatus;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
/**
 * A diagnosis session. userId, farmId and plantId are plain identifiers:
 * users and farms are owned by other microservices (no JPA relation).
 */
@Entity
@Table(name = "diagnosis")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Diagnosis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private Long farmId;

    @Column(nullable = false)
    private Long plantId;

    /** Facultatif : la culture malade, gérée par exploitation-service (un simple numéro, autre base). */
    private Long cultureId;

    private LocalDateTime diagnosedAt;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private DiagnosisStatus status;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Builder.Default
    @OneToMany(mappedBy = "diagnosis", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("answeredAt ASC")
    private List<DiagnosisAnswer> answers = new ArrayList<>();

    @Builder.Default
    @OneToMany(mappedBy = "diagnosis", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("matchPercentage DESC, id ASC")
    private List<DiagnosisResult> results = new ArrayList<>();

}
