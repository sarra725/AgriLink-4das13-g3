package com.agrilink.transport_service.config;

import com.agrilink.transport_service.model.AffectationLivraison;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.IndexOperations;
import org.springframework.data.mongodb.core.index.PartialIndexFilter;
import org.springframework.data.mongodb.core.query.Criteria;

/** Index uniques partiels : seules les affectations actives sont concernées. */
@Configuration
public class MongoIndexConfig {

    @Bean
    public ApplicationRunner indexAffectations(MongoTemplate mongo) {
        return args -> {
            IndexOperations ops = mongo.indexOps(AffectationLivraison.class);
            PartialIndexFilter actives = PartialIndexFilter.of(Criteria.where("actif").is(true));
            ops.createIndex(new Index()
                    .on("idVehicule", Sort.Direction.ASC)
                    .on("datePrevue", Sort.Direction.ASC)
                    .unique().partial(actives).named("uk_vehicule_date_active"));
            // Clé différente de l'index simple sur idLivraison, pour éviter un conflit MongoDB
            ops.createIndex(new Index()
                    .on("idLivraison", Sort.Direction.ASC)
                    .on("actif", Sort.Direction.ASC)
                    .unique().partial(actives).named("uk_livraison_active"));
        };
    }
}
