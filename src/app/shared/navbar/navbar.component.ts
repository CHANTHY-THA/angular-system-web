import { Component, OnInit, ElementRef, OnDestroy } from '@angular/core';
import { ROUTES } from '../../sidebar/sidebar.component';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs/Subscription';
import { Location } from '@angular/common';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { NotificationService, Messages } from '../../services/notification/notification.service';
import { UserModel } from 'src/app/model/user.model';
import { SessionManagement } from 'src/app/utilities/session_management';
import { SettingService } from 'src/app/services/setting/setting.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SettingModel } from 'src/app/model/setting.model';
import { GroupService } from 'src/app/services/group/group.service';
import { Permission } from 'src/app/model/permission.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { NotificationModel } from 'src/app/model/notification.model';
import { UserService } from 'src/app/services/user/user.service';
import { AlertService } from 'src/app/shared/alert/alert.service';

const RESIZE_INTERVAL_MS = 180;
const RESIZE_DURATION_MS = 1000;

interface MiscState {
    navbar_menu_visible: number;
    active_collapse: boolean;
    disabled_collapse_init: number;
    sidebar_mini_active: boolean;
    hide_sidebar_active?: boolean;
}

const misc: MiscState = {
    navbar_menu_visible: 0,
    active_collapse: true,
    disabled_collapse_init: 0,
    sidebar_mini_active: true
};

export class DisplaySetting {
    color: string;
    background_color: string;
    background_image: string;
    sidebar_mini: boolean;
    sidebar_image: boolean;
}

declare var $: any;

