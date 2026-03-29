import { PreData } from "./pre.data";
import { PageModel } from "./page.model";

export class Permission {
    ID: number;
    pageID: number;
    isView: boolean = false;
    isDepartment: boolean = false;
    isViewAll: boolean = false;
    isAdd: boolean = false;
    isDelete: boolean = false;
    isUpdate: boolean = false;
    isDraft: boolean = false;
    isSubmit: boolean = false;
    isVerify: boolean = false;
    isApprove: boolean = false;
    isComplete: boolean = false;
    status: number;
    created: Date;
    page: PageModel
}