import { DepartmentModel } from './department.model';
import { GroupBorderModel } from './group-border.model';
import { GroupDepartmentModel } from './group-department.model';
import { Permission } from './permission.model';
export class GroupModel {
    ID: number;
    group: string;
    status: null;
    created: Date;
    departmentID: number
    department: DepartmentModel;
    groupPermission: Permission[];
    borderID: number;
    border?: GroupBorderModel;
    groupDepartment: GroupDepartmentModel[] = [];
    modifyBy: string;
    modifyDate: Date;
    isDisabled: boolean = false;
}