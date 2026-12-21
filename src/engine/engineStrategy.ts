import { EFeatures, type TFeature } from "../bootstrap/bootstrap.js";
import type { IWorkflowStep } from "../utils/userManager.js";
import type { DocumentTypeWrokflow } from "../workflows/documentTypeworkflow/documentTypeWorkflow.js";
import { EDocumentTypeWorkflowActions } from "../workflows/documentTypeworkflow/documentTypeWorkflowEnums.js";
import type { DocumentWorkflow } from "../workflows/documentWorkflow/documentWorkflow.js";
import { EDocumentWorkflowActions } from "../workflows/documentWorkflow/documentWorkflowEnums.js";
import {
  EPrintWorkflowActions,
  type PrintWorkflow,
} from "../workflows/printworkflow/printworkflow.js";
import {
  ETemplateActions,
  TemplateWorkflow,
} from "../workflows/templateWorkflow/templateWorkflow.js";
import type { TWorkflowAction } from "../workflows/workflowActionTypes.js";
import type { TWorkflowMap } from "../workflows/workflowMaps.js";

export class EngineStrategy {
  getWorkflowObjs(data: {
    feature: TFeature;
    workflowStep: IWorkflowStep;
    workFlow: TWorkflowMap[TFeature];
  }): Record<TWorkflowAction, () => Promise<void>> {
    const featureWorkFlow = {
      [EFeatures.DOCUMENT]: () =>
        this.getDocumentWorkflow({
          workflow: data.workFlow as DocumentWorkflow,
          workflowStep: data.workflowStep,
        }),

      [EFeatures.DOCUMENTTYPE]: () =>
        this.getDocumentTypeWorkflow({
          workflow: data.workFlow as DocumentTypeWrokflow,
          workflowStep: data.workflowStep,
        }),

      [EFeatures.TEMPLATE]: () =>
        this.getTemplateWorkflow(
          data.workFlow as TemplateWorkflow,
          data.workflowStep,
        ),

      [EFeatures.PRINT]: () =>
        this.getPrintWorkflows(
          data.workFlow as PrintWorkflow,
          data.workflowStep,
        ),
    };

    const workflow = featureWorkFlow[data.feature];

    if (!workflow)
      throw new Error(
        `No Workflow exist associated to the feature ${data.feature}`,
      );

    return workflow();
  }

  private getDocumentWorkflow(data: {
    workflow: DocumentWorkflow;
    workflowStep: IWorkflowStep;
  }) {
    const { workflow, workflowStep } = data;
    const workflows: Record<string, () => Promise<void>> = {
      [EDocumentWorkflowActions.REVISE]: () => workflow.revise(workflowStep),
      [EDocumentWorkflowActions.CREATION]: () => workflow.create(workflowStep),
      [EDocumentWorkflowActions.SUBMIT]: () => workflow.create(workflowStep),
      [EDocumentWorkflowActions.APPROVE]: () => workflow.approve(workflowStep),
      [EDocumentWorkflowActions.REJECT]: () => workflow.approve(workflowStep),
      [EDocumentWorkflowActions.REVIEW]: () => workflow.approve(workflowStep),
      [EDocumentWorkflowActions.REVERT]: () => workflow.approve(workflowStep),
      [EDocumentWorkflowActions.UPDATE]: () => workflow.update(workflowStep),
      [EDocumentWorkflowActions.ACTIVATE]: () =>
        workflow.activate(workflowStep),
      [EDocumentWorkflowActions.EFFECTIVE]: () =>
        workflow.effective(workflowStep),
    };

    return workflows;
  }

  private getDocumentTypeWorkflow(data: {
    workflow: DocumentTypeWrokflow;
    workflowStep: IWorkflowStep;
  }) {
    const { workflow, workflowStep } = data;
    const workflows: Record<string, () => Promise<void>> = {
      [EDocumentTypeWorkflowActions.CREATION]: () =>
        workflow.create(workflowStep),
      [EDocumentTypeWorkflowActions.SUBMIT]: () =>
        workflow.create(workflowStep),
      [EDocumentTypeWorkflowActions.APPROVE]: () =>
        workflow.approve(workflowStep),
      [EDocumentTypeWorkflowActions.REJECT]: () =>
        workflow.approve(workflowStep),
      [EDocumentTypeWorkflowActions.REVIEW]: () =>
        workflow.approve(workflowStep),
      [EDocumentTypeWorkflowActions.REVERT]: () =>
        workflow.approve(workflowStep),
      [EDocumentTypeWorkflowActions.UPDATE]: () =>
        workflow.update(workflowStep),
    };

    return workflows;
  }

  getTemplateWorkflow(workFlow: TemplateWorkflow, workflowStep: IWorkflowStep) {
    const workflows: Record<string, () => Promise<void>> = {
      [ETemplateActions.CREATION]: () => workFlow.create(workflowStep),
      [ETemplateActions.APPROVE]: () => workFlow.approve(workflowStep),
      [ETemplateActions.REVIEW]: () => workFlow.approve(workflowStep),
      [ETemplateActions.REVERT]: () => workFlow.approve(workflowStep),
      [ETemplateActions.REVISION]: () => workFlow.create(workflowStep),
      [ETemplateActions.MODIFY]: () => workFlow.create(workflowStep),
    };

    return workflows;
  }

  getPrintWorkflows(workflow: PrintWorkflow, workflowStep: IWorkflowStep) {
    const workflows: Record<string, () => Promise<void>> = {
      [EPrintWorkflowActions.INITIATION]: () => workflow.initiate(workflowStep),
      [EPrintWorkflowActions.REVIEW]: () => workflow.approve(workflowStep),
      [EPrintWorkflowActions.APPROVE]: () => workflow.approve(workflowStep),
      [EPrintWorkflowActions.REVERT]: () => workflow.approve(workflowStep),
      [EPrintWorkflowActions.PRINT]: () => workflow.print(workflowStep),
      [EPrintWorkflowActions.REPRINT]: () => workflow.print(workflowStep),
      [EPrintWorkflowActions.ACCEPT]: () => workflow.accept(workflowStep),
      [EPrintWorkflowActions.RETURN]: () => workflow.return(workflowStep),
      [EPrintWorkflowActions.VERIFICATION_APPROVE]: () =>
        workflow.verifyReturn(workflowStep),
      [EPrintWorkflowActions.VERIFICATION_REVERT]: () =>
        workflow.verifyReturn(workflowStep),
      [EPrintWorkflowActions.DESTROY]: () => workflow.destroy(workflowStep),
      [EPrintWorkflowActions.ADDITIONAL_COPY]: () =>
        workflow.additionalCopyPrint(workflowStep),
      [EPrintWorkflowActions.MODIFY]: () => workflow.modify(workflowStep),
      [EPrintWorkflowActions.VALIDATE_DESTROY_RESTRICTION]: () =>
        workflow.destroy(workflowStep),
    };

    return workflows;
  }
}
