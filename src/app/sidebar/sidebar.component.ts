import { Component, OnInit, OnDestroy, AfterViewInit, Injectable } from '@angular/core';
import PerfectScrollbar from 'perfect-scrollbar';
import { SessionManagement } from '../utilities/session_management';
import { UserModel } from '../model/user.model';
import { Permission } from '../model/permission.model';
import { NotificationService, Channel } from '../services/notification/notification.service';
import { Router } from '@angular/router';
import { StatusCode } from '../utilities/StatusCode';
import { SettingService } from '../services/setting/setting.service';
import { SettingModel } from '../model/setting.model';
import { Criterial } from '../services/predata/criterial';
import { GroupService } from '../services/group/group.service';
import { AlertService } from '../shared/alert/alert.service';

declare const $: any;

//Metadata
export interface RouteInfo {
    path: string;
    title: string;
    type: string;
    groupcode: number;
    icontype: string;
    collapse?: string;
    children?: Permission[];
}

export interface ChildrenItems {
    ID: number;
    path: string;
    title: string;
    ab: string;
    type?: string;
}

//Menu Items
export const ROUTES: RouteInfo[] = [
    {
        path: '',
        title: 'Booking',
        type: 'sub',
        icontype: 'content_paste',
        groupcode: 22,
        collapse: 'bookings',
        children: [
            //  {ID:1,path: 'bookings', title: 'Booking Home', ab:'BH'},
            //  {ID:2,path: 'booking-form', title: 'Booking Form', ab:'BR'}
        ]
    },
    {
        path: '',
        title: 'Billing',
        type: 'sub',
        icontype: 'assignment',
        groupcode: 29,
        collapse: 'billings',
        children: []
    },
    {
        path: '',
        title: 'Accounting',
        type: 'sub',
        icontype: 'local_atm',
        groupcode: 30,
        collapse: 'accounting',
        children: []
    },
    {
        path: '',
        title: 'Expense Request',
        type: 'sub',
        icontype: 'poll icon',
        groupcode: 21,
        collapse: 'expense',
        children: [

        ]
    },
    {
        path: '',
        title: 'Payment Voucher',
        type: 'sub',
        icontype: 'request_quote',
        groupcode: 32,
        collapse: 'voucher',
        children: [

        ]
    },
    {
        path: '',
        title: 'Partner Request',
        type: 'sub',
        icontype: 'poll icon',
        groupcode: 28,
        collapse: 'partner',
        children: [

        ]
    },
    {
        path: '',
        title: 'Customer Management',
        type: 'sub',
        groupcode: 23,
        icontype: 'people',
        collapse: 'customer',
        children: [
            // {ID:3,path: 'customer', title: 'Customer', ab:'CU'},
            // {ID:4,path: 'customer-form', title: 'Customer Form', ab:'CF'}
        ]
    },
    {
        path: '',
        title: 'Biz Partner Management',
        type: 'sub',
        groupcode: 24,
        icontype: 'people',
        collapse: 'business',
        children: [
            // {ID:5,path: 'business', title: 'Business', ab:'BH'},
            // {ID:6,path: 'business-form', title: 'Biz business Form', ab:'BR'}
        ]
    },
    {
        path: '',
        title: 'Reporting',
        type: 'sub',
        groupcode: 27,
        icontype: 'description',
        collapse: 'reporting',
        children: [
            // {ID:5,path: 'business', title: 'Business', ab:'BH'},
            // {ID:6,path: 'business-form', title: 'Biz business Form', ab:'BR'}
        ]
    },
    {
        path: '',
        title: 'User Management',
        type: 'sub',
        groupcode: 25,
        icontype: 'person',
        collapse: 'user',
        children: [
            // {ID:8,path: 'users', title: 'Users', ab:'US'},
            // {ID:9,path: 'user-form', title: 'User Form', ab:'UF'},
            // {ID:7,path: 'group', title: 'Group', ab:'GR'},
            // {ID:0,path: 'group-form', title: 'Group Form', ab:'GF'},
        ]
    },
    {
        path: '',
        title: 'Setting',
        type: 'sub',
        icontype: 'settings',
        collapse: 'settings',
        groupcode: 26,
        children: [
            // {ID:10,path: 'predatas', title: 'Predata', ab:'PD'}
        ]
    }
    // ,{
    //     path: '/pages',
    //     title: 'Pages',
    //     type: 'sub',
    //     icontype: 'image',
    //     collapse: 'pages',
    //     children: [
    //         {ID:0,path: 'login', title: 'Login Page', ab:'LP'}
    //     ]
    // }
];

@Injectable({
    providedIn: 'root'
})

