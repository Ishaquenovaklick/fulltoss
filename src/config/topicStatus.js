/**
 * @author: Saikat Roy
 * @date: 2026-02-16
 * @description: Configuration file for topic status constants used across the application
 */

/* === TOPIC STATUS === */
const TOPIC_CANCELLED = "-1";
const TOPIC_DRAFT = "0";
const TOPIC_QUIZ_SENT = "1";
const TOPIC_QUIZ_DISAPPROVED = "2";
const TOPIC_QUIZ_APPROVED = "3";
const TOPIC_PAYMENT_SENT = "4";
const TOPIC_PAYMENT_DISAPPROVED = "5";
const TOPIC_PAYMENT_APPROVED = "6";
const TOPIC_SCHEDULED = "7";
const TOPIC_COMPLETED = "8";
const TOPIC_PRIZE_CLAIMED = "9";
const TOPIC_PRIZE_SUBMITTED = "10";
const TOPIC_QUIZ_CLOSED = "11";
const TOPIC_CLAIM_SUBMITTED = "12";
/* === TOPIC STATUS === */

const statusMap = {
  [TOPIC_DRAFT]: "Draft",
  [TOPIC_QUIZ_SENT]: "Quiz Sent",
  [TOPIC_PAYMENT_SENT]: "Payment Sent",
  [TOPIC_SCHEDULED]: "Quiz Scheduled",
  [TOPIC_COMPLETED]: "Quiz Completed",
  [TOPIC_PRIZE_CLAIMED]: "Prize Claimed",
  [TOPIC_PRIZE_SUBMITTED]: "Prize Submitted",
  [TOPIC_QUIZ_CLOSED]: "Quiz Closed",
  [TOPIC_CLAIM_SUBMITTED]: "Claim Submitted",
  [TOPIC_QUIZ_DISAPPROVED]: "Quiz Disapproved",
  [TOPIC_QUIZ_APPROVED]: "Quiz Approved - Payment Pending",
  [TOPIC_PAYMENT_DISAPPROVED]: "Payment Disapproved",
  [TOPIC_PAYMENT_APPROVED]: "Payment Approved",
  [TOPIC_CANCELLED]: "Cancelled",
};

const getTopicStatus = (status) => {
  return statusMap[status] || "Unknown Status";
};

module.exports = {
  TOPIC_CANCELLED,
  TOPIC_DRAFT,
  TOPIC_QUIZ_SENT,
  TOPIC_QUIZ_DISAPPROVED,
  TOPIC_QUIZ_APPROVED,
  TOPIC_PAYMENT_SENT,
  TOPIC_PAYMENT_DISAPPROVED,
  TOPIC_PAYMENT_APPROVED,
  TOPIC_SCHEDULED,
  TOPIC_COMPLETED,
  TOPIC_PRIZE_CLAIMED,
  TOPIC_PRIZE_SUBMITTED,
  TOPIC_QUIZ_CLOSED,
  TOPIC_CLAIM_SUBMITTED,
  getTopicStatus,
};
