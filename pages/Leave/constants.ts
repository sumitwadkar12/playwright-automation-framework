import path from "path";

export const FileInfo = {
    LEAVE_DATA_PATH: path.resolve(__dirname, "../Leave/Data/test_data.xlsx"),
    SHEET_NAME: "data",
};

export const Locators = {
    EMPLOYEENAME_INPUT: "//label[text()='Employee Name']/../following-sibling::*//input",
    EMPLOYEE_FIRSTOPTION: "//div[@class='oxd-autocomplete-option']",
    LEAVE_DROPDOWN_BUTTON: "//div[contains(@class,'oxd-select-text') and text()='-- Select --']",
    LEAVE_TYPES: "//div[@class='oxd-select-option']",
    FROM_DATE: "//label[text()='From Date']/../following-sibling::*//input",
    TO_DATE: "//label[text()='To Date']/../following-sibling::*//input",
    COMMENTS_AREA: "//div[@class='oxd-form-row']/following-sibling::*//textarea",
    ASSIGN_BUTTON: "//button[@type='submit']"
};

export interface AssignLeaveDto {
    EmployeeName: string;
    LeaveType: string;
    FromDate: string;
    ToDate: string;
    Comments: string;
}
