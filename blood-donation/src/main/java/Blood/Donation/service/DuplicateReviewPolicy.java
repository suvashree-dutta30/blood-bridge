package Blood.Donation.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;

/**
 * Explicit per-record duplicate review from Phase 10E.4.
 *
 * <p>Only records reviewed as {@link ReviewClassification#DISTINCT_FACILITIES}
 * may bypass the generic possible-duplicate check. All other reviewed records
 * remain excluded. Unknown review classifications fail closed.</p>
 */
public final class DuplicateReviewPolicy {

    public enum ReviewClassification {
        CONFIRMED_DUPLICATE,
        LIKELY_DUPLICATE,
        DISTINCT_FACILITIES,
        NEEDS_MANUAL_VERIFICATION;

        static ReviewClassification fromValue(String value) {
            if (value == null || value.isBlank()) {
                throw new IllegalStateException("Invalid review classification: blank value");
            }
            String normalised = value.trim();
            for (ReviewClassification classification : values()) {
                if (classification.name().equals(normalised)) {
                    return classification;
                }
            }
            throw new IllegalStateException("Unknown review classification: " + normalised);
        }
    }

    public record ReviewedCandidate(
            int candidateNumber,
            String primarySourceRecordId,
            String duplicateSourceRecordId,
            List<String> sourceRecordIds,
            ReviewClassification classification,
            String reason) {

        public ReviewedCandidate {
            Objects.requireNonNull(classification, "classification");
            sourceRecordIds = sourceRecordIds == null ? List.of() : List.copyOf(sourceRecordIds);
            if (duplicateSourceRecordId == null || duplicateSourceRecordId.isBlank()) {
                throw new IllegalStateException("Reviewed candidate has no duplicate_source_record_id");
            }
            duplicateSourceRecordId = duplicateSourceRecordId.trim();
        }
    }

    private final List<ReviewedCandidate> candidates;
    private final Map<String, ReviewedCandidate> candidatesByTriggerSourceId;
    private final Map<String, ReviewedCandidate> candidatesByAnySourceId;
    private final Set<String> blockedSourceIds;
    private final Set<String> possibleDuplicateOverrideSourceIds;
    private final Set<String> approvedSourceIds;
    private final Map<ReviewClassification, Set<String>> sourceIdsByClassification;
    private final Map<ReviewClassification, Set<String>> triggerSourceIdsByClassification;

    private DuplicateReviewPolicy(List<ReviewedCandidate> candidates) {
        this.candidates = List.copyOf(candidates);
        this.candidatesByTriggerSourceId = new HashMap<>();
        this.candidatesByAnySourceId = new HashMap<>();
        this.blockedSourceIds = new TreeSet<>();
        this.possibleDuplicateOverrideSourceIds = new TreeSet<>();
        this.approvedSourceIds = new TreeSet<>();
        this.sourceIdsByClassification = new EnumMap<>(ReviewClassification.class);
        this.triggerSourceIdsByClassification = new EnumMap<>(ReviewClassification.class);
        for (ReviewClassification classification : ReviewClassification.values()) {
            sourceIdsByClassification.put(classification, new TreeSet<>());
            triggerSourceIdsByClassification.put(classification, new TreeSet<>());
        }

        for (ReviewedCandidate candidate : candidates) {
            String triggerId = candidate.duplicateSourceRecordId();
            if (candidatesByTriggerSourceId.put(triggerId, candidate) != null) {
                throw new IllegalStateException("Duplicate reviewed source ID: " + triggerId);
            }
            for (String sourceId : candidate.sourceRecordIds()) {
                if (!sourceId.isBlank()) {
                    candidatesByAnySourceId.putIfAbsent(sourceId, candidate);
                }
            }
            candidatesByAnySourceId.put(triggerId, candidate);
            triggerSourceIdsByClassification.get(candidate.classification()).add(triggerId);
            sourceIdsByClassification.get(candidate.classification()).add(triggerId);
            sourceIdsByClassification.get(candidate.classification()).addAll(candidate.sourceRecordIds());

            if (candidate.classification() == ReviewClassification.DISTINCT_FACILITIES) {
                possibleDuplicateOverrideSourceIds.add(triggerId);
                approvedSourceIds.add(triggerId);
            } else if (candidate.classification() == ReviewClassification.CONFIRMED_DUPLICATE) {
                // The reviewed duplicate member is redundant; retention of any
                // other record is a separate human decision, not an auto-merge.
                blockedSourceIds.add(triggerId);
            } else {
                // No automatic choice between conflicting/unresolved records.
                blockedSourceIds.add(triggerId);
                blockedSourceIds.addAll(candidate.sourceRecordIds());
                if (candidate.primarySourceRecordId() != null
                        && !candidate.primarySourceRecordId().isBlank()) {
                    blockedSourceIds.add(candidate.primarySourceRecordId().trim());
                }
            }
        }
    }

