package com.web.app.services;

import com.web.app.dtos.ShipmentOfferingResponse;
import com.web.app.entities.ShipmentOffering;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.ShipmentOfferingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import java.util.List;

// Provide shipment offerings to the public pages
@Service
public class ShipmentOfferingService {

    private final ShipmentOfferingRepository shipmentOfferingRepository;

    // Inject shipment offering data access
    public ShipmentOfferingService(ShipmentOfferingRepository shipmentOfferingRepository) {
        this.shipmentOfferingRepository = shipmentOfferingRepository;
    }

    // Load every available shipment offering
    public List<ShipmentOfferingResponse> getAllOfferings() {
        // Convert each offering entity into public API data
        return shipmentOfferingRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Load one public offering by id
    public ShipmentOfferingResponse getOfferingById(Long offeringId) {
        ShipmentOffering offering = shipmentOfferingRepository.findById(offeringId)
                .orElseThrow(() -> new BaseException(
                        "Shipment offering not found",
                        HttpStatus.NOT_FOUND
                ));

        return toResponse(offering);
    }

    // Convert an offering entity to API data
    private ShipmentOfferingResponse toResponse(ShipmentOffering offering) {
        return new ShipmentOfferingResponse(
                offering.getId(),
                offering.getBranch().getId(),
                offering.getBranch().getName(),
                offering.getName(),
                offering.getDescription(),
                offering.getOriginCity(),
                offering.getDestinationCity(),
                offering.getPricePerKm(),
                offering.getMaxWeightKg()
        );
    }
}
