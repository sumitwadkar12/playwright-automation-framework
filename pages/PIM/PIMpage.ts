import { Locator, Page } from "@playwright/test";
import { FileInfo, Locators } from "./constants";

export class PIMpage {

    public static file_path = FileInfo.LOGIN_DATA_PATH;
    public static sheet_name = FileInfo.SHEET_NAME;

    private readonly page: Page;
    private readonly pimTab: Locator;
    private readonly addEmployee: Locator;
    private readonly firstName: Locator;
    private readonly middleName: Locator;
    private readonly lastName: Locator;
    private readonly employeeId: Locator;
    private readonly saveBtn: Locator;

    constructor(page: Page) {
        this.page = page;
        this.pimTab = this.page.locator(Locators.PIM_TAB);
        this.addEmployee = this.page.locator(Locators.ADDEMPLOYEE_SECTION);
        this.firstName = this.page.locator(Locators.FIRSTNAME_INPUT);
        this.middleName = this.page.locator(Locators.MIDDLENAME_INPUT);
        this.lastName = this.page.locator(Locators.LASTNAME_INPUT);
        this.employeeId = this.page.locator(Locators.EMPLOYEE_ID);
        this.saveBtn = this.page.locator(Locators.SAVE_BTN);
    }

    async goToPIMpage() {
        await this.pimTab.click();
    }

    async goToAddEmployeeSection() {
        await this.addEmployee.click();
    }

    async addEmployeeFunc(firstName: string, middleName: string, lastName: string, employeeId: string) {
        await this.firstName.fill(firstName);
        await this.middleName.fill(middleName);
        await this.lastName.fill(lastName);
        await this.employeeId.fill(employeeId);
        await this.saveBtn.click();
    }
}