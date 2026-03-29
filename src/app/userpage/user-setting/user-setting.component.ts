import { Component, ElementRef, Injectable, OnInit, QueryList, Renderer2, ViewChildren } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SettingModel } from 'src/app/model/setting.model';
import { UserModel } from 'src/app/model/user.model';
import { SettingService } from 'src/app/services/setting/setting.service';
import { SidebarComponent } from 'src/app/sidebar/sidebar.component';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';

@Injectable({
  providedIn: 'root'
})

@Component({
  selector: 'app-user-setting',
  templateUrl: './user-setting.component.html',
  styleUrls: ['./user-setting.component.scss']
})
export class UserSettingComponent implements OnInit {

  @ViewChildren('activeColorSpan') activeColorSpans: QueryList<ElementRef>;
  @ViewChildren('activeBackgroundColorSpan') activeBackgroundColorSpan: QueryList<ElementRef>;
  @ViewChildren('activeImageSpan') activeImageSpan: QueryList<ElementRef>;

  userSettings = new SettingModel();
  sidebar_mini: boolean = false;
  sidebar_image: boolean = false;
  session: SessionManagement = new SessionManagement();
  sidebarColor: string;
  colors: string[] = ['purple', 'azure', 'green', 'orange', 'danger', 'rose'];
  backgroundColors: string[] = ['white', 'black', 'red'];
  images = [
    { background: 'sidebar-1.jpg' },
    { background: 'sidebar-2.jpg' },
    { background: 'sidebar-3.jpg' },
    { background: 'sidebar-4.jpg' },
    { background: 'sidebar-5.jpg' },
    { background: 'sidebar-6.jpg' },
    { background: 'sidebar-7.jpg' },
    { background: 'sidebar-8.jpg' },
    { background: 'sidebar-9.jpg' },
    { background: 'sidebar-10.jpg' }
  ];

  activeItem: any = null;
  sidebar = $('.sidebar');
  inviableLoading = true;

  constructor(
    private settingService: SettingService,
    private renderer: Renderer2,
    private matSnackbar: MatSnackBar,
    private sidebarService: SidebarComponent
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.userSettings.userID = user.ID;
    this.getSettingByUser();
  }

  // on change color
  onChangeColor(event: any) {
    if (event.value) {
      this.sidebar.attr('data-color', event.value);
      this.sidebarService.onChangeIconColor(event.value);
    }
  }

  // on change background color
  onChangeBackgroundColor(event: any) {
    const body = document.getElementsByTagName('body')[0];
    console.log(body);
    

    if (event.value) {
      let color = event.value;
      this.sidebar.attr('data-background-color', color);
      // body.style.backgroundColor = color;
    }
  }

  // sidebar mini
  onSidebarMini() {
    if (this.userSettings.sidebar_mini) {
      $('body').addClass('sidebar-mini');
      $('.sidebar .collapse').css('height', 'auto');

    } else {
      setTimeout(function () {
        $('body').removeClass('sidebar-mini');
      }, 300);
    }
  }

  // on show background
  onShowBackground() {
    const $sidebar_img_container = this.sidebar.find('.sidebar-background');
    if (this.userSettings.sidebar_image) {
      if ($sidebar_img_container.length !== 0 && this.userSettings.background_image) {
        $sidebar_img_container.fadeIn('fast');
        this.sidebar.attr('data-image', '#');
        let background = "./assets/img/" + this.userSettings.background_image;
        $sidebar_img_container.css('background-image', 'url("' + background + '")');
        $sidebar_img_container.fadeIn('fast');
      }

    } else {
      if ($sidebar_img_container.length !== 0) {
        this.sidebar.removeAttr('data-image');
        $sidebar_img_container.fadeOut('fast');
      }
    }
  }

  // on change image
  onChangeImage(image: any) {
    const $sidebar_img_container = this.sidebar.find('.sidebar-background');
    this.activeItem = image;
    let background = "./assets/img/" + image.background;
    this.userSettings.background_image = image.background;

    if (this.userSettings.sidebar_image) {
      if ($sidebar_img_container.length !== 0) {
        $sidebar_img_container.fadeIn('fast');
        this.sidebar.attr('data-image', '#');
        $sidebar_img_container.css('background-image', 'url("' + background + '")');
        $sidebar_img_container.fadeIn('fast');
      }
    }
  }

  // save setting
  onClickSaveSetting() {
    this.settingService.saveSetting(this.userSettings).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.matSnackbar.open(res.status, res.status, {
          duration: 3000,
        });
      }
    })
  }

  // get setting by user
  getSettingByUser(): Promise<void> {
    let user = this.session.getLoginSession() as UserModel;
    this.inviableLoading = false;

    return new Promise(resolve => {
      this.settingService.getSettingByUser(user.ID).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0 && res.body[0] != null) {
          this.userSettings = res.body[0] as SettingModel;
          this.activeItem = this.images.filter(img => img.background == this.userSettings.background_image)[0];
        }

        resolve();
        this.inviableLoading = true;
      })
    })
  }

}
