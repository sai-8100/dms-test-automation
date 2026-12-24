import { test } from "@playwright/test";
import fs from "fs";
import { SharedActions } from "../src/pages/sharedPages/sharedActionsPage.js";
import { SharedPage } from "../src/pages/sharedPages/sharedPages.js";
import { resolveProjectPath } from "../src/testData/testDataFilePaths/projectPaths.js";
import type { Employee, EmployeeRole } from "../src/utils/userManager.js";

test("filter users", async ({ page }) => {
  const akumsUsers: Employee[] = [];
  const nonAkumsUsers: Employee[] = [];
  try {
    const sharedPage = new SharedPage(page);
    const filePath = resolveProjectPath("documents/employeeDirectory.json");
    if (!fs.existsSync(filePath))
      throw new Error(`No path exists: path: ${filePath}`);
    const usersData = JSON.parse(
      fs.readFileSync(filePath, "utf-8"),
    ) as Employee[];
    await SharedActions.maximizeBrowser(page);
    await SharedActions.navigateTo(page);

    const userData: Employee[] = [
      {
        role: "Gadmin" as EmployeeRole,
        deptName: "Quality Control",
        userName: "GAdmin four",
        empID: 35,
        loginId: "gadmin4",
        password: "Aizen@123",
      },
    ];
    let count = 0;
    for (const user of usersData) {
      console.log("=================================================");
      console.log("count: ", count++);
      console.log("Login Id: ", user.loginId, "Password: ", user.password);
      console.log("=================================================");

      // const reqWait = page.waitForRequest((req) => req.url().includes(""));

      const session = await sharedPage.loginPage.login(user);

      if (typeof session === "string") {
        if (
          session ===
          `No BU and module was assigned to the user ${user.userName}`
        ) {
          await sharedPage.logoutPage.logout();
        }
        nonAkumsUsers.push({ ...user });
        continue;
      }

      if (await page.getByRole("banner").getByText("Akums").isVisible()) {
        if (akumsUsers.some((emp) => emp.empID !== user.empID)) {
          akumsUsers.push({ ...user });
        }
      }

      await sharedPage.logoutPage.logout();
    }

    if (akumsUsers.length > 0) {
      fs.writeFileSync(
        resolveProjectPath("documents/employeeDirectory3.json"),
        JSON.stringify(akumsUsers, null, 2),
        "utf-8",
      );
    }
  } catch (err) {
    console.log(nonAkumsUsers);
    throw err;
  }
});
