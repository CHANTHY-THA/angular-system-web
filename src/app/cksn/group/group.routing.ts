import { Routes } from '@angular/router';
import { GroupComponent } from './group.component';
import { GroupFormComponent } from './group-form/group-form.component';
import { DepartmentComponent } from '../department/department.component';
import { GroupBorderComponent } from './group-border/group-border.component';

export const PredataRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'groups',
                component: GroupComponent
            },
            {
                path: 'group-form',
                component: GroupFormComponent
            },
            {
                path: 'group-form/:id',
                component: GroupFormComponent
            }
            ,
            {
                path: 'department',
                component: DepartmentComponent
            },
            {
                path: 'group-border',
                component: GroupBorderComponent
            }
        ]
    }
]