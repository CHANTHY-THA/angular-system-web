import { DepartmentModel } from './department.model';

export class GroupDepartmentModel {
    ID: number;
    groupID: number;
    departmentID: number
    department?: DepartmentModel;
    created: Date;
    isActive: boolean = true;
}