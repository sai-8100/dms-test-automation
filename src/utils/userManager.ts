import * as fs from "fs";
import * as path from "path";
import lockfile from "proper-lockfile";
import type { TWorkflowAction } from "../workflows/workflowActionTypes.js";

export enum EWorkflowAction {
  CREATION = "Creation",
  REVIEW = "Reviewed",
  APPROVE = "Approve",
  REVERT = "Revert",
  REVISION = "Revision",
  MODIFY = "Modify",
  REASSIGN = "Reassign",
  WITHDRAW = "Withdraw",
  WITHDRAWAL_APPROVE = "Withdrawal Approve",
  WITHDRAWAL_REVERT = "Withdrawal Revert",
  WITHDRAWAL_MODIFY = "Withdrawal Modify",
  VERIFY_NON_ASSIGNED_ACCESS = "Verify Non-Assigned Access",
}

export interface Employee {
  empID: number;
  userName: string;
  loginId: string;
  deptName: string;
  role: EmployeeRole;
  password: string;
}

export interface IReassignmentUsersData {
  newUsername: string;
  action?: string;
  newUsersRole?: string;
  oldUsersRole?: string;
  newUsersDeptName: string;
  oldUsersDeptName: string;
  oldUsername: string;
}

export enum EmployeeRole {
  Author = "Author",
  Reviewer = "Reviewer",
  Approver = "Approver",
  DQAApprover = "DQA Approver",
  Controller = "Controller",
  Reader = "Reader",
  GroupLead = "Group Lead",
  INITIATION_REVIEWER = "Initiation Reviewer",
  INITIATION_APPROVER = "Initiation Approver",
}

export interface IApprovers {
  role: EmployeeRole;
  dept?: string;
  count: number;
  username?: string;
}

export interface IWorkflowStep {
  user: string;
  userName?: string;
  modeOfCreation?: "Upload" | "Manuall";
  role?: EmployeeRole;
  keys?: string[];
  appliesTo?: string;
  department: string;
  action: TWorkflowAction;
  navigation?: "Bell" | "Left" | "Right";
  approvers?: IApprovers[];
  additionalCopies?: string;
  returnCount?: number;
  destruction?: "Yes" | "No";
  daysToDestruct?: number;
}

export type UserAction = "Creation" | "Review" | "Approve" | "Reassign";

export class UserManager {
  private readonly directoryFilePath =
    "C:\\Users\\saikumar.boya\\dms-test-automation\\documents\\employeeDirectory.json";

  private readonly allocationStateFilePath: string;
  private readonly allUsers: Employee[];
  private availableUsers: Employee[];

  private readonly usersByRole: Partial<Record<EmployeeRole, Employee[]>> = {};

  public constructor() {
    this.allocationStateFilePath = path.join(
      path.dirname(this.directoryFilePath),
      ".employeeDirectory.json",
    );

    const data: unknown = JSON.parse(
      fs.readFileSync(this.directoryFilePath, "utf8"),
    );

    this.availableUsers = Array.isArray(data)
      ? (data as Employee[])
      : Object.values(data as Record<string, Employee>);

    this.allUsers = this.availableUsers.map((user) => ({ ...user }));

    if (this.availableUsers.length === 0) {
      throw new Error("No users found in the employee directory.");
    }

    this.rebuildUsersByRole();
  }

  private async withAllocationLock<T>(
    operation: () => T | Promise<T>,
  ): Promise<T> {
    const release = await lockfile.lock(this.directoryFilePath, {
      retries: {
        retries: 20,
        factor: 1.2,
        minTimeout: 100,
        maxTimeout: 1000,
      },
      stale: 10 * 60 * 1000,
    });

    try {
      this.loadAllocationState();

      const result = await operation();

      this.saveAllocationState();

      return result;
    } finally {
      await release();
    }
  }

  private loadAllocationState(): void {
    if (fs.existsSync(this.allocationStateFilePath)) {
      const data: unknown = JSON.parse(
        fs.readFileSync(this.allocationStateFilePath, "utf8"),
      );

      this.availableUsers = Array.isArray(data)
        ? (data as Employee[])
        : Object.values(data as Record<string, Employee>);
    } else {
      this.availableUsers = this.allUsers.map((user) => ({ ...user }));
    }

    this.rebuildUsersByRole();
  }

