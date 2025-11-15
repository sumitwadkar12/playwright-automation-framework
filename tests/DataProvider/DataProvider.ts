import { AssignLeaveDto } from "../../pages/Leave/constants";
import { LeavePage } from "../../pages/Leave/LeavePage";
import { LoginDto } from "../../pages/Login/constants";
import { LoginPage } from "../../pages/Login/LoginPage";
import { AddEmployeeDTO } from "../../pages/PIM/constants";
import { PIMpage } from "../../pages/PIM/PIMpage";
import ExcelUtils from "../../utils/ExcelUtils";

export class DataProvider {
    private static excel = new ExcelUtils();

    private static loadData<T>(pageClass: any): T[] {
        return this.excel.readExcelSheet<T>(
            pageClass.file_path,
            pageClass.sheet_name
        );
    }

    static get loginData() {
        return this.loadData<LoginDto>(LoginPage);
    }

    static get assignLeaveData() {
        return this.loadData<AssignLeaveDto>(LeavePage);
    }

    static get addEmployeeData() {
        return this.loadData<AddEmployeeDTO>(PIMpage);
    }
}


