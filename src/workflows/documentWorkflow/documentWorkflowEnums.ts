export enum EDocumentWorkflowActions {
  CREATION = "Creation",
  SUBMIT = "Submit",
  APPROVE = "Approve",
  REVIEW = "Review",
  REJECT = "Reject",
  REVERT = "Revert",
  UPDATE = "Update",
  ACTIVATE = "Active",
  EFFECTIVE = "Effective",
  REVISE = "Revise",
}

export enum EDocumentWorkflowStates {
  DRAFT = "in Draft",
  AT_INITIATION_REVIEWER = "At Initiation Reviewer",
  AT_INITIATION_APPROVER = "At Initiation Approver",
  AT_AUTHOR = "At Author",
  AT_REVIEWER = "At Reviewer",
  AT_APPROVER = "At Approver",
  REVERTED = "Reverted",
  AT_CONTROLLER = "At Controller",
  REJECT = "Rejected",
  SENT_FOR_ACTIVE = "sent for active",
  SENT_FOR_EFFECTIVE = "Sent for Effective",
  EFFECTIVE = "Effective",
}