  private saveAllocationState(): void {
    this.availableUsers = Object.values(this.usersByRole)
      .flatMap((users) => users ?? [])
      .filter(
        (user, index, users) =>
          users.findIndex((candidate) => candidate.empID === user.empID) ===
          index,
      );

    const temporaryFilePath = `${this.allocationStateFilePath}.${process.pid}.${Date.now()}.tmp`;

    fs.writeFileSync(
      temporaryFilePath,
      JSON.stringify(this.availableUsers, null, 2),
      "utf8",
    );

    fs.renameSync(temporaryFilePath, this.allocationStateFilePath);
  }

  private rebuildUsersByRole(): void {
    for (const role of Object.values(EmployeeRole)) {
      delete this.usersByRole[role];
    }

    this.availableUsers = this.availableUsers.filter(
      (user, index, users) =>
        users.findIndex((emp) => emp.empID === user.empID) === index,
    );

    for (const user of this.availableUsers) {
      (this.usersByRole[user.role] ??= []).push(user);
    }
  }

  private getUsersReference(role: EmployeeRole): Employee[] {
    const users = this.usersByRole[role];

    if (!users || users.length === 0) {
      throw new Error(`No users are available for the role: ${role}.`);
    }

    return users;
  }

  private allocateUser(approver: IApprovers): Employee {
    const { role, dept, username } = approver;

    const roleUsers = this.getUsersReference(role);

    const matchingUsers = roleUsers.filter(
      (user) =>
        (!dept || user.deptName === dept) &&
        (!username || user.userName === username),
    );

    if (matchingUsers.length === 0) {
      throw new Error(
        `No user found with role: ${role}${
          dept ? `, department: ${dept}` : ""
        } ${username ? `, username: ${username}` : ""}.`,
      );
    }

    const selectedUser =
      matchingUsers[Math.floor(Math.random() * matchingUsers.length)];

    const selectedUserIndex = roleUsers.findIndex(
      (user) => user.empID === selectedUser.empID,
    );

    if (selectedUserIndex === -1) {
      throw new Error(
        `Selected user ${selectedUser.userName} is not present in the allocation pool.`,
      );
    }

    roleUsers.splice(selectedUserIndex, 1);

    return { ...selectedUser };
  }

  private allocateParticularUser(
    role: EmployeeRole,
    department: string | undefined,
    userName: string,
  ): Employee {
    const roleUsers = this.getUsersReference(role);

    const selectedUserIndex = roleUsers.findIndex(
      (user) =>
        user.userName === userName &&
        (!department || user.deptName === department),
    );

    if (selectedUserIndex === -1) {
      throw new Error(
        `No user found with role: ${role}, username: ${userName}${
          department ? `, department: ${department}` : ""
        }.`,
      );
    }

    const [selectedUser] = roleUsers.splice(selectedUserIndex, 1);

    return { ...selectedUser };
  }

  private allocateApprovers(approvers: IApprovers[]): Record<string, Employee> {
    const selectedUsers: Record<string, Employee> = {};

    const issues: string[] = [];

    for (const approver of approvers) {
      const requestedCount = Math.max(1, approver.count);

      const availableCount = this.usersByRole[approver.role]?.length ?? 0;

      if (availableCount < requestedCount) {
        issues.push(
          `Requested ${requestedCount} user(s) for role ${approver.role}, but only ${availableCount} user(s) are available.`,
        );
      }
    }

    if (issues.length > 0) {
      throw new Error(`\n-${issues.join("\n-")}`);
    }

    for (const approver of approvers) {
      const requestedCount = Math.max(1, approver.count);

      for (let index = 0; index < requestedCount; index++) {
        const key =
          requestedCount === 1 ? approver.role : `${approver.role}${index + 1}`;

        selectedUsers[key] = this.allocateUser(approver);
      }
    }

    return selectedUsers;
  }

  private returnUsersToPool(
    usersData: Record<string, Employee> | Employee[],
  ): void {
    const normalizedUsers = Array.isArray(usersData)
      ? usersData
      : Object.values(usersData);

    for (const user of normalizedUsers) {
      const roleUsers = (this.usersByRole[user.role] ??= []);

      const userAlreadyAvailable = roleUsers.some(
        (availableUser) => availableUser.empID === user.empID,
      );

      if (!userAlreadyAvailable) {
        roleUsers.push({ ...user });
      }
    }
  }

