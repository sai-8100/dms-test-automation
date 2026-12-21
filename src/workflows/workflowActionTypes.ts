import type { EDocumentTypeWorkflowActions } from "./documentTypeworkflow/documentTypeWorkflowEnums.js";
import type { EDocumentWorkflowActions } from "./documentWorkflow/documentWorkflowEnums.js";
import type { EPrintWorkflowActions } from "./printworkflow/printworkflow.js";
import type { ETemplateActions } from "./templateWorkflow/templateWorkflow.js";

export type TWorkflowAction =
  | EDocumentWorkflowActions
  | EDocumentTypeWorkflowActions
  | ETemplateActions
  | EPrintWorkflowActions;
