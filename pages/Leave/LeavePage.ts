import { Locator, Page } from "@playwright/test";
import { FileInfo, Locators } from "./constants";

export class LeavePage {

    public static file_path = FileInfo.LEAVE_DATA_PATH;
    public static sheet_name = FileInfo.SHEET_NAME;

    private readonly page: Page;
    private readonly employeeName: Locator;
    private readonly employeeOption: Locator;
    private readonly leaveDropdownBtn: Locator;
    private readonly leaveDropdownPanel: Locator;
    private readonly fromDate: Locator;
    private readonly toDate: Locator;
    private readonly comments: Locator;
    private readonly assignBtn: Locator;

    constructor(page: Page) {
        this.page = page;
        this.employeeName = this.page.locator(Locators.EMPLOYEENAME_INPUT);
        this.employeeOption = this.page.locator(Locators.EMPLOYEE_FIRSTOPTION);
        this.leaveDropdownBtn = this.page.locator(Locators.LEAVE_DROPDOWN_BUTTON);
        this.leaveDropdownPanel = this.page.locator(Locators.LEAVE_TYPES);
        this.fromDate = this.page.locator(Locators.FROM_DATE);
        this.toDate = this.page.locator(Locators.TO_DATE);
        this.comments = this.page.locator(Locators.COMMENTS_AREA);
        this.assignBtn = this.page.locator(Locators.ASSIGN_BUTTON);
    }

    async asignLeave(empName: string, leaveType: string, fromDate: string, toDate: string, comments: string) {
        await this.employeeName.fill(empName);
        await this.employeeOption.first().click();
        await this.leaveDropdownBtn.click();
        const list = await this.leaveDropdownPanel.all();
        for (const loc of list) {
            const text = await loc.innerText();
            if (text.trim() === leaveType.trim()) {
                await loc.click();
                break;
            }
        }
        await this.fromDate.fill(fromDate);
        await this.toDate.fill(toDate);
        await this.comments.fill(comments);
        await this.assignBtn.click();
    }



}