  public async getUser(
    role: EmployeeRole,
    department?: string,
  ): Promise<Employee> {
    return this.withAllocationLock(() =>
      this.allocateUser({ role, dept: department, count: 1 }),
    );
  }

  public async getParticularUser(
    role: EmployeeRole,
    userName: string,
    department?: string,
  ): Promise<Employee> {
    return this.withAllocationLock(() =>
      this.allocateParticularUser(role, department, userName),
    );
  }

  public async getApprovers(
    approvers: IApprovers[] = [],
  ): Promise<Record<string, Employee>> {
    if (approvers.length === 0)
      throw new Error(
        "No Approvers object received to get usersData from the userManager",
      );
    return await this.withAllocationLock(() =>
      this.allocateApprovers(approvers),
    );
  }

  public async getCreationUsers(data: {
    approvers: IApprovers[];
    existingUsers: Record<string, Employee>;
  }): Promise<Record<string, Employee>> {
    const { approvers, existingUsers } = data;

    return await this.withAllocationLock(() => {
      const selectedUsers: Record<string, Employee> = {};

      Object.assign(selectedUsers, this.allocateApprovers(approvers));

      if (Object.keys(existingUsers).length > 0) {
        this.returnUsersToPool(existingUsers);
      }

      return selectedUsers;
    });
  }

  public async getModificationUsers(data: {
    existingUsers: Record<string, Employee>;
    approvers: IApprovers[];
  }): Promise<Record<string, Employee>> {
    const { existingUsers, approvers } = data;
    return this.withAllocationLock(() => {
      const existingUsersList = Object.values(existingUsers);

      if (existingUsersList.length === 0) {
        const selectedUsers: Record<string, Employee> = {};

        Object.assign(selectedUsers, this.allocateApprovers(approvers));

        return selectedUsers;
      }

      const approversData = this.allocateApprovers(approvers);

      for (const approver of approvers) {
        Object.entries(existingUsers).forEach(([key, user]) => {
          if (user.role === approver.role) {
            this.returnUsersToPool([user]);

            delete existingUsers[key];
          }
        });
      }

      Object.assign(existingUsers, approversData);

      return existingUsers;
    });
  }

  public async reassignUsers(
    existingUsers: Record<string, Employee>,
    keys: string[],
  ): Promise<[Record<string, Employee>, IReassignmentUsersData[]]> {
    return this.withAllocationLock(() => {
      if (keys.length === 0) {
        throw new Error(
          "At least one user key is required to perform reassignment.",
        );
      }

      const validKeys = keys.filter((key) =>
        Object.prototype.hasOwnProperty.call(existingUsers, key),
      );

      if (validKeys.length === 0) {
        throw new Error(
          "No valid user keys were found to perform reassignment.",
        );
      }

      const updatedUsers: Record<string, Employee> = Object.fromEntries(
        Object.entries(existingUsers).map(([key, user]) => [key, { ...user }]),
      );

      const reassignmentData: IReassignmentUsersData[] = [];

      for (const key of validKeys) {
        const oldUser = updatedUsers[key];

        const newUser = this.allocateUser({
          role: oldUser.role,
          dept: oldUser.deptName,
          count: 1,
        });

        updatedUsers[key] = newUser;

        reassignmentData.push({
          oldUsername: oldUser.userName,
          newUsername: newUser.userName,
          oldUsersDeptName: oldUser.deptName,
          newUsersDeptName: newUser.deptName,
          oldUsersRole: oldUser.role,
          newUsersRole: newUser.role,
        });
      }

      return [updatedUsers, reassignmentData];
    });
  }

  public async returnUsers(
    usersData: Record<string, Employee> | Employee[],
  ): Promise<void> {
    await this.withAllocationLock(() => {
      this.returnUsersToPool(usersData);
    });
  }

  public static unlinkAllocationState(directoryFilePath: string): void {
    const allocationStateFilePath = path.join(
      path.dirname(directoryFilePath),
      ".employeeDirectory.json",
    );

    if (!fs.existsSync(allocationStateFilePath)) {
      console.log(`No allocation state file found: ${allocationStateFilePath}`);
      return;
    }

    fs.unlinkSync(allocationStateFilePath);

    console.log(
      `Allocation state file removed successfully: ${allocationStateFilePath}`,
    );
  }
}

