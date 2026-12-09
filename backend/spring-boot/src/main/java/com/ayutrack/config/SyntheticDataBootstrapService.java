package com.ayutrack.config;

import com.ayutrack.adverseevent.AdverseEvent;
import com.ayutrack.adverseevent.AdverseEventRepository;
import com.ayutrack.adverseevent.EventSeverity;
import com.ayutrack.adverseevent.EventStatus;
import com.ayutrack.audit.AuditLogService;
import com.ayutrack.causality.CausalityAssessment;
import com.ayutrack.causality.CausalityAssessmentRepository;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialRepository;
import com.ayutrack.clinicaltrial.TrialStatus;
import com.ayutrack.investigationalproduct.FormulationIngredient;
import com.ayutrack.investigationalproduct.FormulationIngredientRepository;
import com.ayutrack.investigationalproduct.InvestigationalProduct;
import com.ayutrack.investigationalproduct.InvestigationalProductRepository;
import com.ayutrack.investigationalproduct.ProductStatus;
import com.ayutrack.investigationalproduct.TreatmentArm;
import com.ayutrack.investigationalproduct.TreatmentArmRepository;
import com.ayutrack.participant.EnrollmentStatus;
import com.ayutrack.participant.Participant;
import com.ayutrack.participant.ParticipantRepository;
import com.ayutrack.researchsite.ResearchSite;
import com.ayutrack.researchsite.ResearchSiteRepository;
import com.ayutrack.researchsite.SiteStatus;
import com.ayutrack.researchsite.TrialSite;
import com.ayutrack.researchsite.TrialSiteRepository;
import com.ayutrack.treatmentexposure.ConcomitantMedication;
import com.ayutrack.treatmentexposure.ConcomitantMedicationRepository;
import com.ayutrack.treatmentexposure.ExposureStatus;
import com.ayutrack.treatmentexposure.TreatmentExposure;
import com.ayutrack.treatmentexposure.TreatmentExposureRepository;
import com.ayutrack.visit.Visit;
import com.ayutrack.visit.VisitRepository;
import com.ayutrack.visit.VisitStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Idempotent bootstrap service that populates CTMS tables from {@code ai_engine/data/synthetic_v3}
 * CSV datasets whenever the database has no registered trials or research sites.
 */
@Service
public class SyntheticDataBootstrapService {

    private static final Logger log = LoggerFactory.getLogger(SyntheticDataBootstrapService.class);

    private final AppProperties appProperties;
    private final ResearchSiteRepository siteRepository;
    private final ClinicalTrialRepository trialRepository;
    private final TrialSiteRepository trialSiteRepository;
    private final InvestigationalProductRepository productRepository;
    private final FormulationIngredientRepository ingredientRepository;
    private final TreatmentArmRepository treatmentArmRepository;
    private final ParticipantRepository participantRepository;
    private final TreatmentExposureRepository exposureRepository;
    private final ConcomitantMedicationRepository conMedRepository;
    private final VisitRepository visitRepository;
    private final AdverseEventRepository adverseEventRepository;
    private final CausalityAssessmentRepository causalityRepository;
    private final AuditLogService auditLogService;