    public static DuplicateReviewPolicy fromCsv(Path reviewCsvPath) {
        Objects.requireNonNull(reviewCsvPath, "reviewCsvPath");
        try {
            List<List<String>> records = readCsvRecords(reviewCsvPath);
            if (records.isEmpty()) {
                throw new IllegalStateException("Duplicate review CSV is empty: " + reviewCsvPath);
            }

            List<String> headers = new ArrayList<>();
            for (String header : records.get(0)) {
                headers.add(header.trim());
            }
            if (!headers.isEmpty() && headers.get(0).startsWith("\uFEFF")) {
                headers.set(0, headers.get(0).substring(1));
            }
            Map<String, Integer> index = new HashMap<>();
            for (int i = 0; i < headers.size(); i++) {
                index.put(headers.get(i), i);
            }
            requireColumn(index, "candidate_number", reviewCsvPath);
            requireColumn(index, "candidate_category", reviewCsvPath);
            requireColumn(index, "primary_source_record_id", reviewCsvPath);
            requireColumn(index, "duplicate_source_record_id", reviewCsvPath);
            requireColumn(index, "source_record_ids", reviewCsvPath);
            requireColumn(index, "recommendation", reviewCsvPath);
            requireColumn(index, "reason", reviewCsvPath);

            List<ReviewedCandidate> candidates = new ArrayList<>();
            for (int rowNumber = 1; rowNumber < records.size(); rowNumber++) {
                List<String> fields = records.get(rowNumber);
                if (fields.size() == 1 && fields.get(0).isBlank()) {
                    continue;
                }
                String recommendation = get(fields, index, "recommendation");
                ReviewClassification classification = ReviewClassification.fromValue(recommendation);
                String triggerId = requireValue(get(fields, index, "duplicate_source_record_id"),
                        "duplicate_source_record_id", reviewCsvPath, rowNumber);
                String primaryId = trimToNull(get(fields, index, "primary_source_record_id"));
                List<String> sourceRecordIds = splitSourceRecordIds(get(fields, index, "source_record_ids"));
                if (sourceRecordIds.isEmpty()) {
                    sourceRecordIds = new ArrayList<>();
                    if (primaryId != null) {
                        sourceRecordIds.add(primaryId);
                    }
                    sourceRecordIds.add(triggerId);
                }
                if (!sourceRecordIds.contains(triggerId)) {
                    sourceRecordIds = new ArrayList<>(sourceRecordIds);
                    sourceRecordIds.add(triggerId);
                }

                int candidateNumber;
                try {
                    candidateNumber = Integer.parseInt(trimToNull(get(fields, index, "candidate_number")) == null
                            ? "-1" : get(fields, index, "candidate_number").trim());
                } catch (NumberFormatException e) {
                    throw new IllegalStateException("Invalid candidate_number at review CSV row " + (rowNumber + 1), e);
                }

                candidates.add(new ReviewedCandidate(
                        candidateNumber,
                        primaryId,
                        triggerId,
                        sourceRecordIds,
                        classification,
                        trimToNull(get(fields, index, "reason")) == null ? "" : get(fields, index, "reason").trim()));
            }
            return new DuplicateReviewPolicy(candidates);
        } catch (IOException e) {
            throw new IllegalStateException("Unable to read duplicate review CSV: " + reviewCsvPath, e);
        }
    }

    private static void requireColumn(Map<String, Integer> index, String name, Path path) {
        if (!index.containsKey(name)) {
            throw new IllegalStateException("Duplicate review CSV " + path + " is missing column " + name);
        }
    }

