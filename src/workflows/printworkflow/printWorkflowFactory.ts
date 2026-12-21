import type { IWorkflowStep } from "../../utils/userManager.js";
import {
  EPrintListStates,
  EPrintWorkflowActions,
  type IAdditionalCopyPrintRequestDetails,
  type IPrintConfig,
  type IPrintMetaData,
  type IReturnAndDestruction,
} from "./printworkflow.js";

export interface IReturnAndDestructionListData {
  returnNumber: string;
  copies: string;
  status: string;
  destructionBy: string;
  destructionDate: string;
}

export class PrintWorkflowFactory {
  private readonly config: IPrintConfig;
  constructor(config: IPrintConfig) {
    this.config = config;
  }

  getAdditionalCopyPrintRequestData(
    workflowStep?: IWorkflowStep,
    numberOfCustomPages?: number,
  ) {
    if (!workflowStep) return;

    const metaData = this.config.metaData;

    if (
      metaData.additionalCopyRequestDetails &&
      metaData.additionalCopyRequestDetails.length > 0
    ) {
      metaData.additionalCopyRequestDetails =
        metaData.additionalCopyRequestDetails.filter(
          (request) =>
            request.requestStatus === "Pending" ||
            request.requestStatus === "Completed",
        );
    }

    const pickRandom = <T>(value: readonly T[]) =>
      value[Math.floor(Math.random() * value.length)];

    const pageNumbersArray = metaData.pageNumbers
      .split(",")
      .map((page) => page.trim());

    const randomPageNumbers: string[] = [];

    for (let i = 0; i < (numberOfCustomPages || 1); i++) {
      const randomPage = pickRandom(pageNumbersArray);
      randomPageNumbers.push(randomPage);
    }

    const randomPageNumbersStr = Array.from(new Set(randomPageNumbers)).join(
      ", ",
    );

    metaData.additionalCopyRequestDetails ??= [];

    const additionalCopyRequestDetails: IAdditionalCopyPrintRequestDetails = {
      copyNumber: pickRandom(
        Array.isArray(metaData.copyNumbers)
          ? metaData.copyNumbers
          : [metaData.copyNumbers],
      ),
      numberOfCopies: workflowStep.additionalCopies || "1",
      selectionType: pickRandom(["All Pages", "Custom Pages", "Range"]),

      customPages: randomPageNumbersStr,
      requestStatus: "Initiated",
    };

    if (workflowStep.appliesTo === EPrintWorkflowActions.MODIFY) {
      metaData.additionalCopyRequestDetails[0] = additionalCopyRequestDetails;
    } else {
      metaData.additionalCopyRequestDetails.unshift(
        additionalCopyRequestDetails,
      );
    }
  }

  private pickMultipleRandomElements = <T>(value: readonly T[]): T[] => {
    // 1. Validate input
    if (!Array.isArray(value)) {
      throw new TypeError("Expected an array as input.");
    }

    // 2. Handle empty array
    if (value.length === 0) {
      throw new Error("Empty array received as input");
    }

    const randomCount = Math.min(
      Math.floor(Math.random() * value.length) + 1,
      value.length,
    );

    const shuffled = [...value];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const randomIndex = Math.floor(Math.random() * (i + 1));

      [shuffled[i], shuffled[randomIndex]] = [
        shuffled[randomIndex],
        shuffled[i],
      ];
    }

