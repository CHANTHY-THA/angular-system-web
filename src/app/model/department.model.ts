import { PreData } from "./pre.data"

export class DepartmentModel {
    ID: number;
    departmentTypeID: number;
    name: string;
    status: number = 1;
    created: Date;
    departmentType? : PreData;
    isActive: boolean = true;
}