@Component({
    selector: 'app-sidebar-cmp',
    templateUrl: 'sidebar.component.html',
    styleUrls: ['./sidebar.component.scss']
})

export class SidebarComponent implements OnInit, OnDestroy, AfterViewInit {
    public menuItems: any[];
    ps: any;
    username: String
    session = new SessionManagement();
    permission: Permission
    user: UserModel
    url = "./assets/img/ic_user.png";
    isClickEdit = true;
    active_color: String = "#e91e63";
    userSettings = new SettingModel();
    iconStyle = {
        color: this.active_color
    }

    constructor(
        private messageBus: NotificationService,
        public router: Router,
        private settingService: SettingService,
        public groupService: GroupService,
        private alertService: AlertService,
    ) { }

    isMobileMenu() {
        if ($(window).width() > 991) {
            return false;
        }
        return true;
    };

    ngOnInit() {
        this.user = this.session.getLoginSession() as UserModel;
        this.onGetDepartmentByID();

        this.settingService.getSettingByUser(this.user.ID).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0 && res.body[0] != null) {
                this.userSettings = res.body[0];
                this.onChangeIconColor(this.userSettings.color);
            }
        })

        if (this.user) {
            this.initSidebarMenu();
        }
        else {
            this.messageBus.getMessage().subscribe(res => {
                try {
                    if (res[0].channel == Channel.login) {
                        this.initSidebarMenu();
                    }
                } catch (error) {
                    console.log(error)
                }

            });
        }
    }

    // get department by id
    onGetDepartmentByID() {
        this.groupService.getPermissionByGroupID(this.user.group.ID).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.permission = res.body[0].groupPermission.filter(res => res.pageID == Criterial.dashboardID)[0];
            }
        })
    }

    // on change color icon
    onChangeIconColor(color: String) {
        color != "rose" ? this.iconStyle.color = "" : this.iconStyle.color = this.active_color;
    }

    ngAfterViewInit(): void {
        //  console.log(this.notificationService.getBookingNotify())
    }

    initSidebarMenu() {
        this.user = this.session.getLoginSession() as UserModel
        // console.log(this.user);
        this.username = this.user ? this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substr(1).toLowerCase() : "";

        ROUTES.forEach(ro => {
            ro.children = this.user.group.groupPermission.filter(p => p.page.code == ro.groupcode)
        })

        this.menuItems = ROUTES.filter(menuItem => menuItem.children.length > 0);

        // console.log(this.menuItems)

        if (window.matchMedia(`(min-width: 960px)`).matches && !this.isMac()) {
            const elemSidebar = <HTMLElement>document.querySelector('.sidebar .sidebar-wrapper');
            this.ps = new PerfectScrollbar(elemSidebar);
        }
    }


    ngOnDestroy(): void {

    }

    updatePS(): void {
        if (window.matchMedia(`(min-width: 960px)`).matches && !this.isMac()) {
            this.ps.update();
        }
    }
    isMac(): boolean {
        let bool = false;
        if (navigator.platform.toUpperCase().indexOf('MAC') >= 0 || navigator.platform.toUpperCase().indexOf('IPAD') >= 0) {
            bool = true;
        }
        return bool;
    }

    // on click logout
    logout() {
        this.alertService.info('You have been logged out successfully.');
        this.router.navigate(['/pages/login']);
        localStorage.clear();
    }

    // onClick_Edit() {
    //     // if (this.isClickEdit) { this.openPredataDialog(); }
    //     let user = this.session.getLoginSession() as UserModel
    //     let isEdit = "1"
    //     let ID:any = user.ID
    //     let body = JSON.stringify({ "ID": btoa(ID), "isEdit": btoa(isEdit) })
    //     let navigationExtra: NavigationExtras = {
    //         queryParams: {
    //             "element": body
    //         }
    //     }

    //     this.router.navigate(["./userprofile"], navigationExtra)
    // }


    // openPredataDialog() {
    //     this.isClickEdit = false;
    //     this.user["url"] = this.url;
    //     const dialogRef = this.dialog.open(ProfileDilogComponent, { data: this.user, height: "400px", width: '500px', })
    //     dialogRef.afterClosed().subscribe(result => {
    //         this.isClickEdit = true;
    //         if (result == 1) {

    //         }
    //     });
    // }
}




// export interface RouteInfo {
//     path: string;
//     title: string;
//     type: string;
//     icontype: string;
//     collapse?: string;
//     children?: ChildrenItems[];
// }

// export interface ChildrenItems {
//     path: string;
//     title: string;
//     ab: string;
//     type?: string;
// }

