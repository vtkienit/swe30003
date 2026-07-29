package com.web.app.services;

import com.web.app.dtos.ShipmentOfferingResponse;
import com.web.app.entities.ShipmentOffering;
import com.web.app.exceptions.BaseException;
import com.web.app.repositories.ShipmentOfferingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ShipmentOfferingService {

    private final ShipmentOfferingRepository shipmentOfferingRepository;

    public ShipmentOfferingService(ShipmentOfferingRepository shipmentOfferingRepository) {
        this.shipmentOfferingRepository = shipmentOfferingRepository;
    }

    public List<ShipmentOfferingResponse> getAllOfferings() {
        return shipmentOfferingRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public ShipmentOfferingResponse getOfferingById(Long offeringId) {
        ShipmentOffering offering = shipmentOfferingRepository.findById(offeringId)
                .orElseThrow(() -> new BaseException(
                        "Shipment offering not found",
                        HttpStatus.NOT_FOUND
                ));

        return toResponse(offering);
    }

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
