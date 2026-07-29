package com.web.app.repositories;

import com.web.app.entities.ShipmentOffering;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ShipmentOfferingRepository extends JpaRepository<ShipmentOffering, Long> {

}
