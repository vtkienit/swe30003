package com.web.app.repositories;

import com.web.app.entities.ShipmentOffering;
import org.springframework.data.jpa.repository.JpaRepository;

// Access public shipment offering records
public interface ShipmentOfferingRepository extends JpaRepository<ShipmentOffering, Long> {

}
