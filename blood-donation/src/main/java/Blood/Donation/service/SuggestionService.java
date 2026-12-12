package Blood.Donation.service;

import Blood.Donation.dto.RequestDtos.BankSuggestionDto;
import Blood.Donation.dto.RequestDtos.SuggestionResponse;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.InventoryItem;
import Blood.Donation.entity.InventoryStatus;
import Blood.Donation.repository.InventoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Suggests banks that REPORT matching stock, sorted by approximate distance.
 * This is informational only: it never reserves, allocates or releases blood,
 * and it never replaces authorised staff confirmation.
 */
@Service
public class SuggestionService {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private final InventoryRepository inventoryRepository;

    public SuggestionService(InventoryRepository inventoryRepository) {
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional(readOnly = true)
    public SuggestionResponse suggest(BloodGroup group, BloodComponent component, int requiredUnits,
                                      Double latitude, Double longitude, Double maxDistanceKm) {
        List<InventoryItem> items = inventoryRepository.findMatchingAvailable(
                group, component, InventoryStatus.AVAILABLE);

        Map<Long, BankSuggestionDto> byBank = new LinkedHashMap<>();
        for (InventoryItem item : items) {
            BloodBank bank = item.getBloodBank();
            Double distance = haversine(latitude, longitude, bank.getLatitude(), bank.getLongitude());
            if (maxDistanceKm != null && distance != null && distance > maxDistanceKm) continue;
            BankSuggestionDto existing = byBank.get(bank.getId());
            int units = existing == null ? item.getAvailableUnits()
                    : existing.matchingUnits() + item.getAvailableUnits();
            byBank.put(bank.getId(), new BankSuggestionDto(
                    bank.getId(), bank.getName(), bank.getOwnershipType(), bank.getCity(), bank.getAddress(),
                    distance, units, bank.getContactPhone(), true));
        }
        List<BankSuggestionDto> suggestions = new ArrayList<>(byBank.values());
        // Unknown distance goes last; nearer banks first.
        suggestions.sort(Comparator.comparing(BankSuggestionDto::distanceKm,
                Comparator.nullsLast(Comparator.naturalOrder())));
        return new SuggestionResponse(group.getLabel(), component.getLabel(), requiredUnits, suggestions,
                "Informational only: reported stock is not a guarantee of availability or clinical suitability. "
                        + "Authorised staff must verify and confirm any release.", true);
    }

    /** Haversine formula; returns null when coordinates are incomplete. */
    public static Double haversine(Double lat1, Double lon1, Double lat2, Double lon2) {
        if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.pow(Math.sin(dLon / 2), 2);
        return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