    return shuffled.slice(0, randomCount);
  };

  initiatePrintData(workflowStep?: IWorkflowStep) {
    const metaData = this.config.metaData;

    const pickRandom = <T>(value: readonly T[]) =>
      value[Math.floor(Math.random() * value.length)];

    if (workflowStep?.action === EPrintWorkflowActions.RETURN) {
      const availableCopies: string[] = Array.isArray(metaData.copyNumbers)
        ? [...metaData.copyNumbers]
        : metaData.copyNumbers
            .split(",")
            .map((copy) => copy.trim())
            .filter(Boolean);

      if (!metaData.returnCount) {
        const initialReturnCount = Number(workflowStep.returnCount);

        if (
          !workflowStep.returnCount ||
          !Number.isInteger(initialReturnCount) ||
          initialReturnCount < 1
        ) {
          throw new Error(
            "Return count is required during the initial RETURN action and must be a positive integer.",
          );
        }

        if (metaData.returnAndDestructionDetails?.length) {
          throw new Error(
            "Return history exists, but the initial return count is missing from metadata.",
          );
        }

        metaData.returnCount = initialReturnCount;
      }

      const totalReturnCount = Number(metaData.returnCount);

      if (!Number.isInteger(totalReturnCount) || totalReturnCount < 1) {
        throw new Error(
          "The return count stored in metadata must be a positive integer.",
        );
      }

      const completedReturnCount =
        metaData.returnAndDestructionDetails?.length ?? 0;

      const remainingReturnCount = totalReturnCount - completedReturnCount;

      if (remainingReturnCount <= 0) {
        throw new Error(
          [
            "RETURN cycle limit exceeded.",
            `Configured return cycles: ${totalReturnCount}.`,
            `Completed return cycles: ${completedReturnCount}.`,
            "No remaining RETURN cycles are available.",
          ].join("\n"),
        );
      }

      if (availableCopies.length < remainingReturnCount) {
        throw new Error(
          [
            "Invalid RETURN workflow configuration.",
            `Configured return cycles: ${totalReturnCount}.`,
            `Completed return cycles: ${completedReturnCount}.`,
            `Remaining return cycles: ${remainingReturnCount}.`,
            `Available copies: ${availableCopies.length}.`,
            "Each RETURN cycle requires at least one copy.",
            "Please increase the available copies or reduce the configured return count.",
          ].join("\n"),
        );
      }

      const returnMaxIndex = Math.ceil(
        availableCopies.length / remainingReturnCount,
      );

      const returningCopies = availableCopies.slice(0, returnMaxIndex);

      // 7. Create the return record
      const returnObject: IReturnAndDestruction = {
        usageType: pickRandom([
          "Used",
          "UnUsed",
          "Missed",
          "Print Not Recieved",
          "Damaged",
          "Others",
        ]),

        returnedCopies: returningCopies,

        returnNumber: "",
        returnStatus: "" as EPrintListStates,
        destructionBy: "N/A",
        destructionDate: "N/A",
        storageLocation: `Storage Location: ${new Date().toISOString()}`,
        drKey: `DR${completedReturnCount + 1}`,
        isDocReturned: false,
      };

      // 8. Update available copies
      metaData.copyNumbers = availableCopies.filter(
        (copyNum) => !returningCopies.includes(copyNum),
      );

      // 9. Update return history
      (metaData.returnAndDestructionDetails ??= []).unshift(returnObject);

      return;
    }

    metaData.documentStatus ??= pickRandom(["Effective", "Active"]);
    metaData.copyType ??= pickRandom([
      "Uncontrolled Copy",
      "Controlled Copy",
      "Issued Copy",
      "Master Copy",
      "Reference Copy",
      "Display Copy",
      "Training Copy",
      "Regulatory Copy",
    ]);

    metaData.watermark ??= pickRandom(["No", "Yes"]);

    metaData.referrals ??= pickRandom(["Yes", "No"]);

    metaData.requestType ??= pickRandom(["Download", "Print"]);

    metaData.purpose ??= `Initiating a new print request.`;
  }

  getFormattedDate(date: Date) {
    const formattedDate = Intl.DateTimeFormat();
  }

  getPrintRequestListValidationData(): Partial<IPrintMetaData> {
    return {
      requestNumber: this.config.metaData.requestNumber,
      requestType: this.config.metaData.requestType,
      printRequestListStatus: this.config.metaData.printRequestListStatus,
      createdBy: this.config.metaData.createdBy,
      createdOn: this.config.metaData.createdOn,
    };
  }

  getPrintedDocumentsListValidationData(): Partial<IPrintMetaData> {
    return {
      requestNumber: this.config.metaData.requestNumber,
      documentName: this.config.metaData.documentName,
      documentStatus: this.config.metaData.documentStatus,
      copyType: this.config.metaData.copyType.split(" ").join(""),
      pageNumbers: this.config.metaData.pageNumbers,
      copies: this.config.metaData.copies,
      copyNumbers: Array.isArray(this.config.metaData.copyNumbers)
        ? this.config.metaData.copyNumbers.join(", ")
        : this.config.metaData.copyNumbers,
      requestType: this.config.metaData.requestType,
      printedDocumentsListStatus:
        this.config.metaData.printedDocumentsListStatus,
      returnDate: this.config.metaData.returnDate,
    };
  }

  getReturAndDestructionData(drKey: string): IReturnAndDestructionListData {
    if (!drKey)
      throw new Error("No Dr key received to get the returned document Data");

    const returnAndDestructionDetails =
      this.config.metaData.returnAndDestructionDetails.filter(
        (item) => item.drKey === drKey,
      )[0];
    return {
      returnNumber: returnAndDestructionDetails.returnNumber,
      copies: `${returnAndDestructionDetails.usageType} - ${returnAndDestructionDetails.returnedCopies.join(",")}`,
      status: returnAndDestructionDetails.returnStatus,
      destructionBy: returnAndDestructionDetails.destructionBy,
      destructionDate: returnAndDestructionDetails.destructionDate,
    };
  }

  getAdditionalCopyListValidationData(): Partial<IAdditionalCopyPrintRequestDetails> {
    return {
      requestNumber: this.config.metaData.requestNumber,
      copyNumber:
        this.config.metaData.additionalCopyRequestDetails![0].copyNumber,
      pageNumbers:
        this.config.metaData.additionalCopyRequestDetails![0].customPages,
      numberOfCopies:
        this.config.metaData.additionalCopyRequestDetails![0].numberOfCopies,
      status: this.config.metaData.additionalCopyRequestDetails![0].status,
    };
  }
}
