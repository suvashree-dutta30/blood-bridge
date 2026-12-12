package Blood.Donation;

import Blood.Donation.security.TokenHasher;
import Blood.Donation.service.SuggestionService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class UtilityTests {

    @Test
    void tokenHashIsDeterministicAndDoesNotContainRawToken() {
        String raw = "my-secret-token";
        String hash = TokenHasher.sha256(raw);
        assertEquals(64, hash.length());
        assertEquals(hash, TokenHasher.sha256(raw));
        assertFalse(hash.contains(raw));
        assertNotEquals(hash, TokenHasher.sha256("other-token"));
    }

    @Test
    void haversineGivesApproximateDistanceForKnownCoordinates() {
        // Mumbai -> Pune is roughly 125 km by great-circle distance.
        Double km = SuggestionService.haversine(19.076, 72.8777, 18.5204, 73.8567);
        assertNotNull(km);
        assertTrue(km > 110 && km < 140, "Distance was " + km);
        assertNull(SuggestionService.haversine(null, 72.8, 18.5, 73.8));
    }
}
