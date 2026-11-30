
package com.agrilink.transport_service.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Itineraire {

    private String id;
    private String origine;
    private String destination;
    private Double distanceKm;
    private Integer dureeEstimeeMinutes;
}