// ================================== Get a User =====================================
// const userManagerObj = new UserManager();

// const user = await userManagerObj.getUser(EmployeeRole.Author, "Development QA");

// console.log("Random Author:");
// console.dir(user, { depth: null });

// // Get a Particular Users
// const userManager = new UserManager();

// const user = await userManager.getParticularUser(
//   EmployeeRole.Author,
//   "DMS Author",
//   "Development QA",
// );

// console.log("Particular User:");
// console.dir(user, { depth: null });

// ====================== Verify No same user returned ========================

// const userManager = new UserManager();

// const user1 = await userManager.getUser(EmployeeRole.Author, "Development QA");

// const user2 = await userManager.getUser(EmployeeRole.Author, "Development QA");

// console.log(user1.userName);
// console.log(user2.userName);

// console.log("Unique Users:", user1.empID !== user2.empID);

//========================== getApprovers =======================

// const userManager = new UserManager();

// const users = await userManager.getApprovers([
//   { role: "Author" as EmployeeRole, count: 1 },
//   { role: "Approver" as EmployeeRole, count: 2 },
//   { role: "Reviewer" as EmployeeRole, count: 100 },
//   { role: "Initiation Reviewer" as EmployeeRole, count: 2 },
//   { role: "Initiation Approver" as EmployeeRole, count: 2 },
//   { role: "Controller" as EmployeeRole, count: 1 },
// ]);

// console.dir(users, { depth: null });

//===================================== Users ============================

// const userManager = new UserManager();

// const workflowStep: IWorkflowStep = {
//   user: EmployeeRole.Author,
//   department: "Development QA",
//   action: EWorkflowAction.CREATION,
// };

// const users = await userManager.getCreationUsers(workflowStep, [
//   {
//     role: EmployeeRole.Reviewer,
//     count: 2,
//   },
//   {
//     role: EmployeeRole.Approver,
//     count: 1,
//   },
// ]);

// console.dir(users, { depth: null });

// ================================ Modification Users =====================================

// const userManager = new UserManager();

// const workflowStep: IWorkflowStep = {
//   user: EmployeeRole.Author,
//   department: "Development QA",
// };

// const createdUsers = await userManager.getCreationUsers([
//   { role: "Author" as EmployeeRole, count: 1 },
//   { role: "Approver" as EmployeeRole, count: 1 },
//   { role: "Reviewer" as EmployeeRole, count: 1 },
//   { role: "Initiation Reviewer" as EmployeeRole, count: 1 },
//   { role: "Initiation Approver" as EmployeeRole, count: 1 },
//   { role: "Controller" as EmployeeRole, count: 1 },
// ]);

// console.log("Creation Users");
// console.dir(createdUsers, { depth: null });

// const modifiedUsers = await userManager.getModificationUsers({
//   existingUsers: createdUsers,
//   approvers: [{ role: "Approver" as EmployeeRole, count: 2 }],
// });

// console.log("Modification Users");
// console.dir(modifiedUsers, { depth: null });

// UserManager.unlinkAllocationState(
//   "C:\\Users\\saikumar.boya\\dms-test-automation\\documents\\employeeDirectory.json",
// );

// =============================== Reassignment ================================

// const userManager = new UserManager();

// const createdUsers = await userManager.getCreationUsers(
//   {
//     user: EmployeeRole.Author,
//     department: "Development QA",
//     action: EWorkflowAction.CREATION,
//   },
//   [
//     {
//       role: EmployeeRole.Reviewer,
//       count: 1,
//     },
//   ],
// );

// console.log("Before Reassignment");
// console.dir(createdUsers, { depth: null });

// const [updatedUsers, reassignmentData] = await userManager.reassignUsers(
//   createdUsers,
//   ["Reviewer"],
// );

// console.log("After Reassignment");
// console.dir(updatedUsers, { depth: null });

// console.log("Reassignment Details");
// console.dir(reassignmentData, { depth: null });

//========================== Return Users ==============================

// const userManager = new UserManager();

// const user = await userManager.getUser(EmployeeRole.Author);

// console.log("Allocated User:");
// console.log(user.userName);

// await userManager.returnUsers([user]);

// console.log("User Returned Successfully");

// UserManager.unlinkAllocationState(
//   "C:\\Users\\saikumar.boya\\dms-test-automation\\documents\\employeeDirectory.json",
// );
