package Blood.Donation.config;

import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.DocumentType;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.RequestPriority;
import Blood.Donation.entity.RequestStatus;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.VerificationStatus;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Jackson's @JsonCreator handles JSON bodies, but query parameters and path
 * variables are converted by Spring MVC. Explicit Converter classes (not
 * lambdas, which lose generic type information) delegate to the same parsers
 * so "O+" / "government" / "patient" work everywhere.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverter(new BloodGroupConverter());
        registry.addConverter(new BloodComponentConverter());
        registry.addConverter(new RoleConverter());
        registry.addConverter(new RequestPriorityConverter());
        registry.addConverter(new OwnershipTypeConverter());
        registry.addConverter(new RequestStatusConverter());
        registry.addConverter(new DocumentTypeConverter());
        registry.addConverter(new VerificationStatusConverter());
    }

    private static String requireText(String source) {
        if (source == null || source.isBlank()) {
            throw new IllegalArgumentException("Value is required");
        }
        return source;
    }

    private static final class BloodGroupConverter implements Converter<String, BloodGroup> {
        @Override public BloodGroup convert(String source) { return BloodGroup.from(requireText(source)); }
    }

    private static final class BloodComponentConverter implements Converter<String, BloodComponent> {
        @Override public BloodComponent convert(String source) { return BloodComponent.from(requireText(source)); }
    }

    private static final class RoleConverter implements Converter<String, Role> {
        @Override public Role convert(String source) { return Role.from(requireText(source)); }
    }

    private static final class RequestPriorityConverter implements Converter<String, RequestPriority> {
        @Override public RequestPriority convert(String source) { return RequestPriority.from(requireText(source)); }
    }

    private static final class OwnershipTypeConverter implements Converter<String, OwnershipType> {
        @Override public OwnershipType convert(String source) { return OwnershipType.from(requireText(source)); }
    }

    private static final class RequestStatusConverter implements Converter<String, RequestStatus> {
        @Override public RequestStatus convert(String source) { return RequestStatus.valueOf(requireText(source).toUpperCase()); }
    }

    private static final class DocumentTypeConverter implements Converter<String, DocumentType> {
        @Override public DocumentType convert(String source) { return DocumentType.valueOf(requireText(source).toUpperCase()); }
    }

    private static final class VerificationStatusConverter implements Converter<String, VerificationStatus> {
        @Override public VerificationStatus convert(String source) { return VerificationStatus.valueOf(requireText(source).toUpperCase()); }
    }
}
