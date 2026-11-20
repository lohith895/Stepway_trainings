package com.example.backend.model;

import org.springframework.data.core.TypedPropertyPath;

import java.time.Instant;

/**
 * Type-safe MongoDB property paths for {@link Enquiry}, shared by queries, updates and sorts.
 *
 * Spring Data 4 marks {@code PropertyReference.get(T)} as non-null, while our domain getters are
 * unannotated. The method references below are only inspected for their property names (they are never
 * invoked with a null receiver), so the IDE null-analysis "unchecked conversion" warning is suppressed
 * here once instead of at every call site.
 */
@SuppressWarnings("null")
public final class EnquiryFields {

    public static final TypedPropertyPath<Enquiry, Instant> CREATED_AT =
            TypedPropertyPath.path(Enquiry::getCreatedAt);
    public static final TypedPropertyPath<Enquiry, String> NAME =
            TypedPropertyPath.path(Enquiry::getName);
    public static final TypedPropertyPath<Enquiry, String> MOBILE =
            TypedPropertyPath.path(Enquiry::getMobile);
    public static final TypedPropertyPath<Enquiry, String> EMAIL =
            TypedPropertyPath.path(Enquiry::getEmail);
    public static final TypedPropertyPath<Enquiry, String> BATCH =
            TypedPropertyPath.path(Enquiry::getBatch);
    public static final TypedPropertyPath<Enquiry, String> STATUS =
            TypedPropertyPath.path(Enquiry::getStatus);
    public static final TypedPropertyPath<Enquiry, String> STAGE =
            TypedPropertyPath.path(Enquiry::getStage);

    public static final TypedPropertyPath<Enquiry, String> FOLLOWUP_DATE =
            TypedPropertyPath.path(Enquiry::getFollowUp).then(Enquiry.FollowUpInfo::getDate);
    public static final TypedPropertyPath<Enquiry, String> FOLLOWUP_SLOT =
            TypedPropertyPath.path(Enquiry::getFollowUp).then(Enquiry.FollowUpInfo::getSlot);
    public static final TypedPropertyPath<Enquiry, Instant> FOLLOWUP_START_AT =
            TypedPropertyPath.path(Enquiry::getFollowUp).then(Enquiry.FollowUpInfo::getStartAt);
    public static final TypedPropertyPath<Enquiry, Instant> FOLLOWUP_REMINDER_SENT_AT =
            TypedPropertyPath.path(Enquiry::getFollowUp).then(Enquiry.FollowUpInfo::getReminderSentAt);
    public static final TypedPropertyPath<Enquiry, String> FOLLOWUP_REMINDER_STATUS =
            TypedPropertyPath.path(Enquiry::getFollowUp).then(Enquiry.FollowUpInfo::getReminderStatus);
    public static final TypedPropertyPath<Enquiry, String> FOLLOWUP_REMINDER_MESSAGE_ID =
            TypedPropertyPath.path(Enquiry::getFollowUp).then(Enquiry.FollowUpInfo::getReminderMessageId);

    public static final TypedPropertyPath<Enquiry, String> WA_STATUS =
            TypedPropertyPath.path(Enquiry::getWhatsappAlert).then(Enquiry.WhatsappAlertInfo::getStatus);
    public static final TypedPropertyPath<Enquiry, String> WA_MESSAGE_ID =
            TypedPropertyPath.path(Enquiry::getWhatsappAlert).then(Enquiry.WhatsappAlertInfo::getMessageId);
    public static final TypedPropertyPath<Enquiry, Integer> WA_ATTEMPTS =
            TypedPropertyPath.path(Enquiry::getWhatsappAlert).then(Enquiry.WhatsappAlertInfo::getAttempts);
    public static final TypedPropertyPath<Enquiry, Instant> WA_NEXT_RETRY_AT =
            TypedPropertyPath.path(Enquiry::getWhatsappAlert).then(Enquiry.WhatsappAlertInfo::getNextRetryAt);

    private EnquiryFields() {
    }
}
