package Blood.Donation.dto;

import java.util.List;
import java.util.Map;

/**
 * DTOs for the controlled hospital directory import tool.
 */
public final class FacilityDirectoryImportDtos {

    private FacilityDirectoryImportDtos() {}

    /**
     * Summary of a dry-run or an actual import.
     */
    public record FacilityDirectoryImportReport(
            String csvPath,
            int totalRecords,
            int newRecordsEligible,
            int existingSourceIdMatches,
            int exactDuplicates,
            int possibleDuplicates,
            int invalidRecords,
            int insertedRecords,
            List<String> details,
            Map<String, Integer> approvedReviewClassifications,
            List<String> approvedReviewSourceIds,
            Map<String, Integer> excludedReviewClassifications,
            List<String> excludedReviewSourceIds,
            Map<String, List<String>> reviewClassificationSourceIds,
            int existingDatabaseMatches,
            List<String> existingDatabaseMatchSourceIds,
            int otherDuplicateMatches,
            List<String> otherDuplicateMatchSourceIds,
            List<String> invalidSourceIds,
            List<String> finalProposedImportSet
    ) {

        /** Backward-compatible constructor for existing callers. */
        public FacilityDirectoryImportReport(
                String csvPath,
                int totalRecords,
                int newRecordsEligible,
                int existingSourceIdMatches,
                int exactDuplicates,
                int possibleDuplicates,
                int invalidRecords,
                int insertedRecords,
                List<String> details) {
            this(csvPath, totalRecords, newRecordsEligible, existingSourceIdMatches,
                    exactDuplicates, possibleDuplicates, invalidRecords, insertedRecords, details,
                    Map.of(), List.of(), Map.of(), List.of(), Map.of(), 0, List.of(),
                    0, List.of(), List.of(), List.of());
        }

        public FacilityDirectoryImportReport {
            details = details == null ? List.of() : List.copyOf(details);
            approvedReviewClassifications = approvedReviewClassifications == null
                    ? Map.of() : Map.copyOf(approvedReviewClassifications);
            approvedReviewSourceIds = approvedReviewSourceIds == null ? List.of() : List.copyOf(approvedReviewSourceIds);
            excludedReviewClassifications = excludedReviewClassifications == null
                    ? Map.of() : Map.copyOf(excludedReviewClassifications);
            excludedReviewSourceIds = excludedReviewSourceIds == null ? List.of() : List.copyOf(excludedReviewSourceIds);
            reviewClassificationSourceIds = reviewClassificationSourceIds == null
                    ? Map.of() : copyClassificationSourceIds(reviewClassificationSourceIds);
            existingDatabaseMatchSourceIds = existingDatabaseMatchSourceIds == null
                    ? List.of() : List.copyOf(existingDatabaseMatchSourceIds);
            otherDuplicateMatchSourceIds = otherDuplicateMatchSourceIds == null
                    ? List.of() : List.copyOf(otherDuplicateMatchSourceIds);
            invalidSourceIds = invalidSourceIds == null ? List.of() : List.copyOf(invalidSourceIds);
            finalProposedImportSet = finalProposedImportSet == null ? List.of() : List.copyOf(finalProposedImportSet);
        }

        private static Map<String, List<String>> copyClassificationSourceIds(Map<String, List<String>> source) {
            java.util.Map<String, List<String>> copy = new java.util.LinkedHashMap<>();
            for (java.util.Map.Entry<String, List<String>> entry : source.entrySet()) {
                copy.put(entry.getKey(), entry.getValue() == null ? List.of() : List.copyOf(entry.getValue()));
            }
            return java.util.Collections.unmodifiableMap(copy);
        }
    }

    /**
     * Explicit confirmation request for an actual import.
     */
    public record FacilityDirectoryImportConfirmRequest(String confirmationToken) {
        public static final String REQUIRED_TOKEN = "CONFIRM_IMPORT";
        public boolean isConfirmed() {
            return REQUIRED_TOKEN.equals(confirmationToken);
        }
    }
}
