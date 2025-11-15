import { Locator, Page } from "@playwright/test";
import { Locators } from "./constants";
import { expect } from "@playwright/test";

export class DashboardPage {

    private readonly page: Page;
    private readonly logoutDropdownBtn: Locator;
    private readonly logoutButton: Locator;
    private readonly dashboardVerification: Locator;
    private readonly assignLeaveButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.logoutDropdownBtn = page.locator(Locators.LOGOUT_DROPDOWN_BUTTON);
        this.logoutButton = page.locator(Locators.LOGOUT_BUTTON);
        this.dashboardVerification = page.locator(Locators.DASHBOARD_VERIFICATION);
        this.assignLeaveButton = page.locator(Locators.ASSIGN_LEAVE);
    }

    async logoutOrangeHrm() {
        await this.logoutDropdownBtn.click();
        await this.logoutButton.click();
    }

    async verifyDashboard(verifyUrl: string, verifyText: string) {
        await this.page.waitForURL(verifyUrl);
        await expect.soft(this.dashboardVerification).toHaveText(verifyText);
        await this.page.context().storageState({
            path: './playwright/.auth/auth.json'
        })
    }

    async getPageTitle() {
        return await this.page.title();
    }

    async assignLeave() {
        await this.assignLeaveButton.click();
    }
}