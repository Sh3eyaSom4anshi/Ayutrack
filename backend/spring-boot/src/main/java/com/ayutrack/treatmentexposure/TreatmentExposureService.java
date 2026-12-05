package com.ayutrack.treatmentexposure;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.investigationalproduct.InvestigationalProduct;
import com.ayutrack.investigationalproduct.InvestigationalProductService;
import com.ayutrack.investigationalproduct.TreatmentArm;
import com.ayutrack.investigationalproduct.TreatmentArmRepository;
import com.ayutrack.participant.Participant;
import com.ayutrack.participant.ParticipantService;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
public class TreatmentExposureService {

    private final TreatmentExposureRepository exposureRepository;
    private final ConcomitantMedicationRepository conMedRepository;
    private final ParticipantService participantService;
    private final InvestigationalProductService productService;
    private final TreatmentArmRepository treatmentArmRepository;
    private final AuditLogService auditLogService;

    public TreatmentExposureService(
            TreatmentExposureRepository exposureRepository,
            ConcomitantMedicationRepository conMedRepository,
            ParticipantService participantService,
            InvestigationalProductService productService,
            TreatmentArmRepository treatmentArmRepository,
            AuditLogService auditLogService
    ) {
        this.exposureRepository = exposureRepository;
        this.conMedRepository = conMedRepository;
        this.participantService = participantService;
        this.productService = productService;
        this.treatmentArmRepository = treatmentArmRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public TreatmentExposureDtos.ExposureResponse create(TreatmentExposureDtos.ExposureRequest req) {
        if (exposureRepository.existsByExposureCode(req.exposureCode().trim())) {
            throw new ConflictException("Exposure code already exists: " + req.exposureCode());
        }
        validateDates(req);
        Participant participant = participantService.findEntity(req.participantId());
        InvestigationalProduct product = productService.findEntity(req.productId());
        TreatmentArm arm = resolveArm(req.treatmentArmId(), participant.getTrial().getId());

        TreatmentExposure e = new TreatmentExposure();
        applyFields(e, req, participant, product, arm);
        TreatmentExposure saved = exposureRepository.save(e);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "TREATMENT_EXPOSURE_CREATED", "TreatmentExposure", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantId", participant.getId(), "productId", product.getId()));
        return TreatmentExposureDtos.ExposureResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<TreatmentExposureDtos.ExposureResponse> list(Long trialId, Long participantId, Pageable pageable) {
        Page<TreatmentExposure> page;
        if (participantId != null) {
            page = exposureRepository.findByParticipantId(participantId, pageable);
        } else if (trialId != null) {
            page = exposureRepository.findByTrialId(trialId, pageable);
        } else {
            page = exposureRepository.findAll(pageable);
        }
        return PageResponse.from(page.map(TreatmentExposureDtos.ExposureResponse::from));
    }

    @Transactional(readOnly = true)
    public TreatmentExposureDtos.ExposureResponse get(Long id) {
        return TreatmentExposureDtos.ExposureResponse.from(findEntity(id));
    }

    @Transactional
    public TreatmentExposureDtos.ExposureResponse update(Long id, TreatmentExposureDtos.ExposureRequest req) {
        TreatmentExposure e = findEntity(id);
        validateDates(req);
        if (!e.getExposureCode().equals(req.exposureCode().trim()) && exposureRepository.existsByExposureCode(req.exposureCode().trim())) {
            throw new ConflictException("Exposure code already exists: " + req.exposureCode());
        }
        Participant participant = participantService.findEntity(req.participantId());
        InvestigationalProduct product = productService.findEntity(req.productId());
        TreatmentArm arm = resolveArm(req.treatmentArmId(), participant.getTrial().getId());

        applyFields(e, req, participant, product, arm);
        TreatmentExposure saved = exposureRepository.save(e);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "TREATMENT_EXPOSURE_UPDATED", "TreatmentExposure", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantId", participant.getId()));
        return TreatmentExposureDtos.ExposureResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<TreatmentExposureDtos.ExposureResponse> listForParticipant(Long participantId) {
        participantService.findEntity(participantId);
        return exposureRepository.findByParticipantIdOrderByStartDateDesc(participantId).stream()
                .map(TreatmentExposureDtos.ExposureResponse::from)
                .toList();
    }

    @Transactional
    public TreatmentExposureDtos.ConcomitantMedicationResponse addConcomitantMedication(
            TreatmentExposureDtos.ConcomitantMedicationRequest req
    ) {
        if (conMedRepository.existsByMedicationCode(req.medicationCode().trim())) {
            throw new ConflictException("Medication code already exists: " + req.medicationCode());
        }
        if (req.startDate() != null && req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw new BadRequestException("Concomitant medication endDate cannot be before startDate");
        }
        Participant participant = participantService.findEntity(req.participantId());
        ConcomitantMedication med = new ConcomitantMedication();
        med.setMedicationCode(req.medicationCode().trim());
        med.setParticipant(participant);
        med.setTrial(participant.getTrial());
        med.setMedicationName(req.medicationName());
        med.setFormulation(req.formulation());
        med.setDose(req.dose());
        med.setFrequency(req.frequency());
        med.setRoute(req.route());
        med.setStartDate(req.startDate());
        med.setEndDate(req.endDate());
        med.setIndication(req.indication());
        return TreatmentExposureDtos.ConcomitantMedicationResponse.from(conMedRepository.save(med));
    }

    @Transactional(readOnly = true)
    public List<TreatmentExposureDtos.ConcomitantMedicationResponse> listConcomitantMedications(Long participantId) {
        participantService.findEntity(participantId);
        return conMedRepository.findByParticipantId(participantId).stream()
                .map(TreatmentExposureDtos.ConcomitantMedicationResponse::from)
                .toList();
    }

    public TreatmentExposure findEntity(Long id) {
        return exposureRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment exposure not found with id: " + id));
    }

    private TreatmentArm resolveArm(Long armId, Long trialId) {
        if (armId == null) {
            return null;
        }
        TreatmentArm arm = treatmentArmRepository.findById(armId)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment arm not found with id: " + armId));
        if (!arm.getTrial().getId().equals(trialId)) {
            throw new BadRequestException("Treatment arm " + armId + " does not belong to participant's trial " + trialId);
        }
        return arm;
    }

    private void validateDates(TreatmentExposureDtos.ExposureRequest req) {
        if (req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw new BadRequestException("Treatment exposure endDate cannot be before startDate");
        }
        if (req.interruptionDate() != null && req.interruptionDate().isBefore(req.startDate())) {
            throw new BadRequestException("Treatment interruptionDate cannot be before startDate");
        }
    }

    private void applyFields(
            TreatmentExposure e,
            TreatmentExposureDtos.ExposureRequest req,
            Participant participant,
            InvestigationalProduct product,
            TreatmentArm arm
    ) {
        e.setExposureCode(req.exposureCode().trim());
        e.setParticipant(participant);
        e.setTrial(participant.getTrial());
        e.setProduct(product);
        e.setTreatmentArmEntity(arm);
        e.setTreatmentArm(req.treatmentArm() != null ? req.treatmentArm() : (arm != null ? arm.getArmName() : null));
        e.setDose(req.dose());
        e.setDoseUnit(req.doseUnit());
        e.setRoute(req.route());
        e.setFrequency(req.frequency());
        e.setStartDate(req.startDate());
        e.setEndDate(req.endDate());
        e.setInterruptionDate(req.interruptionDate());
        if (req.durationDays() != null) {
            e.setDurationDays(req.durationDays());
        } else if (req.endDate() != null) {
            e.setDurationDays((int) Math.max(0, ChronoUnit.DAYS.between(req.startDate(), req.endDate())));
        }
        e.setDoseModification(req.doseModification() != null ? req.doseModification() : "None");
        e.setPriorDoseModification(req.priorDoseModification() != null && req.priorDoseModification());
        e.setPriorTreatmentInterruption(req.priorTreatmentInterruption() != null && req.priorTreatmentInterruption());
        e.setAdherenceStatus(req.adherenceStatus() != null ? req.adherenceStatus() : "High");
        e.setExposureStatus(req.exposureStatus() != null ? req.exposureStatus() : ExposureStatus.ONGOING);
        e.setSynthetic(req.synthetic() != null && req.synthetic());
    }
}
