package com.ayutrack.researchsite;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public class ResearchSiteDtos {

    public record SiteRequest(
            @NotBlank @Size(max = 64) String siteCode,
            @NotBlank @Size(max = 255) String siteName,
            @Size(max = 50) String tier,
            @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal qualityScore,
            @Min(0) Integer activeInvestigators,
            @Size(max = 500) String address,
            @Size(max = 100) String city,
            @Size(max = 100) String state,
            @Size(max = 100) String country,
            @Size(max = 150) String principalInvestigator,
            @Email @Size(max = 150) String contactEmail,
            @Size(max = 50) String contactPhone,
            SiteStatus siteStatus
    ) {}

    public record AssignSiteRequest(
            @Min(0) Integer plannedParticipants,
            @Min(0) Integer enrolledParticipants,
            @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal siteQuality,
            @Min(0) Integer activationDelayDays,
            @Min(0) Integer protocolDeviations,
            SiteStatus siteStatus,
            LocalDate activationDate
    ) {}

    public record SiteResponse(
            Long id,
            String siteCode,
            String siteName,
            String tier,
            BigDecimal qualityScore,
            Integer activeInvestigators,
            String address,
            String city,
            String state,
            String country,
            String principalInvestigator,
            String contactEmail,
            String contactPhone,
            SiteStatus siteStatus,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static SiteResponse from(ResearchSite s) {
            return new SiteResponse(
                    s.getId(),
                    s.getSiteCode(),
                    s.getSiteName(),
                    s.getTier(),
                    s.getQualityScore(),
                    s.getActiveInvestigators(),
                    s.getAddress(),
                    s.getCity(),
                    s.getState(),
                    s.getCountry(),
                    s.getPrincipalInvestigator(),
                    s.getContactEmail(),
                    s.getContactPhone(),
                    s.getSiteStatus(),
                    s.getCreatedAt(),
                    s.getUpdatedAt()
            );
        }
    }

    public record TrialSiteResponse(
            Long id,
            Long trialId,
            Long siteId,
            String siteCode,
            String siteName,
            Integer plannedParticipants,
            Integer enrolledParticipants,
            BigDecimal siteQuality,
            Integer activationDelayDays,
            Integer protocolDeviations,
            SiteStatus siteStatus,
            LocalDate activationDate
    ) {
        public static TrialSiteResponse from(TrialSite ts) {
            return new TrialSiteResponse(
                    ts.getId(),
                    ts.getTrial().getId(),
                    ts.getSite().getId(),
                    ts.getSite().getSiteCode(),
                    ts.getSite().getSiteName(),
                    ts.getPlannedParticipants(),
                    ts.getEnrolledParticipants(),
                    ts.getSiteQuality(),
                    ts.getActivationDelayDays(),
                    ts.getProtocolDeviations(),
                    ts.getSiteStatus(),
                    ts.getActivationDate()
            );
        }
    }
}