// export const ROUTES: RouteInfo[] = [{
//     path: '/dashboard',
//     title: 'Dashboard',
//     type: 'link',
//     icontype: 'dashboard'
// },
// {
//     path: '',
//     title: 'Booking',
//     type: 'sub',
//     icontype: 'content_paste',
//     collapse: 'bookings',
//     children: [
//         {path: 'bookings', title: 'Booking Home', ab:'BH'},
//         {path: 'booking-form', title: 'Booking Form', ab:'BR'}
//     ]
// },
// {
//     path: '',
//     title: 'Customer Management',
//     type: 'sub',
//     icontype: 'content_paste',
//     collapse: 'customer',
//     children: [
//         {path: 'customer', title: 'Customer', ab:'CU'},
//         {path: 'customer-form', title: 'Customer Form', ab:'CF'}
//     ]
// },
// {
//     path: '',
//     title: 'Biz Partner Management',
//     type: 'sub',
//     icontype: 'content_paste',
//     collapse: 'business',
//     children: [
//         {path: 'business', title: 'Business', ab:'BH'},
//         {path: 'business-form', title: 'Biz business Form', ab:'BR'}
//     ]
// },
// {
//     path: '',
//     title: 'User Management',
//     type: 'sub',
//     icontype: 'content_paste',
//     collapse: 'user',
//     children: [
//         {path: 'users', title: 'Users', ab:'US'},
//         {path: 'user-form', title: 'User Form', ab:'UF'},
//         {path: 'group', title: 'Group', ab:'GR'},
//         {path: 'group-form', title: 'Group Form', ab:'GF'},
//     ]
// },
// {
//     path: '',
//     title: 'Setting',
//     type: 'sub',
//     icontype: 'settings',
//     collapse: 'settings',
//     children: [
//         {path: 'predatas', title: 'Predata', ab:'PD'}
//     ]
// }
// ,{
//     path: '/components',
//     title: 'Components',
//     type: 'sub',
//     icontype: 'apps',
//     collapse: 'components',
//     children: [
//         {path: 'buttons', title: 'Buttons', ab:'B'},
//         {path: 'grid', title: 'Grid System', ab:'GS'},
//         {path: 'panels', title: 'Panels', ab:'P'},
//         {path: 'sweet-alert', title: 'Sweet Alert', ab:'SA'},
//         {path: 'notifications', title: 'Notifications', ab:'N'},
//         {path: 'icons', title: 'Icons', ab:'I'},
//         {path: 'typography', title: 'Typography', ab:'T'}
//     ]
// },{
//     path: '/forms',
//     title: 'Forms',
//     type: 'sub',
//     icontype: 'content_paste',
//     collapse: 'forms',
//     children: [
//         {path: 'regular', title: 'Regular Forms', ab:'RF'},
//         {path: 'extended', title: 'Extended Forms', ab:'EF'},
//         {path: 'validation', title: 'Validation Forms', ab:'VF'},
//         {path: 'wizard', title: 'Wizard', ab:'W'}
//     ]
// }
// ,{
//     path: '/tables',
//     title: 'Tables',
//     type: 'sub',
//     icontype: 'grid_on',
//     collapse: 'tables',
//     children: [
//         {path: 'regular', title: 'Regular Tables', ab:'RT'},
//         {path: 'extended', title: 'Extended Tables', ab:'ET'},
//         {path: 'datatables.net', title: 'Datatables.net', ab:'DT'}
//     ]
// },{
//     path: '/maps',
//     title: 'Maps',
//     type: 'sub',
//     icontype: 'place',
//     collapse: 'maps',
//     children: [
//         {path: 'google', title: 'Google Maps', ab:'GM'},
//         {path: 'fullscreen', title: 'Full Screen Map', ab:'FSM'},
//         {path: 'vector', title: 'Vector Map', ab:'VM'}
//     ]
// },{
//     path: '/widgets',
//     title: 'Widgets',
//     type: 'link',
//     icontype: 'widgets'

// },{
//     path: '/charts',
//     title: 'Charts',
//     type: 'link',
//     icontype: 'timeline'

// },{
//     path: '/calendar',
//     title: 'Calendar',
//     type: 'link',
//     icontype: 'date_range'
// },{
//     path: '/pages',
//     title: 'Pages',
//     type: 'sub',
//     icontype: 'image',
//     collapse: 'pages',
//     children: [
//         {path: 'pricing', title: 'Pricing', ab:'P'},
//         {path: 'timeline', title: 'Timeline Page', ab:'TP'},
//         {path: 'login', title: 'Login Page', ab:'LP'},
//         {path: 'register', title: 'Register Page', ab:'RP'},
//         {path: 'lock', title: 'Lock Screen Page', ab:'LSP'},
//         {path: 'user', title: 'User Page', ab:'UP'}
//     ]
// }
// ];