@Component({
    selector: 'app-navbar-cmp',
    templateUrl: 'navbar.component.html',
    styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit, OnDestroy {
    private listTitles: any[];
    location: Location;
    mobile_menu_visible: number = 0;
    private nativeElement: Node;
    private toggleButton: any;
    private sidebarVisible: boolean;
    private _router: Subscription;
    subscription: Subscription;
    messages: NotificationModel[] = [];
    session: SessionManagement = new SessionManagement();
    permission: Permission;
    user: UserModel;
    userSettings = new SettingModel();
    sidebar_min: boolean = false;
    menuOpen: boolean = false;
    filter = new CriterialFilter();
    userName: string = '';
    url: SafeUrl | string = './assets/img/male-user-profile.png';
    imageLoading: boolean = false;
    maleProfile = './assets/img/male-user-profile.png';
    femaleProfile = './assets/img/female-user-profile.png';

    constructor(
        private readonly notificationService: NotificationService,
        location: Location,
        private readonly element: ElementRef,
        private readonly router: Router,
        private readonly settingService: SettingService,
        public groupService: GroupService,
        private readonly userService: UserService,
        private readonly alertService: AlertService,
        private readonly sanitizer: DomSanitizer,
    ) {
        this.location = location;
        this.nativeElement = element.nativeElement;
        this.sidebarVisible = false;
    }

    minimizeSidebar(): void {
        const body = document.getElementsByTagName('body')[0];
        this.sidebar_min = !this.userSettings.sidebar_mini;

        if (this.sidebar_min) {
            body.classList.add('sidebar-mini');
            this.userSettings.sidebar_mini = true;
        } else {
            body.classList.remove('sidebar-mini');
            this.userSettings.sidebar_mini = false;
        }

        this.simulateResize();
    }

    getSettingByUser(): void {
        const user = this.session.getLoginSession() as UserModel;
        this.settingService.getSettingByUser(user.ID).subscribe(res => {
            if (res.status === StatusCode.success && res.body.length > 0 && res.body[0] !== null) {
                this.userSettings = res.body[0];
            }
        });
    }

    hideSidebar(): void {
        const body = document.getElementsByTagName('body')[0];
        const sidebar = document.getElementsByClassName('sidebar')[0];

        if (misc.hide_sidebar_active === true) {
            setTimeout(() => {
                body.classList.remove('hide-sidebar');
                misc.hide_sidebar_active = false;
            }, 300);
            setTimeout(() => {
                sidebar.classList.remove('animation');
            }, 600);
            sidebar.classList.add('animation');
        } else {
            setTimeout(() => {
                body.classList.add('hide-sidebar');
                misc.hide_sidebar_active = true;
            }, 300);
        }

        this.simulateResize();
    }

    ngOnInit(): void {
        this.listTitles = ROUTES.filter(listTitle => listTitle);
        this.user = this.session.getLoginSession() as UserModel;
        this.onGetDepartmentByID();
        this.getSettingByUser();
        this.loadNotifications();
        this.onGetUserProfile();

        const navbar: HTMLElement = this.element.nativeElement;
        const body = document.getElementsByTagName('body')[0];
        this.toggleButton = navbar.getElementsByClassName('navbar-toggler')[0];

        if (body.classList.contains('sidebar-mini')) {
            misc.sidebar_mini_active = true;
        }
        if (body.classList.contains('hide-sidebar')) {
            misc.hide_sidebar_active = true;
        }

        this._router = this.router.events
            .filter(event => event instanceof NavigationEnd)
            .subscribe(() => {
                this.sidebarClose();
                const $layer = document.getElementsByClassName('close-layer')[0];
                if ($layer) {
                    $layer.remove();
                }
            });

        this.subscription = this.notificationService.getMessage().subscribe(res => {
            this.messages = res;
        });
    }

    onGetDepartmentByID(): void {
        this.groupService.getPermissionByGroupID(this.user.group.ID).subscribe(res => {
            if (res.status === StatusCode.success && res.body.length > 0) {
                this.permission = res.body[0].groupPermission.find(p => p.pageID === Criterial.dashboardID);
            }
        });
    }

    ngOnDestroy(): void {
        if (this.subscription) {
            this.subscription.unsubscribe();
        }
        if (this._router) {
            this._router.unsubscribe();
        }
    }

    onResize(event: Event): boolean {
        return $(window).width() <= 991;
    }

    sidebarOpen(): void {
        const $toggle = document.getElementsByClassName('navbar-toggler')[0];
        const toggleButton = this.toggleButton;
        const body = document.getElementsByTagName('body')[0];

        setTimeout(() => { toggleButton.classList.add('toggled'); }, 500);
        body.classList.add('nav-open');
        setTimeout(() => { $toggle.classList.add('toggled'); }, 430);

        const $layer = document.createElement('div');
        $layer.setAttribute('class', 'close-layer');

        if (body.querySelectorAll('.main-panel').length) {
            document.getElementsByClassName('main-panel')[0].appendChild($layer);
        } else if (body.classList.contains('off-canvas-sidebar')) {
            document.getElementsByClassName('wrapper-full-page')[0].appendChild($layer);
        }

        setTimeout(() => { $layer.classList.add('visible'); }, 100);

        $layer.onclick = () => {
            body.classList.remove('nav-open');
            this.mobile_menu_visible = 0;
            this.sidebarVisible = false;
            $layer.classList.remove('visible');
            setTimeout(() => {
                $layer.remove();
                $toggle.classList.remove('toggled');
            }, 400);
        };

        this.mobile_menu_visible = 1;
        this.sidebarVisible = true;
    }

    sidebarClose(): void {
        const $toggle = document.getElementsByClassName('navbar-toggler')[0];
        const body = document.getElementsByTagName('body')[0];

        if (this.toggleButton) {
            this.toggleButton.classList.remove('toggled');
        }

        this.sidebarVisible = false;
        body.classList.remove('nav-open');

        setTimeout(() => {
            if ($toggle) { $toggle.classList.remove('toggled'); }
        }, 400);

        this.mobile_menu_visible = 0;
    }

    sidebarToggle(): void {
        if (this.sidebarVisible) {
            this.sidebarClose();
        } else {
            this.sidebarOpen();
        }
    }

    getTitle(): string {
        let titlee = this.location.prepareExternalUrl(this.location.path());
        if (titlee.charAt(0) === '#') {
            titlee = titlee.slice(1);
        }
        for (const route of this.listTitles) {
            if (route.type === 'link' && route.path === titlee) {
                return route.title;
            } else if (route.type === 'sub') {
                for (const child of route.children) {
                    if (`${route.path}/${child.path}` === titlee) {
                        return child.title;
                    }
                }
            }
        }
        return 'Dashboard';
    }

    getPath(): string {
        return this.location.prepareExternalUrl(this.location.path());
    }

    oPenNotification(data: NotificationModel): void {
        // reserved for future navigation logic
    }

    loadNotifications(): void {
        this.filter.userID = this.user.ID;
        this.notificationService.getNotifications(this.filter).subscribe(res => {
            if (res.status === StatusCode.success && res.body.length > 0) {
                this.messages = res.body;
            }
        });
    }

    onClickNotification(notification: NotificationModel): void {
        if (!notification.referenceID) return;

        if (notification.module === 'booking') {
            this.router.navigate(['/booking-form', notification.referenceID]);
        } else if (notification.module === 'billing') {
            this.router.navigate(['/billing-form', notification.referenceID]);
        }
    }

    onClearAllNotifications(): void {
        this.messages.forEach(notification => this.deleteNotification(notification.ID));
    }

    onClearNotification(notification: NotificationModel): void {
        this.deleteNotification(notification.ID);
    }

    deleteNotification(ID: number): void {
        this.notificationService.deleteNotification(ID).subscribe(res => {
            if (res.status === StatusCode.success) {
                this.loadNotifications();
            }
        });
    }

    onGetUserProfile(): void {
        this.user = this.session.getLoginSession() as UserModel;
        if (this.user) {
            const first = this.user.firstName ?? '';
            this.userName = this.user.lastName.toUpperCase() + ' '
                + (first ? first[0].toUpperCase() + first.substring(1).toLowerCase() : '');
        }

        this.userService.findUserByID(this.user.ID).subscribe(res => {
            if (res.status === StatusCode.success && res.body.length > 0) {
                const user = res.body[0] as UserModel;
                if (user.userImage) {
                    this.imageLoading = true;
                    this.userService.getUserImage(user.userImage).subscribe(blob => {
                        this.url = this.sanitizer.bypassSecurityTrustUrl(URL.createObjectURL(blob));
                        this.imageLoading = false;
                    }, () => {
                        this.url = user.gender === '1' || user.gender === 'Male' ? this.maleProfile : this.femaleProfile;
                        this.imageLoading = false;
                    });
                } else {
                    this.url = user.gender === '1' || user.gender === 'Male' ? this.maleProfile : this.femaleProfile;
                }
            }
        });
    }

    logout(): void {
        this.alertService.info('You have been logged out successfully.');
        this.router.navigate(['/pages/login']);
        localStorage.clear();
    }

    private simulateResize(): void {
        const interval = setInterval(() => window.dispatchEvent(new Event('resize')), RESIZE_INTERVAL_MS);
        setTimeout(() => clearInterval(interval), RESIZE_DURATION_MS);
    }
}
