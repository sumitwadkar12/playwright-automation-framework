import { test } from "../fixtures/pom-fixture";
import { DataProvider } from "./DataProvider/DataProvider";

DataProvider.loginData.forEach((data) => {
    test(`Global setup auto-login for user: ${data.Username}`, async ({ dashboardPage, loginPage }) => {
        await loginPage.gotoOrangeHrm();
        await loginPage.loginOrangeHrm(data.Username, data.Password);
        await dashboardPage.verifyDashboard(
            data.VerifyUrl,
            data.ExpectedText
        );
    });
});
