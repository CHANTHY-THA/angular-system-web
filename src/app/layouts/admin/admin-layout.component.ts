import { Component, OnInit, OnDestroy, ViewChild, HostListener, AfterViewInit, Injectable } from '@angular/core';
import { Router, NavigationEnd, NavigationStart } from '@angular/router';
import { NavItem, NavItemType } from '../../md/md.module';
import { Subscription } from 'rxjs/Subscription';
import { Location, LocationStrategy, PathLocationStrategy, PopStateEvent } from '@angular/common';
import 'rxjs/add/operator/filter';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import PerfectScrollbar from 'perfect-scrollbar';
import { Criterial } from 'src/app/services/predata/criterial';
import { UserModel } from 'src/app/model/user.model';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SettingService } from 'src/app/services/setting/setting.service';
import { SettingModel } from 'src/app/model/setting.model';

declare const $: any;

@Injectable({
  providedIn: 'root'
})

@Component({
  selector: 'app-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})

export class AdminLayoutComponent implements OnInit, AfterViewInit {
  public navItems: NavItem[];
  private _router: Subscription;
  private lastPoppedUrl: string;
  private yScrollStack: number[] = [];
  url: string;
  location: Location;
  year = new Date()
  version = Criterial.version
  session: SessionManagement = new SessionManagement();
  userSettings = new SettingModel();
  inviableLoading = true;

  @ViewChild('sidebar', { static: false }) sidebar: any;
  @ViewChild(NavbarComponent, { static: false }) navbar: NavbarComponent;

  constructor(
    private router: Router,
    location: Location,
    private settingService: SettingService
  ) {
    this.location = location;
  }
  ngOnInit() {
    const elemMainPanel = <HTMLElement>document.querySelector('.main-panel');
    const elemSidebar = <HTMLElement>document.querySelector('.sidebar .sidebar-wrapper');
    this.onDisplaySettings();

    this.location.subscribe((ev: PopStateEvent) => {
      this.lastPoppedUrl = ev.url;
    });
    this.router.events.subscribe((event: any) => {
      if (event instanceof NavigationStart) {
        if (event.url != this.lastPoppedUrl)
          this.yScrollStack.push(window.scrollY);
      } else if (event instanceof NavigationEnd) {
        if (event.url == this.lastPoppedUrl) {
          this.lastPoppedUrl = undefined;
          window.scrollTo(0, this.yScrollStack.pop());
        }
        else
          window.scrollTo(0, 0);
      }
    });
    this._router = this.router.events.filter(event => event instanceof NavigationEnd).subscribe((event: NavigationEnd) => {
      elemMainPanel.scrollTop = 0;
      elemSidebar.scrollTop = 0;
    });
    const html = document.getElementsByTagName('html')[0];
    if (window.matchMedia(`(min-width: 960px)`).matches && !this.isMac()) {
      let ps = new PerfectScrollbar(elemMainPanel);
      ps = new PerfectScrollbar(elemSidebar);
      html.classList.add('perfect-scrollbar-on');
    }
    else {
      html.classList.add('perfect-scrollbar-off');
    }
    this._router = this.router.events.filter(event => event instanceof NavigationEnd).subscribe((event: NavigationEnd) => {
      this.navbar.sidebarClose();
    });

    this.navItems = [
      { type: NavItemType.NavbarLeft, title: 'Dashboard', iconClass: 'fa fa-dashboard' },

      {
        type: NavItemType.NavbarRight,
        title: '',
        iconClass: 'fa fa-bell-o',
        numNotifications: 5,
        dropdownItems: [
          { title: 'Notification 1' },
          { title: 'Notification 2' },
          { title: 'Notification 3' },
          { title: 'Notification 4' },
          { title: 'Another Notification' }
        ]
      },
      {
        type: NavItemType.NavbarRight,
        title: '',
        iconClass: 'fa fa-list',

        dropdownItems: [
          { iconClass: 'pe-7s-mail', title: 'Messages' },
          { iconClass: 'pe-7s-help1', title: 'Help Center' },
          { iconClass: 'pe-7s-tools', title: 'Settings' },
          'separator',
          { iconClass: 'pe-7s-lock', title: 'Lock Screen' },
          { iconClass: 'pe-7s-close-circle', title: 'Log Out' }
        ]
      },
      { type: NavItemType.NavbarLeft, title: 'Search', iconClass: 'fa fa-search' },

      { type: NavItemType.NavbarLeft, title: 'Account' },
      {
        type: NavItemType.NavbarLeft,
        title: 'Dropdown',
        dropdownItems: [
          { title: 'Action' },
          { title: 'Another action' },
          { title: 'Something' },
          { title: 'Another action' },
          { title: 'Something' },
          'separator',
          { title: 'Separated link' },
        ]
      },
      { type: NavItemType.NavbarLeft, title: 'Log out' }
    ];
  }

  ngAfterViewInit() {
    this.runOnRouteChange();
  }

  // display settings
  async onDisplaySettings() {
    const $sidebar = $('.sidebar');
    const $sidebar_img_container = $sidebar.find('.sidebar-background');
    const body = document.getElementsByTagName('body')[0];
    this.inviableLoading = false;
    await this.getSettingByUser();
    this.inviableLoading = true;

    // set active menu color
    let dataColor: any = this.userSettings.color;
    $sidebar.attr('data-color', dataColor);

    // set background color active
    const bg_color: any = this.userSettings.background_color;
    $sidebar.attr('data-background-color', bg_color);

    // set sidebar mini
    if (this.userSettings.sidebar_mini) {
      body.classList.add('sidebar-mini');

    } else {
      body.classList.remove('sidebar-mini');
    }

    // set sidebar image
    if (this.userSettings.sidebar_image) {
      if ($sidebar_img_container.length !== 0 && this.userSettings.background_image) {
        $sidebar_img_container.fadeIn('fast');
        $sidebar.attr('data-image', '#');
        $sidebar_img_container.css('background-image', 'url("' + this.userSettings.background_image + '")');
        $sidebar_img_container.fadeIn('fast');
      }
    } else {
      if ($sidebar_img_container.length !== 0) {
        $sidebar.removeAttr('data-image');
        $sidebar_img_container.fadeOut('fast');
      }
    }
  }

  // get setting by user
  getSettingByUser(): Promise<void> {
    let user = this.session.getLoginSession() as UserModel;
    return new Promise(resolve => {
      this.settingService.getSettingByUser(user.ID).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0 && res.body[0] != null) {
          this.userSettings = res.body[0];
          this.userSettings.background_image = "./assets/img/" + this.userSettings.background_image;
        }

        resolve();
      })
    })
  }

  public isMap() {
    if (this.location.prepareExternalUrl(this.location.path()) === '/maps/fullscreen') {
      return true;
    } else {
      return false;
    }
  }
  runOnRouteChange(): void {
    if (window.matchMedia(`(min-width: 960px)`).matches && !this.isMac()) {
      const elemSidebar = <HTMLElement>document.querySelector('.sidebar .sidebar-wrapper');
      const elemMainPanel = <HTMLElement>document.querySelector('.main-panel');
      let ps = new PerfectScrollbar(elemMainPanel);
      ps = new PerfectScrollbar(elemSidebar);
      ps.update();
    }
  }
  isMac(): boolean {
    let bool = false;
    if (navigator.platform.toUpperCase().indexOf('MAC') >= 0 || navigator.platform.toUpperCase().indexOf('IPAD') >= 0) {
      bool = true;
    }
    return bool;
  }
}