    private static String requireValue(String value, String name, Path path, int rowNumber) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            throw new IllegalStateException("Missing " + name + " at review CSV row " + (rowNumber + 1)
                    + " in " + path);
        }
        return trimmed;
    }

    private static String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static String get(List<String> fields, Map<String, Integer> index, String column) {
        Integer i = index.get(column);
        if (i == null || i >= fields.size()) {
            return null;
        }
        return fields.get(i);
    }

    private static List<String> splitSourceRecordIds(String value) {
        if (value == null || value.isBlank()) {
            return List.of();
        }
        List<String> ids = new ArrayList<>();
        for (String part : value.split(";")) {
            String trimmed = trimToNull(part);
            if (trimmed != null && !ids.contains(trimmed)) {
                ids.add(trimmed);
            }
        }
        return ids;
    }

    /** RFC4180 reader with embedded commas, quoted quotes, CRLF, and embedded newlines. */
    private static List<List<String>> readCsvRecords(Path path) throws IOException {
        String content = Files.readString(path, StandardCharsets.UTF_8);
        if (!content.isEmpty() && content.charAt(0) == '\uFEFF') {
            content = content.substring(1);
        }
        List<List<String>> records = new ArrayList<>();
        List<String> record = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean inQuotes = false;
        boolean fieldStarted = false;
        boolean recordStarted = false;

        for (int i = 0; i < content.length(); i++) {
            char ch = content.charAt(i);
            if (inQuotes) {
                if (ch == '"') {
                    if (i + 1 < content.length() && content.charAt(i + 1) == '"') {
                        field.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    field.append(ch);
                }
                fieldStarted = true;
                recordStarted = true;
                continue;
            }

            if (ch == '"' && !fieldStarted) {
                inQuotes = true;
                fieldStarted = true;
                recordStarted = true;
            } else if (ch == ',') {
                record.add(field.toString());
                field.setLength(0);
                fieldStarted = false;
                recordStarted = true;
            } else if (ch == '\n' || ch == '\r') {
                if (ch == '\r' && i + 1 < content.length() && content.charAt(i + 1) == '\n') {
                    i++;
                }
                record.add(field.toString());
                field.setLength(0);
                fieldStarted = false;
                if (recordStarted || !record.isEmpty() || !records.isEmpty()) {
                    records.add(record);
                    record = new ArrayList<>();
                }
                recordStarted = false;
            } else {
                field.append(ch);
                fieldStarted = true;
                recordStarted = true;
            }
        }
        if (recordStarted || fieldStarted || !field.toString().isEmpty() || !record.isEmpty()) {
            record.add(field.toString());
            records.add(record);
        }
        return records;
    }

    public Optional<ReviewedCandidate> findByTriggerSourceId(String sourceRecordId) {
        if (sourceRecordId == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(candidatesByTriggerSourceId.get(sourceRecordId.trim()));
    }

    public Optional<ReviewedCandidate> findByAnySourceId(String sourceRecordId) {
        if (sourceRecordId == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(candidatesByAnySourceId.get(sourceRecordId.trim()));
    }

    public boolean isReviewedDistinctFacility(String sourceRecordId) {
        return sourceRecordId != null
                && possibleDuplicateOverrideSourceIds.contains(sourceRecordId.trim());
    }

    public boolean isBlockedSourceId(String sourceRecordId) {
        return sourceRecordId != null && blockedSourceIds.contains(sourceRecordId.trim());
    }

    public Optional<ReviewClassification> classificationForAnySourceId(String sourceRecordId) {
        return findByAnySourceId(sourceRecordId).map(ReviewedCandidate::classification);
    }

    public List<ReviewedCandidate> candidates() {
        return candidates;
    }

    public Map<ReviewClassification, Integer> classificationCounts() {
        Map<ReviewClassification, Integer> counts = new EnumMap<>(ReviewClassification.class);
        for (ReviewClassification classification : ReviewClassification.values()) {
            counts.put(classification, 0);
        }
        for (ReviewedCandidate candidate : candidates) {
            counts.merge(candidate.classification(), 1, Integer::sum);
        }
        return Collections.unmodifiableMap(counts);
    }

    public Map<String, Integer> approvedClassificationCounts() {
        return singleClassificationCount(ReviewClassification.DISTINCT_FACILITIES,
                classificationCounts().get(ReviewClassification.DISTINCT_FACILITIES));
    }

    public Map<String, Integer> excludedClassificationCounts() {
        Map<String, Integer> result = new LinkedHashMap<>();
        Map<ReviewClassification, Integer> counts = classificationCounts();
        result.put(ReviewClassification.CONFIRMED_DUPLICATE.name(), counts.get(ReviewClassification.CONFIRMED_DUPLICATE));
        result.put(ReviewClassification.LIKELY_DUPLICATE.name(), counts.get(ReviewClassification.LIKELY_DUPLICATE));
        result.put(ReviewClassification.NEEDS_MANUAL_VERIFICATION.name(),
                counts.get(ReviewClassification.NEEDS_MANUAL_VERIFICATION));
        return Collections.unmodifiableMap(result);
    }

    private static Map<String, Integer> singleClassificationCount(ReviewClassification classification, int count) {
        Map<String, Integer> result = new LinkedHashMap<>();
        result.put(classification.name(), count);
        return Collections.unmodifiableMap(result);
    }

    public List<String> approvedSourceIds() {
        return List.copyOf(approvedSourceIds);
    }

    public List<String> excludedSourceIds() {
        return List.copyOf(blockedSourceIds);
    }

    public Map<String, List<String>> classificationSourceIds() {
        Map<String, List<String>> result = new LinkedHashMap<>();
        for (ReviewClassification classification : ReviewClassification.values()) {
            result.put(classification.name(), List.copyOf(sourceIdsByClassification.get(classification)));
        }
        return Collections.unmodifiableMap(result);
    }

    public Map<String, List<String>> triggerSourceIdsByClassification() {
        Map<String, List<String>> result = new LinkedHashMap<>();
        for (ReviewClassification classification : ReviewClassification.values()) {
            result.put(classification.name(), List.copyOf(triggerSourceIdsByClassification.get(classification)));
        }
        return Collections.unmodifiableMap(result);
    }

    public static String normalise(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
