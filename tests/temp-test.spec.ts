import { test, expect } from "../fixtures/pom-fixture";
import { getLogger } from "../utils/ReportsUtils";
import { DataProvider } from "./DataProvider/DataProvider";

test("Verify Title", async ({ gotoURL, logger, dashboardPage }) => {
    logger.step("Fetching page title");
    const title = await dashboardPage.getPageTitle();
    logger.info(`Page Title: ${title}`, true);
});

DataProvider.assignLeaveData.forEach((data) => {
    test(`Assign Leave to: ${data.EmployeeName}`, async ({ gotoURL, logger, dashboardPage, leavePage }) => {
        logger.step("Navigating to Assign Leave page");
        await dashboardPage.assignLeave();
        logger.step(`Assigning leave to ${data.EmployeeName}`);
        await leavePage.asignLeave(
            data.EmployeeName,
            data.LeaveType,
            data.FromDate,
            data.ToDate,
            data.Comments
        );
        logger.info(`Leave assigned successfully for ${data.EmployeeName}`, true);
    });
});

DataProvider.addEmployeeData.forEach((data) => {
    test(`Add Employee: ${data.FirstName} ${data.LastName}`, async ({ gotoURL, logger, pimPage }) => {
        logger.step("Navigating to PIM page");
        await pimPage.goToPIMpage();
        logger.step("Opening Add Employee section");
        await pimPage.goToAddEmployeeSection();
        logger.step(`Adding employee: ${data.FirstName} ${data.LastName}`, true);
        await pimPage.addEmployeeFunc(
            data.FirstName,
            data.MiddleName,
            data.LastName,
            data.EmployeeId
        );
        logger.info(`Employee added: ${data.FirstName} ${data.LastName}`, true);
    });
});

test.afterAll(async () => {
    const logger = getLogger();
    await logger.destroy();
});