    public SyntheticDataBootstrapService(
            AppProperties appProperties,
            ResearchSiteRepository siteRepository,
            ClinicalTrialRepository trialRepository,
            TrialSiteRepository trialSiteRepository,
            InvestigationalProductRepository productRepository,
            FormulationIngredientRepository ingredientRepository,
            TreatmentArmRepository treatmentArmRepository,
            ParticipantRepository participantRepository,
            TreatmentExposureRepository exposureRepository,
            ConcomitantMedicationRepository conMedRepository,
            VisitRepository visitRepository,
            AdverseEventRepository adverseEventRepository,
            CausalityAssessmentRepository causalityRepository,
            AuditLogService auditLogService
    ) {
        this.appProperties = appProperties;
        this.siteRepository = siteRepository;
        this.trialRepository = trialRepository;
        this.trialSiteRepository = trialSiteRepository;
        this.productRepository = productRepository;
        this.ingredientRepository = ingredientRepository;
        this.treatmentArmRepository = treatmentArmRepository;
        this.participantRepository = participantRepository;
        this.exposureRepository = exposureRepository;
        this.conMedRepository = conMedRepository;
        this.visitRepository = visitRepository;
        this.adverseEventRepository = adverseEventRepository;
        this.causalityRepository = causalityRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public void seedIfEmpty() {
        AppProperties.Seed cfg = appProperties.getSeed();
        if (!cfg.isSyntheticOnEmpty()) {
            return;
        }
        if (trialRepository.count() > 0 || siteRepository.count() > 0) {
            return;
        }

        Optional<Path> dirOpt = resolveDataDir(cfg.getDataDir());
        if (dirOpt.isEmpty()) {
            log.warn("Synthetic data directory '{}' not found; skipping automatic CTMS bootstrap.", cfg.getDataDir());
            return;
        }
        Path dataDir = dirOpt.get();

        try {
            Map<String, ResearchSite> sitesByCode = seedResearchSites(dataDir.resolve("research_sites.csv"));
            Map<String, ClinicalTrial> trialsByCode = seedClinicalTrials(dataDir.resolve("trials.csv"), cfg.getLimitTrials());
            seedTrialSites(dataDir.resolve("trial_sites.csv"), trialsByCode, sitesByCode);
            Map<String, InvestigationalProduct> productsByCode = seedProducts(dataDir.resolve("investigational_products.csv"));
            seedIngredients(dataDir.resolve("formulation_ingredients.csv"), productsByCode);
            Map<String, TreatmentArm> armsByCode = seedTreatmentArms(dataDir.resolve("treatment_arms.csv"), trialsByCode, productsByCode);
            Map<String, Participant> participantsByCode = seedParticipants(
                    dataDir.resolve("participants.csv"), trialsByCode, sitesByCode, cfg.getLimitParticipants());
            seedExposures(dataDir.resolve("patient_treatment_exposure.csv"), participantsByCode, trialsByCode, armsByCode, productsByCode);
            seedConMeds(dataDir.resolve("concomitant_medications.csv"), participantsByCode, trialsByCode);
            int visitsCount = seedVisits(dataDir.resolve("visits.csv"), participantsByCode, trialsByCode, sitesByCode);
            Map<String, AdverseEvent> eventsByCode = seedAdverseEvents(
                    dataDir.resolve("adverse_events_v3.csv"), participantsByCode, trialsByCode, sitesByCode);
            int causalityCount = seedCausality(dataDir.resolve("causality_assessments.csv"), eventsByCode, productsByCode);

            auditLogService.record(
                    null,
                    "system",
                    "SYSTEM_SYNTHETIC_SEED",
                    "CTMS",
                    "synthetic_v3",
                    "SUCCESS",
                    Map.of(
                            "sites", sitesByCode.size(),
                            "trials", trialsByCode.size(),
                            "participants", participantsByCode.size(),
                            "visits", visitsCount,
                            "adverseEvents", eventsByCode.size(),
                            "causalityAssessments", causalityCount
                    )
            );
            log.info(
                    "Bootstrapped synthetic_v3 CTMS data: {} sites, {} trials, {} participants, {} visits, {} adverse events, {} causality assessments.",
                    sitesByCode.size(), trialsByCode.size(), participantsByCode.size(),
                    visitsCount, eventsByCode.size(), causalityCount
            );
        } catch (IOException ex) {
            log.error("Failed to seed synthetic_v3 CTMS datasets from '{}': {}", dataDir, ex.getMessage(), ex);
        }
    }

    private Optional<Path> resolveDataDir(String configuredDir) {
        List<Path> candidates = List.of(
                Paths.get(configuredDir),
                Paths.get("..", "..", configuredDir),
                Paths.get("..", configuredDir)
        );
        for (Path candidate : candidates) {
            Path normalized = candidate.toAbsolutePath().normalize();
            if (Files.isDirectory(normalized) && Files.exists(normalized.resolve("trials.csv"))) {
                return Optional.of(normalized);
            }
        }
        return Optional.empty();
    }

    private Map<String, ResearchSite> seedResearchSites(Path csvPath) throws IOException {
        Map<String, ResearchSite> map = new HashMap<>();
        List<ResearchSite> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("site_id"));
            String name = cleanStr(row.get("site_name"));
            if (code == null || name == null || map.containsKey(code)) {
                continue;
            }
            ResearchSite site = new ResearchSite();
            site.setSiteCode(code);
            site.setSiteName(name);
            site.setTier(defaultStr(row.get("tier"), "Tier-1"));
            site.setQualityScore(parseDecimal(row.get("quality"), BigDecimal.valueOf(0.850), 3));
            site.setActiveInvestigators(parseInt(row.get("active_investigators"), 1));
            site.setCountry("India");
            site.setSiteStatus(SiteStatus.ACTIVE);
            batch.add(site);
            map.put(code, site);
        }
        siteRepository.saveAll(batch);
        return map;
    }

    private Map<String, ClinicalTrial> seedClinicalTrials(Path csvPath, int limit) throws IOException {
        Map<String, ClinicalTrial> map = new HashMap<>();
        List<ClinicalTrial> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, limit)) {
            String code = cleanStr(row.get("trial_id"));
            String title = cleanStr(row.get("trial_title"));
            LocalDate startDate = parseDate(row.get("trial_start_date"));
            if (code == null || title == null || startDate == null || map.containsKey(code)) {
                continue;
            }
            ClinicalTrial t = new ClinicalTrial();
            t.setTrialCode(code);
            t.setTrialTitle(title);
            t.setPhase(defaultStr(row.get("phase"), "Phase II"));
            t.setStudyType("Interventional");
            t.setTherapeuticArea(cleanStr(row.get("therapeutic_area")));
            t.setProtocolNumber("PROTO-" + code);
            t.setSponsor("AIIA Synthetic Research Council");
            t.setStartDate(startDate);
            t.setSnapshotDate(parseDate(row.get("snapshot_date")));
            t.setPlannedParticipants(parseInt(row.get("planned_participants"), 0));
            t.setEnrolledParticipants(parseInt(row.get("enrolled_participants"), 0));
            t.setRecruitmentRate(parseDecimal(row.get("recruitment_rate"), BigDecimal.ZERO, 4));
            t.setNumberOfSites(parseInt(row.get("number_of_sites"), 0));
            t.setMeanSiteActivationDelay(parseDecimal(row.get("mean_site_activation_delay"), BigDecimal.ZERO, 2));
            t.setProtocolDeviations(parseInt(row.get("protocol_deviations"), 0));
            t.setTotalVisits(parseInt(row.get("total_visits"), 0));
            t.setCompletedVisits(parseInt(row.get("completed_visits"), 0));
            t.setOverdueVisits(parseInt(row.get("overdue_visits"), 0));
            t.setVisitCompletionRate(parseDecimal(row.get("visit_completion_rate"), BigDecimal.ZERO, 4));
            t.setStatus(parseInt(row.get("trial_delay"), 0) == 1 ? TrialStatus.ACTIVE : TrialStatus.RECRUITING);
            t.setSynthetic(true);
            t.setDeleted(false);
            batch.add(t);
            map.put(code, t);
        }
        trialRepository.saveAll(batch);
        return map;
    }

    private void seedTrialSites(
            Path csvPath,
            Map<String, ClinicalTrial> trialsByCode,
            Map<String, ResearchSite> sitesByCode
    ) throws IOException {
        Set<String> seenPairs = new HashSet<>();
        List<TrialSite> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            ResearchSite site = sitesByCode.get(cleanStr(row.get("site_id")));
            if (trial == null || site == null) {
                continue;
            }
            String key = trial.getTrialCode() + "::" + site.getSiteCode();
            if (!seenPairs.add(key)) {
                continue;
            }
            TrialSite ts = new TrialSite();
            ts.setTrial(trial);
            ts.setSite(site);
            ts.setPlannedParticipants(parseInt(row.get("planned_participants"), 0));
            ts.setEnrolledParticipants(parseInt(row.get("enrolled_participants"), 0));
            ts.setSiteQuality(parseDecimal(row.get("site_quality"), BigDecimal.valueOf(0.850), 3));
            ts.setActivationDelayDays(parseInt(row.get("activation_delay_days"), 0));
            ts.setProtocolDeviations(parseInt(row.get("protocol_deviations"), 0));
            ts.setSiteStatus(SiteStatus.ACTIVE);
            batch.add(ts);
        }
        trialSiteRepository.saveAll(batch);
    }

    private Map<String, InvestigationalProduct> seedProducts(Path csvPath) throws IOException {
        Map<String, InvestigationalProduct> map = new HashMap<>();
        List<InvestigationalProduct> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("product_id"));
            String name = cleanStr(row.get("product_name"));
            if (code == null || name == null || map.containsKey(code)) {
                continue;
            }
            InvestigationalProduct p = new InvestigationalProduct();
            p.setProductCode(code);
            p.setProductName(name);
            p.setFormulation(cleanStr(row.get("formulation_name")));
            p.setFormulationType(cleanStr(row.get("formulation_type")));
            p.setProductType(defaultStr(row.get("product_category"), "Ayurvedic"));
            p.setProductCategory(defaultStr(row.get("product_category"), "Classical_Ayurvedic"));
            p.setCompositionSummary(cleanStr(row.get("composition_summary")));
            p.setManufacturer(cleanStr(row.get("manufacturer")));
            p.setBatchNumber(cleanStr(row.get("product_batch_number")));
            p.setDescription(cleanStr(row.get("product_description")));
            p.setProductStatus(ProductStatus.ACTIVE);
            p.setSynthetic(true);
            batch.add(p);
            map.put(code, p);
        }
        productRepository.saveAll(batch);
        return map;
    }

    private void seedIngredients(
            Path csvPath,
            Map<String, InvestigationalProduct> productsByCode
    ) throws IOException {
        Set<String> seen = new HashSet<>();
        List<FormulationIngredient> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("ingredient_record_id"));
            String name = cleanStr(row.get("ingredient_name"));
            InvestigationalProduct product = productsByCode.get(cleanStr(row.get("product_id")));
            if (code == null || name == null || product == null || !seen.add(code)) {
                continue;
            }
            FormulationIngredient ing = new FormulationIngredient();
            ing.setIngredientCode(code);
            ing.setProduct(product);
            ing.setIngredientName(name);
            ing.setBotanicalOrChemicalName(cleanStr(row.get("botanical_or_chemical_name")));
            ing.setPartUsed(cleanStr(row.get("part_used")));
            ing.setIngredientQuantity(parseDecimalOrNull(row.get("ingredient_quantity"), 3));
            ing.setQuantityUnit(cleanStr(row.get("quantity_unit")));
            ing.setActiveConstituent(parseBool(row.get("is_active_constituent"), true));
            ing.setSynthetic(true);
            batch.add(ing);
        }
        ingredientRepository.saveAll(batch);
    }

    private Map<String, TreatmentArm> seedTreatmentArms(
            Path csvPath,
            Map<String, ClinicalTrial> trialsByCode,
            Map<String, InvestigationalProduct> productsByCode
    ) throws IOException {
        Map<String, TreatmentArm> map = new HashMap<>();
        List<TreatmentArm> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("treatment_arm_id"));
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            InvestigationalProduct product = productsByCode.get(cleanStr(row.get("investigational_product_id")));
            if (code == null || trial == null || product == null || map.containsKey(code)) {
                continue;
            }
            TreatmentArm arm = new TreatmentArm();
            arm.setArmCode(code);
            arm.setTrial(trial);
            arm.setArmName(defaultStr(row.get("arm_name"), code));
            arm.setInterventionType(defaultStr(row.get("intervention_type"), "Investigational_Product"));
            arm.setProduct(product);
            arm.setPlannedDose(parseDecimalOrNull(row.get("planned_dose"), 2));
            arm.setDoseUnit(cleanStr(row.get("dose_unit")));
            arm.setAdministrationRoute(cleanStr(row.get("administration_route")));
            arm.setFrequency(cleanStr(row.get("frequency")));
            arm.setPlannedDurationDays(parseIntOrNull(row.get("planned_duration_days")));
            arm.setControlOrComparator(parseBool(row.get("control_or_comparator_indicator"), false));
            arm.setSynthetic(true);
            batch.add(arm);
            map.put(code, arm);
        }
        treatmentArmRepository.saveAll(batch);
        return map;
    }

    private Map<String, Participant> seedParticipants(
            Path csvPath,
            Map<String, ClinicalTrial> trialsByCode,
            Map<String, ResearchSite> sitesByCode,
            int limit
    ) throws IOException {
        Map<String, Participant> map = new HashMap<>();
        List<Participant> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            if (batch.size() >= limit) {
                break;
            }
            String code = cleanStr(row.get("participant_id"));
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            ResearchSite site = sitesByCode.get(cleanStr(row.get("site_id")));
            if (code == null || trial == null || site == null || map.containsKey(code)) {
                continue;
            }
            Participant p = new Participant();
            p.setParticipantCode(code);
            p.setTrial(trial);
            p.setSite(site);
            p.setEnrollmentDate(parseDate(row.get("enrollment_date")));
            p.setEnrollmentStatus(mapParticipantStatus(row.get("participant_status")));
            p.setAge(parseInt(row.get("age"), 30));
            p.setMedicalHistoryScore(parseInt(row.get("medical_history_score"), 0));
            p.setCurrentMedicationRisk(parseInt(row.get("current_medication_risk"), 0));
            p.setSynthetic(true);
            batch.add(p);
            map.put(code, p);
        }
        participantRepository.saveAll(batch);
        return map;
    }

    private void seedExposures(
            Path csvPath,
            Map<String, Participant> participantsByCode,
            Map<String, ClinicalTrial> trialsByCode,
            Map<String, TreatmentArm> armsByCode,
            Map<String, InvestigationalProduct> productsByCode
    ) throws IOException {
        Set<String> seen = new HashSet<>();
        List<TreatmentExposure> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("exposure_id"));
            Participant participant = participantsByCode.get(cleanStr(row.get("participant_id")));
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            InvestigationalProduct product = productsByCode.get(cleanStr(row.get("investigational_product_id")));
            LocalDate startDate = parseDate(row.get("treatment_start_date"));
            if (code == null || participant == null || trial == null || product == null || startDate == null || !seen.add(code)) {
                continue;
            }
            TreatmentArm arm = armsByCode.get(cleanStr(row.get("treatment_arm_id")));
            String doseMod = defaultStr(row.get("dose_modification"), "None");
            LocalDate intDate = parseDate(row.get("interruption_date"));

            TreatmentExposure exp = new TreatmentExposure();
            exp.setExposureCode(code);
            exp.setParticipant(participant);
            exp.setTrial(trial);
            exp.setTreatmentArmEntity(arm);
            exp.setTreatmentArm(arm != null ? arm.getArmName() : cleanStr(row.get("treatment_arm_id")));
            exp.setProduct(product);
            exp.setDose(parseDecimalOrNull(row.get("actual_dose"), 2));
            exp.setDoseUnit(cleanStr(row.get("dose_unit")));
            exp.setRoute(cleanStr(row.get("route")));
            exp.setFrequency(cleanStr(row.get("frequency")));
            exp.setStartDate(startDate);
            exp.setEndDate(parseDate(row.get("treatment_end_date")));
            exp.setInterruptionDate(intDate);
            exp.setDoseModification(doseMod);
            exp.setPriorDoseModification(!"None".equalsIgnoreCase(doseMod));
            exp.setPriorTreatmentInterruption(intDate != null);
            exp.setAdherenceStatus(defaultStr(row.get("adherence_status"), "High"));
            exp.setExposureStatus(mapExposureStatus(row.get("exposure_status")));
            exp.setSynthetic(true);
            batch.add(exp);
        }
        exposureRepository.saveAll(batch);
    }

    private void seedConMeds(
            Path csvPath,
            Map<String, Participant> participantsByCode,
            Map<String, ClinicalTrial> trialsByCode
    ) throws IOException {
        if (!Files.exists(csvPath)) {
            return;
        }
        Set<String> seen = new HashSet<>();
        List<ConcomitantMedication> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("medication_id"));
            Participant participant = participantsByCode.get(cleanStr(row.get("participant_id")));
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            if (code == null || participant == null || trial == null || !seen.add(code)) {
                continue;
            }
            ConcomitantMedication cm = new ConcomitantMedication();
            cm.setMedicationCode(code);
            cm.setParticipant(participant);
            cm.setTrial(trial);
            cm.setMedicationName(cleanStr(row.get("medication_name")));
            cm.setFormulation(cleanStr(row.get("formulation")));
            cm.setDose(cleanStr(row.get("dose")));
            cm.setFrequency(cleanStr(row.get("frequency")));
            cm.setRoute(cleanStr(row.get("route")));
            cm.setStartDate(parseDate(row.get("start_date")));
            cm.setEndDate(parseDate(row.get("end_date")));
            cm.setIndication(cleanStr(row.get("indication")));
            cm.setSynthetic(true);
            batch.add(cm);
        }
        conMedRepository.saveAll(batch);
    }

    private int seedVisits(
            Path csvPath,
            Map<String, Participant> participantsByCode,
            Map<String, ClinicalTrial> trialsByCode,
            Map<String, ResearchSite> sitesByCode
    ) throws IOException {
        Set<String> seen = new HashSet<>();
        List<Visit> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("visit_id"));
            Participant participant = participantsByCode.get(cleanStr(row.get("participant_id")));
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            ResearchSite site = sitesByCode.get(cleanStr(row.get("site_id")));
            LocalDate scheduledDate = parseDate(row.get("planned_visit_date"));
            if (code == null || participant == null || trial == null || site == null || scheduledDate == null || !seen.add(code)) {
                continue;
            }
            Visit v = new Visit();
            v.setVisitCode(code);
            v.setParticipant(participant);
            v.setTrial(trial);
            v.setSite(site);
            v.setVisitNumber(parseInt(row.get("visit_number"), 1));
            v.setVisitType("FOLLOW_UP");
            v.setScheduledDate(scheduledDate);
            v.setActualDate(parseDate(row.get("actual_visit_date")));
            v.setVisitStatus(mapVisitStatus(row.get("visit_status")));
            v.setSynthetic(true);
            batch.add(v);
        }
        visitRepository.saveAll(batch);
        return batch.size();
    }

    private Map<String, AdverseEvent> seedAdverseEvents(
            Path csvPath,
            Map<String, Participant> participantsByCode,
            Map<String, ClinicalTrial> trialsByCode,
            Map<String, ResearchSite> sitesByCode
    ) throws IOException {
        Map<String, AdverseEvent> map = new HashMap<>();
        List<AdverseEvent> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("adverse_event_id"));
            Participant participant = participantsByCode.get(cleanStr(row.get("participant_id")));
            ClinicalTrial trial = trialsByCode.get(cleanStr(row.get("trial_id")));
            ResearchSite site = sitesByCode.get(cleanStr(row.get("site_id")));
            LocalDate onsetDate = parseDate(row.get("onset_date"));
            if (code == null || participant == null || trial == null || site == null || onsetDate == null || map.containsKey(code)) {
                continue;
            }
            AdverseEvent ae = new AdverseEvent();
            ae.setEventCode(code);
            ae.setParticipant(participant);
            ae.setTrial(trial);
            ae.setSite(site);
            ae.setEventTerm(defaultStr(row.get("event_term"), "Adverse Event"));
            ae.setEventDescription(defaultStr(row.get("event_description"), "Synthetic clinical event"));
            ae.setEventDate(onsetDate);
            ae.setEndDate(parseDate(row.get("end_date")));
            ae.setSeverity(mapSeverity(row.get("severity")));
            ae.setSeriousness(defaultStr(row.get("seriousness"), "NON_SERIOUS"));
            ae.setSerious(parseBool(row.get("is_serious"), false));
            ae.setExpectedness(defaultStr(row.get("expectedness"), "Expected"));
            ae.setOutcome(defaultStr(row.get("outcome"), "RECOVERING"));
            ae.setActionTaken(defaultStr(row.get("action_taken"), "None"));
            ae.setTreatmentInterruption(parseBool(row.get("treatment_interruption"), false));
            ae.setHospitalizationIndicator(parseBool(row.get("hospitalization_indicator"), false));
            ae.setReportingDate(parseDate(row.get("reporting_date")));
            ae.setReportingDeadline(parseDate(row.get("reporting_deadline")));
            ae.setReportingStatus(defaultStr(row.get("reporting_status"), "Pending Review"));
            ae.setEventStatus(EventStatus.OPEN);
            ae.setSynthetic(true);
            batch.add(ae);
            map.put(code, ae);
        }
        adverseEventRepository.saveAll(batch);
        return map;
    }

    private int seedCausality(
            Path csvPath,
            Map<String, AdverseEvent> eventsByCode,
            Map<String, InvestigationalProduct> productsByCode
    ) throws IOException {
        Set<String> seen = new HashSet<>();
        List<CausalityAssessment> batch = new ArrayList<>();
        for (Map<String, String> row : readCsv(csvPath, Integer.MAX_VALUE)) {
            String code = cleanStr(row.get("assessment_id"));
            AdverseEvent ae = eventsByCode.get(cleanStr(row.get("adverse_event_id")));
            if (code == null || ae == null || !seen.add(code)) {
                continue;
            }
            LocalDate assessmentDate = parseDate(row.get("assessment_date"));
            CausalityAssessment ca = new CausalityAssessment();
            ca.setAssessmentCode(code);
            ca.setAdverseEvent(ae);
            ca.setAssessedByRole(defaultStr(row.get("assessed_by_role"), "Principal_Investigator"));
            ca.setSuspectedProduct(productsByCode.get(cleanStr(row.get("suspected_product_id"))));
            ca.setAssessmentDate(assessmentDate != null ? assessmentDate : LocalDate.of(2026, 7, 1));
            ca.setAssessmentMethod(defaultStr(row.get("assessment_method"), "WHO-UMC"));
            ca.setAssessmentOutcome(defaultStr(row.get("causality_category"), "Unassessable"));
            ca.setAssessmentStatus(defaultStr(row.get("assessment_status"), "Simulated_Draft"));
            ca.setAssessmentNotes(cleanStr(row.get("causality_rationale")));
            ca.setSimulatedCausality(true);
            ca.setSynthetic(true);
            batch.add(ca);
        }
        causalityRepository.saveAll(batch);
        return batch.size();
    }

    private static List<Map<String, String>> readCsv(Path path, int maxRows) throws IOException {
        List<Map<String, String>> rows = new ArrayList<>();
        if (!Files.exists(path)) {
            return rows;
        }
        try (BufferedReader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
            String headerLine = reader.readLine();
            if (headerLine == null) {
                return rows;
            }
            List<String> headers = parseCsvLine(headerLine);
            String line;
            while (rows.size() < maxRows && (line = reader.readLine()) != null) {
                if (line.isBlank()) {
                    continue;
                }
                List<String> values = parseCsvLine(line);
                Map<String, String> row = new HashMap<>();
                for (int i = 0; i < headers.size(); i++) {
                    String val = i < values.size() ? values.get(i) : "";
                    row.put(headers.get(i).trim(), val);
                }
                rows.add(row);
            }
        }
        return rows;
    }

    private static List<String> parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < line.length() && line.charAt(i + 1) == '"') {
                        sb.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    sb.append(c);
                }
            } else {
                if (c == '"') {
                    inQuotes = true;
                } else if (c == ',') {
                    fields.add(sb.toString());
                    sb.setLength(0);
                } else {
                    sb.append(c);
                }
            }
        }
        fields.add(sb.toString());
        return fields;
    }

    private static String cleanStr(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String defaultStr(String value, String fallback) {
        String cleaned = cleanStr(value);
        return cleaned != null ? cleaned : fallback;
    }

    private static LocalDate parseDate(String value) {
        String cleaned = cleanStr(value);
        if (cleaned == null) {
            return null;
        }
        return LocalDate.parse(cleaned.length() > 10 ? cleaned.substring(0, 10) : cleaned);
    }

    private static int parseInt(String value, int fallback) {
        String cleaned = cleanStr(value);
        if (cleaned == null) {
            return fallback;
        }
        return (int) Double.parseDouble(cleaned);
    }

    private static Integer parseIntOrNull(String value) {
        String cleaned = cleanStr(value);
        return cleaned == null ? null : (int) Double.parseDouble(cleaned);
    }

    private static BigDecimal parseDecimal(String value, BigDecimal fallback, int scale) {
        BigDecimal parsed = parseDecimalOrNull(value, scale);
        return parsed != null ? parsed : fallback;
    }

    private static BigDecimal parseDecimalOrNull(String value, int scale) {
        String cleaned = cleanStr(value);
        if (cleaned == null) {
            return null;
        }
        return new BigDecimal(cleaned).setScale(scale, RoundingMode.HALF_UP);
    }

    private static boolean parseBool(String value, boolean fallback) {
        String cleaned = cleanStr(value);
        if (cleaned == null) {
            return fallback;
        }
        return "true".equalsIgnoreCase(cleaned) || "1".equals(cleaned);
    }

    private static EnrollmentStatus mapParticipantStatus(String value) {
        String upper = defaultStr(value, "ENROLLED").toUpperCase(Locale.ROOT);
        try {
            return EnrollmentStatus.valueOf(upper);
        } catch (IllegalArgumentException ex) {
            return EnrollmentStatus.ENROLLED;
        }
    }

    private static VisitStatus mapVisitStatus(String value) {
        String upper = defaultStr(value, "SCHEDULED").toUpperCase(Locale.ROOT);
        try {
            return VisitStatus.valueOf(upper);
        } catch (IllegalArgumentException ex) {
            return VisitStatus.SCHEDULED;
        }
    }

    private static EventSeverity mapSeverity(String value) {
        String upper = defaultStr(value, "MODERATE").toUpperCase(Locale.ROOT);
        try {
            return EventSeverity.valueOf(upper);
        } catch (IllegalArgumentException ex) {
            return EventSeverity.MODERATE;
        }
    }

    private static ExposureStatus mapExposureStatus(String value) {
        String upper = defaultStr(value, "ONGOING").toUpperCase(Locale.ROOT);
        try {
            return ExposureStatus.valueOf(upper);
        } catch (IllegalArgumentException ex) {
            return ExposureStatus.ONGOING;
        }
    }
}
