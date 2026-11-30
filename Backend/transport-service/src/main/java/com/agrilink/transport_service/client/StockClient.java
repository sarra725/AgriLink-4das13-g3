
package com.agrilink.transport_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "${agrilink.stock.service-name:stock-service}",
        url = "${agrilink.stock.url:}"
)
public interface StockClient {

    @GetMapping("/stock/lots/{idLot}")
    LotDto getLot(@PathVariable("idLot") Long idLot);
}
