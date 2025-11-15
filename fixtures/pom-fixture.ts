import { hooks } from "./hooks-fixtures";
import { LoginPage } from "../pages/Login/LoginPage";
import { DashboardPage } from "../pages/DashBoard/DashboardPage";
import { LeavePage } from "../pages/Leave/LeavePage";
import { PIMpage } from "../pages/PIM/PIMpage";

type PomFixtures = {
    loginPage: LoginPage;
    dashboardPage: DashboardPage;
    leavePage: LeavePage;
    pimPage: PIMpage;
};

export const test = hooks.extend<PomFixtures>({
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    dashboardPage: async ({ page }, use) => {
        await use(new DashboardPage(page));
    },
    leavePage: async ({ page }, use) => {
        await use(new LeavePage(page));
    },
    pimPage: async ({ page }, use) => {
        await use(new PIMpage(page));
    },
});

export { expect } from "@playwright/test";